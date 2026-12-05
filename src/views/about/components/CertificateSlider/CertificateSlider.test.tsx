import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import type { ShownCertificate } from "@/shared/cms/certifications";
import { ignorePseudoElementStyles } from "@/shared/consent/testing";
import { renderWithIntl } from "@/shared/testing/intl";

import { CertificateSlider, stepsFromActive } from "./CertificateSlider";

ignorePseudoElementStyles();

function certificate(overrides: Partial<ShownCertificate>): ShownCertificate {
  return {
    hidden: false,
    file: "https://cdn.example/pages/cert.webp",
    preview: null,
    title: "Certificate",
    issuer: "Issuer",
    issuedAt: null,
    expiresAt: null,
    credentialId: "",
    credentialUrl: "",
    skills: [],
    ...overrides,
  };
}

const CERTIFICATES: ShownCertificate[] = [
  certificate({
    title: "Advanced React",
    issuer: "Coursera",
    issuedAt: "2024-03-15",
    credentialId: "ABC-123",
    credentialUrl: "https://coursera.org/verify/ABC-123",
    skills: ["React", "Hooks"],
  }),
  certificate({
    title: "AWS Cloud Practitioner",
    issuer: "AWS",
    file: "https://cdn.example/pages/aws.pdf",
    preview: "https://cdn.example/pages/aws-page.webp",
    credentialUrl: "javascript:alert(1)",
  }),
  certificate({ title: "TypeScript Deep Dive", issuer: "Udemy" }),
];

describe("stepsFromActive", () => {
  it("wraps round with three or more cards, taking the short way", () => {
    expect([0, 1, 2, 3].map((index) => stepsFromActive(index, 0, 4))).toEqual([0, 1, 2, -1]);
    expect([0, 1, 2].map((index) => stepsFromActive(index, 2, 3))).toEqual([1, -1, 0]);
  });

  it("does not wrap two cards", () => {
    expect([0, 1].map((index) => stepsFromActive(index, 1, 2))).toEqual([-1, 0]);
  });
});

describe("CertificateSlider", () => {
  it("shows the first certificate in front with its details and verification link", () => {
    renderWithIntl(<CertificateSlider certificates={CERTIFICATES} />);

    const front = screen.getByRole("group", { name: "1 of 3" });
    expect(within(front).getByRole("heading", { name: "Advanced React" })).toBeInTheDocument();
    expect(within(front).getByText("Issued Mar 2024")).toBeInTheDocument();
    expect(within(front).getByText("ABC-123")).toBeInTheDocument();
    expect(within(front).getByText("Hooks")).toBeInTheDocument();
    expect(
      within(front).getByRole("link", { name: /Verify “Advanced React”/ }),
    ).toHaveAttribute("href", "https://coursera.org/verify/ABC-123");
    // Side cards are hidden from assistive technology and keyboard focus
    expect(screen.queryByRole("group", { name: "2 of 3" })).not.toBeInTheDocument();
  });

  it("moves with the buttons, the keyboard and the dots, and wraps round", async () => {
    renderWithIntl(<CertificateSlider certificates={CERTIFICATES} />);

    await userEvent.click(screen.getByRole("button", { name: "Next certificate" }));
    expect(screen.getByRole("group", { name: "2 of 3" })).toBeInTheDocument();
    expect(screen.getByText("AWS Cloud Practitioner, 2 of 3")).toBeInTheDocument();

    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("group", { name: "3 of 3" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Next certificate" }));
    expect(screen.getByRole("group", { name: "1 of 3" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Previous certificate" }));
    expect(screen.getByRole("group", { name: "3 of 3" })).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Show certificate 2" }));
    expect(screen.getByRole("button", { name: "Show certificate 2" })).toHaveAttribute(
      "aria-current",
      "true",
    );
  });

  it("never links an unsafe verification address", async () => {
    renderWithIntl(<CertificateSlider certificates={CERTIFICATES} />);
    await userEvent.click(screen.getByRole("button", { name: "Next certificate" }));
    const front = screen.getByRole("group", { name: "2 of 3" });
    expect(within(front).getByText("PDF")).toBeInTheDocument();
    expect(within(front).queryByRole("link")).not.toBeInTheDocument();
  });

  it("opens the certificate full size and pages through in the lightbox", async () => {
    renderWithIntl(<CertificateSlider certificates={CERTIFICATES} />);
    const front = screen.getByRole("group", { name: "1 of 3" });
    await userEvent.click(within(front).getByRole("button", { name: "View certificate" }));

    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Advanced React")).toBeInTheDocument();
    expect(within(dialog).getByAltText("Certificate: Advanced React")).toBeInTheDocument();
    expect(within(dialog).getByText("1 of 3")).toBeInTheDocument();

    // A PDF is shown as the picture of its first page (no PDF viewer), the original one click away
    await userEvent.click(within(dialog).getByRole("button", { name: "Next certificate" }));
    const pdfPicture = await within(dialog).findByAltText(
      "Certificate: AWS Cloud Practitioner",
    );
    expect(pdfPicture.getAttribute("src")).toContain(
      encodeURIComponent("https://cdn.example/pages/aws-page.webp"),
    );
    // No PDF viewer and no link to the PDF itself
    expect(dialog.querySelector("iframe")).toBeNull();
    expect(dialog.querySelector('a[href$=".pdf"]')).toBeNull();

    // Closing leaves the slider on the certificate the visitor ended on
    await userEvent.click(within(dialog).getByRole("button", { name: "Close" }));
    await waitFor(() =>
      expect(screen.getByRole("group", { name: "2 of 3" })).toBeInTheDocument(),
    );
  });

  it("draws a certificate for a PDF whose first page has no picture", async () => {
    const pdfWithoutPicture = certificate({
      title: "Scrum Basics",
      file: "https://cdn.example/pages/scrum.pdf",
    });
    renderWithIntl(<CertificateSlider certificates={[pdfWithoutPicture]} />);
    await userEvent.click(screen.getByRole("button", { name: "View certificate" }));

    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getAllByText("Scrum Basics").length).toBeGreaterThan(0);
    expect(dialog.querySelector("img")).toBeNull();
    expect(dialog.querySelector('a[href$=".pdf"]')).toBeNull();
  });

  it("has no controls for a single certificate", () => {
    renderWithIntl(<CertificateSlider certificates={[CERTIFICATES[0]!]} />);
    expect(screen.getByRole("group", { name: "1 of 1" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Next certificate" })).not.toBeInTheDocument();
  });
});
