import { DEFAULT_INDEX_URL } from "./sections.ts";

const COURSE_LIST = `${DEFAULT_INDEX_URL}courses.html`;
const LEGACY = new Set([
  "https://kubohiroya.github.io/turbowarp-plus-guides-intro/talk-lessons/specialists.html",
  "https://kubohiroya.github.io/turbowarp-plus-guides-editor/talk-lessons/specialists.html",
]);

/**
 * Compatibility for already published guide HTML generated before template
 * 0.5.1. Restrict the migration to our guide sites and the two retired URLs.
 * New builds emit the correct ordinary links; without JavaScript the old URL
 * still redirects. Do not manipulate unrelated navigation or user sites.
 */
export function migrateLegacyGuideNavigation(doc: Document): void {
  const page = new URL(doc.URL);
  if (
    page.origin !== new URL(DEFAULT_INDEX_URL).origin ||
    !/^\/turbowarp-plus-guides-[a-z0-9-]+\//.test(page.pathname)
  ) {
    return;
  }
  for (const link of doc.querySelectorAll<HTMLAnchorElement>("a[href]")) {
    if (!LEGACY.has(link.href)) continue;
    const trail = link.closest("[data-guide-up]");
    const hasCourseList = trail
      ? [...trail.querySelectorAll<HTMLAnchorElement>("a[href]")].some(
          (candidate) => candidate.href === COURSE_LIST,
        )
      : false;
    if (hasCourseList) {
      // The preceding separator belongs to this redundant breadcrumb.
      const separator = link.previousElementSibling;
      if (separator?.getAttribute("aria-hidden") === "true") separator.remove();
      link.remove();
    } else {
      link.href = COURSE_LIST;
      link.textContent = doc.documentElement.lang.startsWith("en")
        ? "All courses"
        : "全講座一覧";
    }
  }
}
