import type { Certificate } from "./schemas";

/** A certificate the website shows: not hidden, with a file to open. */
export type ShownCertificate = Certificate & { file: string };

/**
 * Certificates the website shows, in the editor's order: hidden ones and ones without a file
 * are left out. An empty result means the whole section is not shown.
 */
export function visibleCertificates(items: Certificate[]): ShownCertificate[] {
  return items.filter(
    (item): item is ShownCertificate => !item.hidden && Boolean(item.file),
  );
}

/** The API stores uploads under their type's extension, so a PDF's URL ends with `.pdf`. */
export function isPdfUrl(url: string): boolean {
  const path = url.split(/[?#]/)[0] ?? "";
  return path.toLowerCase().endsWith(".pdf");
}

/**
 * Picture a card shows: the image itself, or the drawn first page of a PDF. Null when a PDF has
 * no picture (drawing it failed in the admin): the card shows a placeholder instead.
 */
export function certificatePicture(certificate: ShownCertificate): string | null {
  return isPdfUrl(certificate.file) ? certificate.preview : certificate.file;
}

/**
 * The verification link when it is an http(s) URL; anything else (empty, `javascript:`, …) is
 * never put into an href.
 */
export function verificationUrl(value: string): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

/** Month and year of a `YYYY-MM-DD` date in `locale` ("Mar 2024", "бер. 2024 р."). */
export function formatCertificateMonth(isoDate: string, locale: string): string {
  const [year, month] = isoDate.split("-").map(Number);
  return new Intl.DateTimeFormat(locale, {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(Date.UTC(year ?? 1970, (month ?? 1) - 1, 1));
}
