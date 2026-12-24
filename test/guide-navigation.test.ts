import test from "node:test";
import assert from "node:assert/strict";
import { migrateLegacyGuideNavigation } from "../src/guide-navigation.ts";

const origin = "https://kubohiroya.github.io";
const canonical = origin + "/turbowarp-plus-packages/courses.html";
const legacy =
  origin + "/turbowarp-plus-guides-intro/talk-lessons/specialists.html";

function fixture(url: string, lang = "ja") {
  const separator = {
    removed: false,
    getAttribute: () => "true",
    remove() {
      this.removed = true;
    },
  };
  const direct = { href: canonical };
  const trailing = {
    href: legacy,
    removed: false,
    closest: () => ({ querySelectorAll: () => [direct, trailing] }),
    previousElementSibling: separator,
    remove() {
      this.removed = true;
    },
  };
  const standalone = {
    href: legacy,
    textContent: "他の専門講座",
    closest: () => null,
  };
  const unrelated = {
    href: origin + "/unrelated/specialists.html",
    textContent: "unrelated",
    closest: () => null,
  };
  const doc = {
    URL: url,
    documentElement: { lang },
    querySelectorAll: () => [trailing, standalone, unrelated],
  } as unknown as Document;
  return { doc, separator, trailing, standalone, unrelated };
}

test("migrate already-published guide breadcrumbs once without duplicating the canonical link", () => {
  const f = fixture(origin + "/turbowarp-plus-guides-git/");
  migrateLegacyGuideNavigation(f.doc);
  assert.equal(f.separator.removed, true);
  assert.equal(f.trailing.removed, true);
  assert.equal(f.standalone.href, canonical);
  assert.equal(f.standalone.textContent, "全講座一覧");
  assert.equal(f.unrelated.textContent, "unrelated");
});

test("migrate English text but not unrelated sites", () => {
  const e = fixture(origin + "/turbowarp-plus-guides-editor/features/", "en");
  e.standalone.href = legacy.replace("guides-intro", "guides-editor");
  migrateLegacyGuideNavigation(e.doc);
  assert.equal(e.standalone.textContent, "All courses");
  const f = fixture("https://example.com/turbowarp-plus-guides-git/");
  migrateLegacyGuideNavigation(f.doc);
  assert.equal(f.trailing.removed, false);
  assert.equal(f.standalone.href, legacy);
});
