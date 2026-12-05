import { buildLlmsTxt, type LlmsTxtInput } from "./llms";

const input: LlmsTxtInput = {
  name: "Vladyslav Tsyvinda",
  summary: "Full-Stack Lead\n  Developer.",
  details: "Based in Kyiv.",
  profile: {
    industries: ["MedTech", "FinTech"],
    stack: [{ label: "Languages", text: "JavaScript, TypeScript" }],
    roles: [
      {
        title: "Lead — Acme",
        details: "2022 — now · Remote",
        highlights: ["Shipped things", "Led [the] team"],
      },
    ],
    education: [{ label: "KPI", text: "Master's degree · 2024 — 2026" }],
    recommendations: [{ label: "Jane Doe, PM", text: "Great to work with." }],
    blogTopics: [{ label: "TypeScript at scale", text: "Typing API layers." }],
  },
  sections: [
    {
      locale: "en",
      pages: [
        {
          title: "About",
          url: "https://tsyvinda.com/about",
          description: "Bio.",
        },
      ],
      posts: [
        {
          title: "Arrays [part 1]",
          url: "https://tsyvinda.com/blog/arrays",
          description: "Lead (2026-08-07)",
        },
      ],
    },
    {
      locale: "uk",
      pages: [{ title: "Про мене", url: "https://tsyvinda.com/uk/about" }],
      posts: [],
    },
  ],
  certificates: [
    {
      title: "Agent-Friendly APIs — Vercel",
      url: "https://academy.example/verify/abc",
      description: "issued Dec 2026; credential ID abc",
    },
  ],
  optional: [{ title: "Sitemap", url: "https://tsyvinda.com/sitemap.xml" }],
};

describe("buildLlmsTxt", () => {
  const text = buildLlmsTxt(input);

  it("starts with the H1 name and a one-line blockquote summary", () => {
    expect(
      text.startsWith(
        "# Vladyslav Tsyvinda\n\n> Full-Stack Lead Developer.\n\nBased in Kyiv.",
      ),
    ).toBe(true);
  });

  it("puts the profile in the preamble, before the first section and without headings", () => {
    const preamble = text.slice(0, text.indexOf("\n## "));
    expect(preamble).not.toMatch(/^#{2,} /m);
    expect(preamble).toContain("**Industries:** MedTech, FinTech");
    expect(preamble).toContain("**Stack:**\n\n- Languages: JavaScript, TypeScript");
    expect(preamble).toContain(
      "**Experience:**\n\n- **Lead — Acme** (2022 — now · Remote)\n  - Shipped things\n  - Led \\[the\\] team",
    );
    expect(preamble).toContain("**Education:**\n\n- KPI: Master's degree · 2024 — 2026");
    expect(preamble).toContain(
      "**Recommendations:**\n\n- Jane Doe, PM: “Great to work with.”",
    );
    expect(preamble).toContain("**Blog topics:**\n\n- TypeScript at scale: Typing API layers.");
  });

  it("leaves out the profile when there is none", () => {
    const withoutProfile = buildLlmsTxt({ ...input, profile: null });
    expect(withoutProfile).toContain("Based in Kyiv.\n\n## Profiles");
    expect(withoutProfile).not.toContain("**Stack:**");
  });

  it("lists certificates linked to their verification pages", () => {
    expect(text).toContain(
      "## Courses and certifications\n\n- [Agent-Friendly APIs — Vercel](https://academy.example/verify/abc): issued Dec 2026; credential ID abc",
    );
    expect(buildLlmsTxt({ ...input, certificates: [] })).not.toContain(
      "## Courses and certifications",
    );
  });

  it("tells agents about Markdown pages and the MCP server", () => {
    expect(text).toContain("## For AI agents");
    expect(text).toContain("`Accept: text/markdown`");
    expect(text).toMatch(
      /- \[MCP server\]\(https:\/\/tsyvinda\.com\/mcp\): .*`list_blog_posts` .*`get_page` .*`get_contact_details`/,
    );
    expect(text).toContain(
      "- [MCP server card](https://tsyvinda.com/.well-known/mcp/server-card.json)",
    );
  });

  it("lists default-language pages and posts in their own sections", () => {
    expect(text).toContain(
      "## Pages\n\n- [About](https://tsyvinda.com/about): Bio.",
    );
    expect(text).toContain(
      "## Blog posts\n\n- [Arrays \\[part 1\\]](https://tsyvinda.com/blog/arrays): Lead (2026-08-07)",
    );
  });

  it("groups other languages under one section each", () => {
    expect(text).toContain(
      "## Українська (uk)\n\n- [Про мене](https://tsyvinda.com/uk/about)",
    );
  });

  it("ends with the Optional section and a newline", () => {
    expect(text).toMatch(
      /## Optional\n\n- \[Sitemap\]\(https:\/\/tsyvinda\.com\/sitemap\.xml\)\n$/,
    );
  });

  it("omits the blog section when there are no posts", () => {
    const withoutPosts = buildLlmsTxt({
      ...input,
      sections: [{ ...input.sections[0], posts: [] }],
    });
    expect(withoutPosts).not.toContain("## Blog posts");
  });
});
