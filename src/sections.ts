import type { FamilySection, SiteContext, SiteLanguage } from "./types.ts";

export const DEFAULT_INDEX_URL =
  "https://kubohiroya.github.io/turbowarp-plus-packages/";
const EDITOR_URL =
  "https://kubohiroya.github.io/turbowarp-plus-editor/editor.html";
const KAMISHIBAI_URL = "https://kubohiroya.github.io/turbowarp-kamishibai-app/";

const INDEX_REPO = "turbowarp-plus-packages";

export interface FamilyMenuItem {
  readonly section: FamilySection;
  readonly label: Readonly<Record<SiteLanguage, string>>;
  readonly href: string;
}

/**
 * The family menu, in the order the entry page shows it.
 *
 * These are places in the family, not packages, so this does not break the
 * rule that the header keeps no list of packages.
 */
export const FAMILY_MENU: readonly FamilyMenuItem[] = [
  {
    section: "create",
    label: { en: "Create", ja: "つくる" },
    href: EDITOR_URL,
  },
  {
    section: "learn",
    label: { en: "Learn", ja: "まなぶ" },
    href: `${DEFAULT_INDEX_URL}courses.html`,
  },
  {
    section: "kamishibai",
    label: { en: "Kamishibai", ja: "紙芝居" },
    href: KAMISHIBAI_URL,
  },
  {
    section: "apps",
    label: { en: "Apps", ja: "アプリ" },
    href: `${DEFAULT_INDEX_URL}apps.html`,
  },
  {
    section: "extensions",
    label: { en: "Extensions", ja: "拡張" },
    href: `${DEFAULT_INDEX_URL}extensions.html`,
  },
  {
    section: "develop",
    label: { en: "Develop", ja: "開発" },
    href: `${DEFAULT_INDEX_URL}develop.html`,
  },
];

export function isFamilySection(
  value: string | null | undefined,
): value is FamilySection {
  return FAMILY_MENU.some(({ section }) => section === value);
}

/**
 * The part of the family a page belongs to, read off its repository's name.
 *
 * The family's naming already says this for almost every site. A page the
 * names get wrong sets the `section` attribute.
 */
export function resolveSection(
  url: URL,
  repo: string | null,
): FamilySection | null {
  if (!repo) return null;

  if (repo === INDEX_REPO) {
    const page = url.pathname.split("/").at(-1) ?? "";
    if (page === "" || page === "index.html") return null; // the entry page
    if (page === "apps.html") return "apps";
    if (page === "extensions.html") return "extensions";
    if (page === "courses.html" || page.startsWith("glossary")) return "learn";
    return "develop";
  }
  if (repo === "turbowarp-plus-editor" || repo === "turbowarp-plus-desktop") {
    return "create";
  }
  if (repo.startsWith("turbowarp-plus-guides-")) return "learn";
  if (repo.startsWith("turbowarp-kamishibai-")) return "kamishibai";
  if (/^turbowarp-.+-app$/u.test(repo)) return "apps";
  // Parts of the editor, the shared contracts and templates, and the tools.
  if (/^turbowarp-(?:plus|extension)-/u.test(repo)) return "develop";
  return repo.startsWith("turbowarp-") ? "extensions" : "develop";
}

/** Whether a menu item points at the very page being read. */
export function isCurrentPage(site: SiteContext, href: string): boolean {
  const target = new URL(href);
  return target.hash === "" && target.origin + target.pathname === site.pageUrl;
}
