import { DEFAULT_INDEX_URL } from "./sections.ts";
import type { Demo, SiteLanguage } from "./types.ts";

/**
 * The index's list of demo projects, rebuilt every day from the ones it could
 * download. Reading it keeps this header free of a list of its own, and gives
 * a site its button as soon as its demo is published.
 */
export const DEMOS_URL = `${DEFAULT_INDEX_URL}demos-v1.json`;

const EDITOR_URL =
  "https://kubohiroya.github.io/turbowarp-plus-editor/editor.html";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

/** A demo worth linking to: a public HTTPS address of an SB3 file. */
export function asDemo(projectUrl: unknown, title?: unknown): Demo | null {
  if (typeof projectUrl !== "string") return null;
  let url: URL;
  try {
    url = new URL(projectUrl);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password) return null;
  if (!url.pathname.endsWith(".sb3")) return null;
  return {
    projectUrl: url.href,
    title: typeof title === "string" && title.trim() ? title : null,
  };
}

/** One repository's demo from the list, or null for anything unexpected. */
export function findDemo(list: unknown, repo: string | null): Demo | null {
  if (!repo || !isRecord(list) || list.schemaVersion !== 1) return null;
  if (!isRecord(list.demos) || !Object.hasOwn(list.demos, repo)) return null;
  const entry = list.demos[repo];
  return isRecord(entry) ? asDemo(entry.projectUrl, entry.title) : null;
}

/** The address that opens a demo in TurboWarp Plus Editor. */
export function demoEditorUrl(demo: Demo, lang: SiteLanguage): string {
  const url = new URL(EDITOR_URL);
  url.searchParams.set("lang", lang);
  url.searchParams.set("project_url", demo.projectUrl);
  if (demo.title) url.searchParams.set("project_title", demo.title);
  return url.href;
}

let pending: Promise<unknown> | null = null;

/** The list, fetched once a page. A failure costs only the button. */
export function loadDemos(get: typeof fetch = fetch): Promise<unknown> {
  pending ??= get(DEMOS_URL)
    .then((response): unknown => (response.ok ? response.json() : null))
    .catch(() => null);
  return pending;
}
