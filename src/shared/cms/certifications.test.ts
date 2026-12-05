import {
  certificatePicture,
  formatCertificateMonth,
  isPdfUrl,
  verificationUrl,
  visibleCertificates,
} from "./certifications";
import type { Certificate } from "./schemas";

function certificate(overrides: Partial<Certificate> = {}): Certificate {
  return {
    hidden: false,
    file: "https://cdn.example/pages/cert.webp",
    preview: null,
    title: "Advanced React",
    issuer: "Coursera",
    issuedAt: "2024-03-15",
    expiresAt: null,
    credentialId: "",
    credentialUrl: "",
    skills: [],
    ...overrides,
  };
}

describe("visibleCertificates", () => {
  it("keeps the editor's order and leaves out hidden ones and ones without a file", () => {
    const shown = visibleCertificates([
      certificate({ title: "A" }),
      certificate({ title: "Hidden", hidden: true }),
      certificate({ title: "No file", file: null }),
      certificate({ title: "B" }),
    ]);
    expect(shown.map((item) => item.title)).toEqual(["A", "B"]);
  });

  it("is empty when every certificate is hidden (the section is not shown)", () => {
    expect(visibleCertificates([certificate({ hidden: true })])).toEqual([]);
    expect(visibleCertificates([])).toEqual([]);
  });
});

describe("certificatePicture", () => {
  it("shows an image itself and a PDF's drawn first page", () => {
    const [image, pdf, pdfWithoutPicture] = visibleCertificates([
      certificate(),
      certificate({
        file: "https://cdn.example/pages/cert.pdf",
        preview: "https://cdn.example/pages/cert-page.webp",
      }),
      certificate({ file: "https://cdn.example/pages/other.PDF?v=2" }),
    ]);
    expect(certificatePicture(image!)).toBe("https://cdn.example/pages/cert.webp");
    expect(certificatePicture(pdf!)).toBe("https://cdn.example/pages/cert-page.webp");
    expect(isPdfUrl(pdfWithoutPicture!.file)).toBe(true);
    expect(certificatePicture(pdfWithoutPicture!)).toBeNull();
  });
});

describe("verificationUrl", () => {
  it("passes http(s) links and refuses anything else", () => {
    expect(verificationUrl("https://coursera.org/verify/ABC")).toBe(
      "https://coursera.org/verify/ABC",
    );
    expect(verificationUrl("")).toBeNull();
    expect(verificationUrl("javascript:alert(1)")).toBeNull();
    expect(verificationUrl("coursera.org/verify")).toBeNull();
  });
});

describe("formatCertificateMonth", () => {
  it("shows month and year in the page's language", () => {
    expect(formatCertificateMonth("2024-03-15", "en")).toBe("Mar 2024");
    expect(formatCertificateMonth("2024-03-15", "uk")).toMatch(/2024/);
    expect(formatCertificateMonth("2024-03-15", "uk")).not.toBe("Mar 2024");
  });
});
