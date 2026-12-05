import { LOCALE_LABELS, type Locale } from "@/i18n/locales";

import { AGENT_TOOLS, MCP_ENDPOINT_PATH } from "./agent/toolDefinitions";
import { EMAIL, SITE_URL, SOCIAL_LINKS } from "./site";

/** MCP Server Card (`app/.well-known/mcp/server-card.json`). */
const MCP_SERVER_CARD_PATH = "/.well-known/mcp/server-card.json";

/** One linked entry of an llms.txt section. */
export type LlmsLink = {
  title: string;
  url: string;
  description?: string | null;
};

/** A labelled fact line, e.g. a stack group ("Languages": "JavaScript, TypeScript"). */
export type LlmsEntry = {
  label: string;
  text: string;
};

/** One job: "Title — Company", its period/place/type, and what was done there. */
export type LlmsRole = {
  title: string;
  details: string;
  highlights: string[];
};

/** Who the site is about, from the CMS (About and Blog pages); every list may be empty. */
export type LlmsProfile = {
  industries: string[];
  stack: LlmsEntry[];
  roles: LlmsRole[];
  education: LlmsEntry[];
  recommendations: LlmsEntry[];
  blogTopics: LlmsEntry[];
};

/** Pages and posts of one language version of the site. */
export type LlmsLocaleSection = {
  locale: Locale;
  pages: LlmsLink[];
  posts: LlmsLink[];
};

export type LlmsTxtInput = {
  name: string;
  summary: string;
  details: string;
  /** Facts for the preamble; null when the About page is unavailable or not indexed. */
  profile: LlmsProfile | null;
  /** First entry is the default language; the rest are listed as translations. */
  sections: LlmsLocaleSection[];
  /** Shown certificates, each linked to its verification page. */
  certificates: LlmsLink[];
  /** Secondary links (legal, sitemap) for the llms.txt "Optional" section. */
  optional: LlmsLink[];
};

/** Single-line text safe inside a Markdown link label / list item. */
function inline(text: string): string {
  return text
    .replace(/\s+/g, " ")
    .replace(/([[\]])/g, "\\$1")
    .trim();
}

function linkLine({ title, url, description }: LlmsLink): string {
  const line = `- [${inline(title)}](${url})`;
  return description ? `${line}: ${inline(description)}` : line;
}

function linkList(links: LlmsLink[]): string {
  return links.map(linkLine).join("\n");
}

function entryList(entries: LlmsEntry[]): string {
  return entries
    .map(({ label, text }) => `- ${inline(label)}: ${inline(text)}`)
    .join("\n");
}

function roleItem({ title, details, highlights }: LlmsRole): string {
  const headline = details
    ? `- **${inline(title)}** (${inline(details)})`
    : `- **${inline(title)}**`;
  return [headline, ...highlights.map((line) => `  - ${inline(line)}`)].join(
    "\n",
  );
}

/** A bold label and its list; nothing when the list is empty. */
function labelledList(label: string, items: string): string | null {
  return items ? `**${label}:**\n\n${items}` : null;
}

/**
 * The profile as preamble paragraphs and lists. The llms.txt format allows no headings before
 * the first H2 section, and readers always keep this part, so the facts go here.
 */
function profileBlocks(profile: LlmsProfile): string[] {
  const quoted = profile.recommendations.map(({ label, text }) => ({
    label,
    text: `“${text}”`,
  }));
  return [
    profile.industries.length > 0
      ? `**Industries:** ${profile.industries.map(inline).join(", ")}`
      : null,
    labelledList("Stack", entryList(profile.stack)),
    labelledList("Experience", profile.roles.map(roleItem).join("\n")),
    labelledList("Education", entryList(profile.education)),
    labelledList("Recommendations", entryList(quoted)),
    labelledList("Blog topics", entryList(profile.blogTopics)),
  ].filter((block): block is string => block !== null);
}

/** How agents can read the site besides HTML: the MCP endpoint, its card and Markdown pages. */
function agentSection(): string {
  const tools = AGENT_TOOLS.map(
    (tool) => `\`${tool.name}\` (${tool.title})`,
  ).join(", ");
  return [
    "## For AI agents",
    "Every page answers in Markdown when requested with the header `Accept: text/markdown`.",
    linkList([
      {
        title: "MCP server",
        url: `${SITE_URL}${MCP_ENDPOINT_PATH}`,
        description: `Streamable HTTP, no sign-in, read-only tools: ${tools}`,
      },
      {
        title: "MCP server card",
        url: `${SITE_URL}${MCP_SERVER_CARD_PATH}`,
        description: "How to connect, readable without connecting",
      },
    ]),
  ].join("\n\n");
}

/**
 * `/llms.txt` (https://llmstxt.org): a Markdown map of the site for language models —
 * H1 name, blockquote summary, the profile (stack, experience, education, recommendations,
 * blog topics), then link sections: profiles, pages, posts, certificates, agent access, and
 * the other languages.
 */
export function buildLlmsTxt(input: LlmsTxtInput): string {
  const [primary, ...translations] = input.sections;
  const blocks: string[] = [
    `# ${input.name}`,
    `> ${inline(input.summary)}`,
    input.details,
    ...(input.profile ? profileBlocks(input.profile) : []),
    [
      "## Profiles",
      linkList([
        { title: "LinkedIn", url: SOCIAL_LINKS.linkedin },
        { title: "Telegram", url: SOCIAL_LINKS.telegram },
        { title: "Email", url: SOCIAL_LINKS.email, description: EMAIL },
      ]),
    ].join("\n\n"),
  ];

  if (primary) {
    blocks.push(`## Pages\n\n${linkList(primary.pages)}`);
    if (primary.posts.length > 0) {
      blocks.push(`## Blog posts\n\n${linkList(primary.posts)}`);
    }
  }

  if (input.certificates.length > 0) {
    blocks.push(
      `## Courses and certifications\n\n${linkList(input.certificates)}`,
    );
  }

  blocks.push(agentSection());

  for (const section of translations) {
    const label = LOCALE_LABELS[section.locale].name;
    blocks.push(
      `## ${label} (${section.locale})\n\n${linkList([...section.pages, ...section.posts])}`,
    );
  }

  if (input.optional.length > 0) {
    blocks.push(`## Optional\n\n${linkList(input.optional)}`);
  }

  return `${blocks.join("\n\n")}\n`;
}
