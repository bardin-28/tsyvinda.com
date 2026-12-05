"use client";

import { useCallback, useRef, useState, type KeyboardEvent } from "react";
import Image from "next/image";
import {
  motion,
  useReducedMotion,
  type PanInfo,
  type TargetAndTransition,
  type Transition,
} from "framer-motion";
import { useLocale, useTranslations } from "next-intl";

import {
  certificatePicture,
  formatCertificateMonth,
  isPdfUrl,
  verificationUrl,
  type ShownCertificate,
} from "@/shared/cms/certifications";

import {
  CertificateLightbox,
  type LightboxPosition,
} from "../CertificateLightbox/CertificateLightbox";
import styles from "./CertificateSlider.module.css";

/** Sideways shift of a card per step away from the centre, in % of the card's own width. */
const STEP_SHIFT_PERCENT = 64;
/** Turn of the cards beside the centre, towards it. */
const SIDE_ROTATE_DEGREES = 40;
/** How far back each step pushes a card. */
const STEP_DEPTH_PX = 170;
/** Scale lost per step. */
const STEP_SCALE = 0.12;
/**
 * Cards further than this many steps from the centre are not drawn (in 3D, z-index does not
 * apply: a second card back would poke through the turned side card in front of it).
 */
const VISIBLE_STEPS = 1;
/** Drag distance (velocity included) that turns the slider. */
const SWIPE_THRESHOLD_PX = 60;
/** Share of the drag velocity added to the drag distance (a flick turns the slider too). */
const SWIPE_VELOCITY_FACTOR = 0.2;

const CARD_SPRING: Transition = {
  type: "spring",
  stiffness: 240,
  damping: 28,
  mass: 0.9,
};
const INSTANT: Transition = { duration: 0 };
const CROSSFADE: Transition = { duration: 0.25 };

/**
 * Steps from the active card to card `index`: negative on the left, positive on the right.
 * With three or more cards the slider wraps around, so every card is reached the short way.
 */
export function stepsFromActive(
  index: number,
  activeIndex: number,
  count: number,
): number {
  const steps = index - activeIndex;
  if (count < 3) return steps;
  const forward = ((steps % count) + count) % count;
  return forward > count / 2 ? forward - count : forward;
}

/** Where a card sits in the 3D row (or, with reduced motion, only whether it is shown). */
function cardPose(steps: number, reduceMotion: boolean): TargetAndTransition {
  const distance = Math.abs(steps);
  if (reduceMotion) {
    return { x: "0%", z: 0, rotateY: 0, scale: 1, opacity: steps === 0 ? 1 : 0 };
  }
  const clampedDistance = Math.min(distance, VISIBLE_STEPS + 1);
  return {
    x: `${steps * STEP_SHIFT_PERCENT}%`,
    z: -clampedDistance * STEP_DEPTH_PX,
    rotateY: -Math.sign(steps) * SIDE_ROTATE_DEGREES,
    scale: 1 - clampedDistance * STEP_SCALE,
    opacity: distance > VISIBLE_STEPS ? 0 : 1 - distance * 0.3,
    filter: `brightness(${1 - clampedDistance * 0.25})`,
  };
}

const twoDigits = (value: number): string => String(value).padStart(2, "0");

/** Where the slider is and where it was (a card that wrapped round jumps instead of flying). */
type SliderPosition = { activeIndex: number; previousIndex: number };

export type CertificateSliderProps = { certificates: ShownCertificate[] };

/**
 * Certificates as a 3D cover-flow slider: the active card faces the visitor, its neighbours turn
 * towards it. Drag or swipe, the arrow buttons, the dots or ← / → move it; a side card is brought
 * forward by clicking it. The active card opens full size in a lightbox and links to the
 * issuer's verification page.
 */
export function CertificateSlider({ certificates }: CertificateSliderProps) {
  const t = useTranslations("certifications");
  const locale = useLocale();
  const reduceMotion = useReducedMotion() ?? false;
  const [position, setPosition] = useState<SliderPosition>({
    activeIndex: 0,
    previousIndex: 0,
  });
  const [announcement, setAnnouncement] = useState("");
  const [lightbox, setLightbox] = useState<LightboxPosition | null>(null);
  // Set while a drag is under way: the click that ends a drag must not open or pick a card
  const wasDraggedRef = useRef(false);

  const count = certificates.length;
  const wraps = count >= 3;
  const { activeIndex, previousIndex } = position;

  const goTo = useCallback(
    (index: number) => {
      const certificate = certificates[index];
      if (!certificate) return;
      setPosition((current) => ({
        activeIndex: index,
        previousIndex: current.activeIndex,
      }));
      setAnnouncement(
        t("announce", { title: certificate.title, index: index + 1, total: count }),
      );
    },
    [certificates, count, t],
  );

  const step = useCallback(
    (direction: -1 | 1) => {
      const target = activeIndex + direction;
      if (wraps) goTo((target + count) % count);
      else if (target >= 0 && target < count) goTo(target);
    },
    [activeIndex, count, goTo, wraps],
  );

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      step(-1);
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      step(1);
    }
  };

  const onDragEnd = (_event: PointerEvent | MouseEvent | TouchEvent, info: PanInfo) => {
    const swipe = info.offset.x + info.velocity.x * SWIPE_VELOCITY_FACTOR;
    if (swipe < -SWIPE_THRESHOLD_PX) step(1);
    else if (swipe > SWIPE_THRESHOLD_PX) step(-1);
    // The click that follows this pointer-up still sees the flag; anything later does not
    setTimeout(() => {
      wasDraggedRef.current = false;
    }, 0);
  };

  const navigateLightbox = useCallback(
    (direction: -1 | 1) => {
      setLightbox((current) =>
        current
          ? { index: (current.index + direction + count) % count, direction }
          : current,
      );
    },
    [count],
  );

  const closeLightbox = () => {
    // The slider follows to the certificate the visitor ended on
    if (lightbox && lightbox.index !== activeIndex) goTo(lightbox.index);
    setLightbox(null);
  };

  const canGoBack = wraps || activeIndex > 0;
  const canGoForward = wraps || activeIndex < count - 1;

  return (
    <div
      className={styles.slider}
      role="region"
      aria-roledescription="carousel"
      aria-label={t("carousel")}
      onKeyDown={onKeyDown}
    >
      <div className={styles.stage}>
        <motion.div
          className={styles.track}
          drag={count > 1 ? "x" : false}
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.16}
          onDragStart={() => {
            wasDraggedRef.current = true;
          }}
          onDragEnd={onDragEnd}
          onClickCapture={(event) => {
            if (!wasDraggedRef.current) return;
            event.preventDefault();
            event.stopPropagation();
          }}
        >
          {certificates.map((certificate, index) => {
            const steps = stepsFromActive(index, activeIndex, count);
            const previousSteps = stepsFromActive(index, previousIndex, count);
            const isActive = steps === 0;
            // A card that wrapped round (e.g. far left → far right) jumps: it must not cross the row
            const wrappedRound = Math.abs(steps - previousSteps) > 1;
            const transition = reduceMotion
              ? CROSSFADE
              : wrappedRound
                ? INSTANT
                : CARD_SPRING;
            return (
              <motion.article
                key={`${index}-${certificate.file}`}
                className={styles.card}
                data-active={isActive || undefined}
                initial={false}
                animate={cardPose(steps, reduceMotion)}
                transition={transition}
                style={{ zIndex: VISIBLE_STEPS + 2 - Math.min(Math.abs(steps), VISIBLE_STEPS + 1) }}
                role="group"
                aria-roledescription={t("slide")}
                aria-label={t("slideLabel", { index: index + 1, total: count })}
                aria-hidden={!isActive}
                onClick={isActive ? undefined : () => goTo(index)}
              >
                {/* Side cards are pictures only: clicks fall through to the card, focus never lands */}
                <div className={styles.cardInner} inert={!isActive}>
                  <CertificateCard
                    certificate={certificate}
                    locale={locale}
                    isActive={isActive}
                    activeIndex={activeIndex}
                    onOpen={() => setLightbox({ index, direction: 0 })}
                  />
                </div>
              </motion.article>
            );
          })}
        </motion.div>
      </div>

      {count > 1 && (
        <div className={styles.controls}>
          <button
            type="button"
            className={styles.arrow}
            onClick={() => step(-1)}
            disabled={!canGoBack}
            aria-label={t("previous")}
          >
            <span aria-hidden="true">←</span>
          </button>
          <div className={styles.dots}>
            {certificates.map((certificate, index) => (
              <button
                key={`${index}-${certificate.file}`}
                type="button"
                className={styles.dot}
                aria-label={t("goTo", { index: index + 1 })}
                aria-current={index === activeIndex ? "true" : undefined}
                onClick={() => goTo(index)}
              />
            ))}
          </div>
          <span className={styles.counter} aria-hidden="true">
            {twoDigits(activeIndex + 1)} / {twoDigits(count)}
          </span>
          <button
            type="button"
            className={styles.arrow}
            onClick={() => step(1)}
            disabled={!canGoForward}
            aria-label={t("next")}
          >
            <span aria-hidden="true">→</span>
          </button>
        </div>
      )}

      <p className={styles.srOnly} aria-live="polite">
        {announcement}
      </p>

      <CertificateLightbox
        certificates={certificates}
        position={lightbox}
        onNavigate={navigateLightbox}
        onClose={closeLightbox}
      />
    </div>
  );
}

type CertificateCardProps = {
  certificate: ShownCertificate;
  locale: string;
  isActive: boolean;
  /** Restarts the light sweep each time the slider moves */
  activeIndex: number;
  onOpen: () => void;
};

function CertificateCard({
  certificate,
  locale,
  isActive,
  activeIndex,
  onOpen,
}: CertificateCardProps) {
  const t = useTranslations("certifications");
  const picture = certificatePicture(certificate);
  const isPdf = isPdfUrl(certificate.file);
  const verifyHref = verificationUrl(certificate.credentialUrl);
  const dates = [
    certificate.issuedAt
      ? t("issued", { date: formatCertificateMonth(certificate.issuedAt, locale) })
      : null,
    certificate.expiresAt
      ? t("expires", { date: formatCertificateMonth(certificate.expiresAt, locale) })
      : null,
  ].filter((value): value is string => value !== null);

  return (
    <>
      <button
        type="button"
        className={styles.picture}
        onClick={onOpen}
        aria-label={t("open", { title: certificate.title })}
      >
        {picture ? (
          <>
            <Image
              src={picture}
              alt=""
              fill
              sizes="(max-width: 640px) 80vw, 560px"
              className={styles.pictureBackdrop}
            />
            <Image
              src={picture}
              alt=""
              fill
              sizes="(max-width: 640px) 80vw, 560px"
              className={styles.pictureImage}
            />
          </>
        ) : (
          <span className={styles.placeholder} aria-hidden="true">
            <span className={styles.placeholderSeal} />
            <span className={styles.placeholderIssuer}>{certificate.issuer}</span>
            <span className={styles.placeholderTitle}>{certificate.title}</span>
          </span>
        )}
        {isPdf && <span className={styles.pdfBadge}>{t("pdf")}</span>}
        {isActive && (
          <span key={activeIndex} className={styles.shine} aria-hidden="true" />
        )}
      </button>

      <div className={styles.body}>
        <p className={styles.issuer}>{certificate.issuer}</p>
        {dates.length > 0 && <p className={styles.dates}>{dates.join(" · ")}</p>}
        <h3 className={styles.title}>{certificate.title}</h3>
        {certificate.credentialId && (
          <p className={styles.credential}>
            {t("credentialId")}: <code>{certificate.credentialId}</code>
          </p>
        )}
        {certificate.skills.length > 0 && (
          <ul className={styles.skills}>
            {certificate.skills.map((skill) => (
              <li key={skill} className={styles.skill}>
                {skill}
              </li>
            ))}
          </ul>
        )}
        <div className={styles.actions}>
          <button type="button" className={styles.viewButton} onClick={onOpen}>
            {t("view")}
          </button>
          {verifyHref && (
            <a
              className={styles.verifyLink}
              href={verifyHref}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t("verifyLabel", { title: certificate.title })}
            >
              {t("verify")} <span aria-hidden="true">↗</span>
            </a>
          )}
        </div>
      </div>
    </>
  );
}
