import type { Meta, StoryObj } from "@storybook/nextjs";

import type { ShownCertificate } from "@/shared/cms/certifications";

import { CertificateSlider } from "./CertificateSlider";

/** A drawn certificate as an SVG data URL, so the stories need no network. */
function certificateImage(title: string, accent: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1414" height="1000" viewBox="0 0 1414 1000">
    <rect width="1414" height="1000" fill="#fbf8f1"/>
    <rect x="40" y="40" width="1334" height="920" fill="none" stroke="${accent}" stroke-width="10"/>
    <rect x="70" y="70" width="1274" height="860" fill="none" stroke="${accent}" stroke-width="2"/>
    <text x="707" y="260" font-family="Georgia, serif" font-size="54" fill="#333" text-anchor="middle">Certificate of Completion</text>
    <text x="707" y="420" font-family="Georgia, serif" font-size="76" font-weight="bold" fill="#111" text-anchor="middle">${title}</text>
    <text x="707" y="540" font-family="Georgia, serif" font-size="40" fill="#555" text-anchor="middle">awarded to Vladyslav Tsyvinda</text>
    <circle cx="1130" cy="790" r="90" fill="${accent}" opacity="0.85"/>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function certificate(overrides: Partial<ShownCertificate>): ShownCertificate {
  return {
    hidden: false,
    file: certificateImage("Certificate", "#fd7e14"),
    preview: null,
    title: "Certificate",
    issuer: "Issuer",
    issuedAt: "2024-03-15",
    expiresAt: null,
    credentialId: "",
    credentialUrl: "",
    skills: [],
    ...overrides,
  };
}

const CERTIFICATES: ShownCertificate[] = [
  certificate({
    title: "Advanced React Patterns",
    issuer: "Coursera",
    file: certificateImage("Advanced React Patterns", "#fd7e14"),
    credentialId: "XK7-29QZ",
    credentialUrl: "https://www.coursera.org/verify/XK7-29QZ",
    skills: ["React", "Hooks", "Performance"],
  }),
  certificate({
    title: "AWS Certified Cloud Practitioner",
    issuer: "Amazon Web Services",
    file: "https://cdn.example/pages/aws.pdf",
    preview: certificateImage("AWS Cloud Practitioner", "#6366f1"),
    issuedAt: "2025-01-10",
    expiresAt: "2028-01-10",
    credentialUrl: "https://www.credly.com/badges/example",
    skills: ["AWS", "Cloud"],
  }),
  certificate({
    title: "TypeScript: The Complete Developer's Guide to Types and Generics",
    issuer: "Udemy",
    file: "https://cdn.example/pages/typescript.pdf",
    preview: null,
    issuedAt: "2023-09-02",
  }),
  certificate({
    title: "Next.js App Router Fundamentals",
    issuer: "Vercel",
    file: certificateImage("Next.js App Router", "#ec4899"),
    issuedAt: "2025-06-20",
    credentialUrl: "https://nextjs.org/learn/certificate",
  }),
];

const meta: Meta<typeof CertificateSlider> = {
  title: "About/CertificateSlider",
  component: CertificateSlider,
  parameters: { layout: "padded" },
  tags: ["autodocs"],
};

export default meta;
type Story = StoryObj<typeof CertificateSlider>;

/** Images, a PDF with its drawn first page and a PDF without one (placeholder card). */
export const Default: Story = {
  args: { certificates: CERTIFICATES },
};

export const TwoCertificates: Story = {
  args: { certificates: CERTIFICATES.slice(0, 2) },
};

export const SingleCertificate: Story = {
  args: { certificates: CERTIFICATES.slice(0, 1) },
};

export const Mobile: Story = {
  args: { certificates: CERTIFICATES },
  globals: { viewport: { value: "mobile1" } },
};
