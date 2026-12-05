import type { Block, WebsitePage } from "@/shared/cms/schemas";

import { llmsCertificatesFromPage, llmsProfileFromPages } from "./llmsProfile";

function page(key: WebsitePage["key"], blocks: Block[]): WebsitePage {
  return {
    key,
    locale: "en",
    locales: ["en"],
    title: key,
    seo: {
      title: key,
      description: "",
      keywords: [],
      ogImageUrl: null,
      noindex: false,
    },
    paths: { en: `/${key}` },
    publishedAt: "2026-11-01T00:00:00.000Z",
    blocks,
  };
}

const ABOUT = page("about", [
  {
    id: "1",
    type: "aboutHero",
    anchor: null,
    data: {
      headlineFirst: "Software",
      headlineSecond: "<accent>Engineer</accent>",
      lead: "",
      avatar: null,
      avatarAlt: "",
      industries: { items: ["MedTech", "", "<strong>FinTech</strong>"] },
    },
  },
  {
    id: "2",
    type: "aboutStack",
    anchor: "stack",
    data: {
      tag: "01",
      title: "Stack",
      lede: "",
      groups: [
        { name: "Languages", items: ["JavaScript", "TypeScript"] },
        { name: "Empty", items: [] },
      ],
    },
  },
  {
    id: "3",
    type: "aboutExperience",
    anchor: "experience",
    data: {
      tag: "02",
      title: "Experience",
      lede: "",
      experience: {
        roles: [
          {
            title: "Lead",
            org: "Acme",
            type: "Full-time",
            period: "2022 — now",
            location: "",
            bullets: ["Shipped<br>things", ""],
          },
        ],
      },
    },
  },
  {
    id: "4",
    type: "aboutCertifications",
    anchor: "certifications",
    data: {
      tag: "03",
      title: "Courses & certifications",
      lede: "",
      items: [
        {
          hidden: false,
          file: "https://cdn.example/pages/vercel.pdf",
          preview: "https://cdn.example/pages/vercel-page.webp",
          title: "Agent-Friendly APIs",
          issuer: "Vercel",
          issuedAt: "2026-12-01",
          expiresAt: null,
          credentialId: "abc",
          credentialUrl: "https://academy.example/verify/abc",
          skills: ["APIs"],
        },
        {
          hidden: true,
          file: "https://cdn.example/pages/old.webp",
          preview: null,
          title: "Hidden course",
          issuer: "Old",
          issuedAt: null,
          expiresAt: null,
          credentialId: "",
          credentialUrl: "",
          skills: [],
        },
        {
          hidden: false,
          file: "https://cdn.example/pages/scrum.webp",
          preview: null,
          title: "Scrum Basics",
          issuer: "Scrum.org",
          issuedAt: null,
          expiresAt: null,
          credentialId: "",
          credentialUrl: "javascript:alert(1)",
          skills: [],
        },
      ],
    },
  },
  {
    id: "5",
    type: "aboutRecommendations",
    anchor: null,
    data: {
      tag: "04",
      title: "Recommendations",
      lede: "",
      recommendations: {
        items: [
          {
            name: "Jane Doe",
            role: "PM · Acme",
            relation: "Managed him directly",
            quote: ["Great to work with.", "Would hire again."],
          },
        ],
      },
    },
  },
  {
    id: "6",
    type: "aboutEducation",
    anchor: null,
    data: {
      tag: "05",
      title: "Education",
      lede: "",
      items: [
        {
          school: "KPI",
          degree: "Master's degree",
          period: "2024 — 2026",
          skills: ["AWS"],
        },
        { school: "School", degree: "", period: "2016", skills: [] },
      ],
    },
  },
]);

const BLOG = page("blog", [
  {
    id: "b1",
    type: "blogTopics",
    anchor: null,
    data: {
      heading: "What I write about",
      intro: "",
      topics: [{ title: "TypeScript at scale", description: "Typing API layers." }],
    },
  },
]);

describe("llmsProfileFromPages", () => {
  const profile = llmsProfileFromPages(ABOUT, BLOG);

  it("reads the About page's facts as plain text, skipping empty ones", () => {
    expect(profile.industries).toEqual(["MedTech", "**FinTech**"]);
    expect(profile.stack).toEqual([
      { label: "Languages", text: "JavaScript, TypeScript" },
    ]);
    expect(profile.roles).toEqual([
      {
        title: "Lead — Acme",
        details: "2022 — now · Full-time",
        highlights: ["Shipped things"],
      },
    ]);
    expect(profile.education).toEqual([
      { label: "KPI", text: "Master's degree · 2024 — 2026. Skills: AWS" },
      { label: "School", text: "2016" },
    ]);
    expect(profile.recommendations).toEqual([
      {
        label: "Jane Doe, PM · Acme, Managed him directly",
        text: "Great to work with. Would hire again.",
      },
    ]);
  });

  it("takes the blog topics from the Blog page", () => {
    expect(profile.blogTopics).toEqual([
      { label: "TypeScript at scale", text: "Typing API layers." },
    ]);
    expect(llmsProfileFromPages(ABOUT, null).blogTopics).toEqual([]);
  });

  it("is empty without an About page", () => {
    expect(llmsProfileFromPages(null, null)).toEqual({
      industries: [],
      stack: [],
      roles: [],
      education: [],
      recommendations: [],
      blogTopics: [],
    });
  });
});

describe("llmsCertificatesFromPage", () => {
  const links = llmsCertificatesFromPage(ABOUT, "https://tsyvinda.com/about");

  it("lists shown certificates linked to the issuer's verification page", () => {
    expect(links[0]).toEqual({
      title: "Agent-Friendly APIs — Vercel",
      url: "https://academy.example/verify/abc",
      description:
        "issued Dec 2026; credential ID abc; skills: APIs; the link is the issuer's verification page",
    });
    expect(links.map((link) => link.title)).not.toContain("Hidden course — Old");
  });

  it("links the About page's section instead of an unsafe or missing verification link, never the file", () => {
    expect(links[1]).toEqual({
      title: "Scrum Basics — Scrum.org",
      url: "https://tsyvinda.com/about#certifications",
      description: null,
    });
    expect(links.some((link) => link.url.startsWith("https://cdn.example"))).toBe(false);
  });

  it("is empty without the section", () => {
    expect(llmsCertificatesFromPage(page("about", []), "https://tsyvinda.com/about")).toEqual([]);
  });
});
