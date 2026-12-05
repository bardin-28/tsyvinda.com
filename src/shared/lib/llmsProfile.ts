import {
  formatCertificateMonth,
  verificationUrl,
  visibleCertificates,
} from "@/shared/cms/certifications";
import type { Block, WebsitePage } from "@/shared/cms/schemas";

import type { LlmsEntry, LlmsLink, LlmsProfile } from "./llms";
import { markupToMarkdown } from "./markdown/htmlToMarkdown";

/** llms.txt is written in the default language: dates are formatted for English readers. */
const DATE_LOCALE = "en";

/** CMS text (may hold `<accent>`, `<strong>`, `<br>`) as one plain Markdown line. */
const text = markupToMarkdown;

const isFilled = (value: string): boolean => value.length > 0;

type BlockOf<T extends Block["type"]> = Extract<Block, { type: T }>;

/** First section of `type` on the page; null when the page or the section is missing. */
function findBlock<T extends Block["type"]>(
  page: WebsitePage | null,
  type: T,
): BlockOf<T> | null {
  return (
    page?.blocks.find((block): block is BlockOf<T> => block.type === type) ??
    null
  );
}

function joinFilled(parts: string[], separator: string): string {
  return parts.map(text).filter(isFilled).join(separator);
}

/**
 * Facts about the site owner for the llms.txt preamble, read from the editor's current About
 * and Blog pages, so the file follows every edit in the admin.
 */
export function llmsProfileFromPages(
  about: WebsitePage | null,
  blog: WebsitePage | null,
): LlmsProfile {
  const industries =
    findBlock(about, "aboutHero")?.data.industries?.items ?? [];
  const stackGroups = findBlock(about, "aboutStack")?.data.groups ?? [];
  const roles =
    findBlock(about, "aboutExperience")?.data.experience?.roles ?? [];
  const schools = findBlock(about, "aboutEducation")?.data.items ?? [];
  const recommendations =
    findBlock(about, "aboutRecommendations")?.data.recommendations?.items ?? [];
  const topics = findBlock(blog, "blogTopics")?.data.topics ?? [];

  return {
    industries: industries.map(text).filter(isFilled),
    stack: stackGroups
      .map((group) => ({
        label: text(group.name),
        text: joinFilled(group.items, ", "),
      }))
      .filter((entry) => entry.label && entry.text),
    roles: roles
      .map((role) => ({
        title: joinFilled([role.title, role.org], " — "),
        details: joinFilled([role.period, role.location, role.type], " · "),
        highlights: role.bullets.map(text).filter(isFilled),
      }))
      .filter((role) => role.title),
    education: schools
      .map((school): LlmsEntry => {
        const skills = joinFilled(school.skills, ", ");
        const details = joinFilled([school.degree, school.period], " · ");
        return {
          label: text(school.school),
          text: skills ? `${details}. Skills: ${skills}` : details,
        };
      })
      .filter((entry) => entry.label),
    recommendations: recommendations
      .map((recommendation) => ({
        label: joinFilled(
          [recommendation.name, recommendation.role, recommendation.relation],
          ", ",
        ),
        text: joinFilled(recommendation.quote, " "),
      }))
      .filter((entry) => entry.label && entry.text),
    blogTopics: topics
      .map((topic) => ({
        label: text(topic.title),
        text: text(topic.description),
      }))
      .filter((entry) => entry.label),
  };
}

/**
 * Shown certificates of the About page, in the editor's order. Each links to the issuer's
 * verification page; one without it links to the About page's certificates section (the file
 * itself is never linked: the website shows a PDF only as the picture of its first page).
 */
export function llmsCertificatesFromPage(
  about: WebsitePage | null,
  aboutUrl: string,
): LlmsLink[] {
  const section = findBlock(about, "aboutCertifications");
  if (!section) return [];
  const sectionUrl = section.anchor ? `${aboutUrl}#${section.anchor}` : aboutUrl;

  return visibleCertificates(section.data.items).map((certificate) => {
    const verifyUrl = verificationUrl(certificate.credentialUrl);
    const facts = [
      certificate.issuedAt
        ? `issued ${formatCertificateMonth(certificate.issuedAt, DATE_LOCALE)}`
        : null,
      certificate.expiresAt
        ? `expires ${formatCertificateMonth(certificate.expiresAt, DATE_LOCALE)}`
        : null,
      certificate.credentialId
        ? `credential ID ${text(certificate.credentialId)}`
        : null,
      certificate.skills.length > 0
        ? `skills: ${joinFilled(certificate.skills, ", ")}`
        : null,
      verifyUrl ? "the link is the issuer's verification page" : null,
    ].filter((fact): fact is string => Boolean(fact));

    return {
      title: joinFilled([certificate.title, certificate.issuer], " — "),
      url: verifyUrl ?? sectionUrl,
      description: facts.join("; ") || null,
    };
  });
}
