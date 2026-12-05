"use client";

import { useEffect } from "react";
import Image from "next/image";
import { Modal } from "antd";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Variants,
} from "framer-motion";
import { useTranslations } from "next-intl";

import {
  certificatePicture,
  isPdfUrl,
  verificationUrl,
  type ShownCertificate,
} from "@/shared/cms/certifications";

import styles from "./CertificateLightbox.module.css";

/** Which certificate the lightbox shows and where it came from (-1 previous, 1 next, 0 opened). */
export type LightboxPosition = { index: number; direction: -1 | 0 | 1 };

export type CertificateLightboxProps = {
  certificates: ShownCertificate[];
  /** Null = closed */
  position: LightboxPosition | null;
  onNavigate: (direction: -1 | 1) => void;
  onClose: () => void;
};

const SLIDE_OFFSET_PX = 56;
const SLIDE_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

/** The next certificate slides in from the side it comes from; the shown one leaves the other way. */
const slideVariants: Variants = {
  enter: (direction: number) => ({
    opacity: 0,
    x: direction * SLIDE_OFFSET_PX,
    scale: direction === 0 ? 0.96 : 1,
  }),
  center: { opacity: 1, x: 0, scale: 1 },
  exit: (direction: number) => ({ opacity: 0, x: direction * -SLIDE_OFFSET_PX }),
};

/**
 * A certificate full size, fitted to the screen: an image as it is, a PDF as the picture of its
 * first page (never a PDF viewer or a link to the PDF). Arrow keys and the buttons move through
 * every shown certificate.
 */
export function CertificateLightbox({
  certificates,
  position,
  onNavigate,
  onClose,
}: CertificateLightboxProps) {
  const t = useTranslations("certifications");
  const reduceMotion = useReducedMotion() ?? false;
  const certificate = position ? certificates[position.index] : undefined;
  const hasSeveral = certificates.length > 1;

  // ← / → move while the lightbox is open (focus stays inside the antd dialog)
  useEffect(() => {
    if (!position || !hasSeveral) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") onNavigate(-1);
      if (event.key === "ArrowRight") onNavigate(1);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [position, hasSeveral, onNavigate]);

  const isPdf = certificate ? isPdfUrl(certificate.file) : false;
  // A PDF is shown as the picture of its first page (drawn by the admin), like an image
  const picture = certificate ? certificatePicture(certificate) : null;
  const verifyHref = certificate ? verificationUrl(certificate.credentialUrl) : null;

  return (
    <Modal
      open={Boolean(certificate)}
      onCancel={onClose}
      footer={null}
      centered
      destroyOnHidden
      width="min(1120px, 94vw)"
      closable={{ "aria-label": t("close") }}
      rootClassName={styles.lightbox}
      title={
        certificate && (
          <span className={styles.heading}>
            <span className={styles.headingTitle}>{certificate.title}</span>
            <span className={styles.headingIssuer}>{certificate.issuer}</span>
          </span>
        )
      }
    >
      {certificate && position && (
        <>
          <div className={styles.stage}>
            <AnimatePresence initial={false} mode="popLayout" custom={position.direction}>
              <motion.div
                key={position.index}
                className={styles.slide}
                custom={position.direction}
                variants={slideVariants}
                initial={reduceMotion ? false : "enter"}
                animate="center"
                exit={reduceMotion ? undefined : "exit"}
                transition={{ duration: 0.38, ease: SLIDE_EASE }}
              >
                {picture ? (
                  <div className={styles.picture}>
                    <Image
                      src={picture}
                      alt={t("pictureAlt", { title: certificate.title })}
                      fill
                      sizes="94vw"
                      className={styles.pictureImage}
                    />
                  </div>
                ) : (
                  // A PDF whose first page the admin could not draw: a drawn certificate instead
                  <div className={styles.noPicture}>
                    <span className={styles.noPictureSeal} aria-hidden="true" />
                    <span className={styles.noPictureIssuer}>{certificate.issuer}</span>
                    <span className={styles.noPictureTitle}>{certificate.title}</span>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          <div className={styles.toolbar}>
            {hasSeveral && (
              <div className={styles.pager}>
                <button
                  type="button"
                  className={styles.pagerButton}
                  onClick={() => onNavigate(-1)}
                  aria-label={t("previous")}
                >
                  <span aria-hidden="true">←</span>
                </button>
                <span className={styles.counter}>
                  {t("counter", {
                    index: position.index + 1,
                    total: certificates.length,
                  })}
                </span>
                <button
                  type="button"
                  className={styles.pagerButton}
                  onClick={() => onNavigate(1)}
                  aria-label={t("next")}
                >
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            )}
            <div className={styles.links}>
              {/* An image opens as it is; a PDF is only ever shown as its picture */}
              {!isPdf && (
                <a
                  className={styles.secondaryLink}
                  href={certificate.file}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {t("openOriginal")}
                </a>
              )}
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
      )}
    </Modal>
  );
}
