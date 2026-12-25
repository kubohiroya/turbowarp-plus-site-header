import { test } from "node:test";
import assert from "node:assert/strict";

import { escapeHtml, renderHeaderContent } from "../src/markup.ts";
import { resolveSite } from "../src/resolve.ts";
import { FAMILY_MENU } from "../src/sections.ts";

const PAGES = "https://kubohiroya.github.io";

test("the brand links to the family index", () => {
  const html = renderHeaderContent(resolveSite(`${PAGES}/turbowarp-zxing/`));
  assert.match(
    html,
    /href="https:\/\/kubohiroya\.github\.io\/turbowarp-plus-packages\/"/u,
  );
  assert.match(html, /TurboWarp Plus/u);
});

test("it names the package the page belongs to", () => {
  const html = renderHeaderContent(resolveSite(`${PAGES}/turbowarp-zxing/`));
  assert.match(html, /class="twp-header__site">turbowarp-zxing</u);
});

test("it offers the repository and the npm page", () => {
  const html = renderHeaderContent(resolveSite(`${PAGES}/turbowarp-zxing/`));
  assert.match(
    html,
    /href="https:\/\/github\.com\/kubohiroya\/turbowarp-zxing"/u,
  );
  assert.match(
    html,
    /href="https:\/\/www\.npmjs\.com\/package\/@kubohiroya\/turbowarp-zxing"/u,
  );
});

test("the npm link is absent for a site that is not a package", () => {
  const html = renderHeaderContent(
    resolveSite(`${PAGES}/turbowarp-kamishibai-docs/`, { npm: false }),
  );
  assert.doesNotMatch(html, /npmjs\.com/u);
  assert.match(html, /github\.com/u);
});

test("the language link carries its target language, named in that language", () => {
  const declared = [
    { hreflang: "en", href: `${PAGES}/turbowarp-zxing/` },
    { hreflang: "ja", href: `${PAGES}/turbowarp-zxing/ja/` },
  ];

  const english = renderHeaderContent(
    resolveSite(`${PAGES}/turbowarp-zxing/`, { alternates: declared }),
  );
  assert.match(english, /hreflang="ja"[^>]*>.*日本語/su);

  const japanese = renderHeaderContent(
    resolveSite(`${PAGES}/turbowarp-zxing/ja/`, { alternates: declared }),
  );
  assert.match(japanese, /hreflang="en"[^>]*>.*English/su);
});

test("a page with no declared translation shows no language link", () => {
  const html = renderHeaderContent(resolveSite(`${PAGES}/turbowarp-zxing/`));
  assert.doesNotMatch(html, /hreflang=/u);
});

test("gradient ids can be scoped so two headers on a page do not collide", () => {
  const first = renderHeaderContent(resolveSite(`${PAGES}/a/`), {
    idPrefix: "one",
  });
  const second = renderHeaderContent(resolveSite(`${PAGES}/a/`), {
    idPrefix: "two",
  });
  assert.match(first, /id="one-body"/u);
  assert.match(second, /id="two-body"/u);
});

test("markup in a repository name cannot escape into the page", () => {
  const html = renderHeaderContent(
    resolveSite(`${PAGES}/x/`, { repo: '"><script>alert(1)</script>' }),
  );
  assert.doesNotMatch(html, /<script>/u);
  assert.match(html, /&lt;script&gt;/u);
});

test("escapeHtml covers the five characters that matter", () => {
  assert.equal(escapeHtml(`&<>"'`), "&amp;&lt;&gt;&quot;&#39;");
});

test("on the index itself the brand says so", () => {
  const index = "https://kubohiroya.github.io/turbowarp-plus-packages/";
  const onIndex = renderHeaderContent(resolveSite(index));
  assert.match(onIndex, /aria-current="page"/u);

  const elsewhere = renderHeaderContent(
    resolveSite(`${PAGES}/turbowarp-zxing/`),
  );
  assert.doesNotMatch(elsewhere, /aria-current="page"/u);
});

test("the buttons mode draws both languages and marks the current one", () => {
  const html = renderHeaderContent(
    resolveSite(`${PAGES}/turbowarp-zxing/ja/`),
    {
      langSwitch: "buttons",
    },
  );
  assert.match(html, /data-lang="en"[^>]*aria-pressed="false"/u);
  assert.match(html, /data-lang="ja"[^>]*aria-pressed="true"/u);
  assert.match(html, /English/u);
  assert.match(html, /日本語/u);
});

test("the buttons mode replaces the link, rather than adding to it", () => {
  const declared = [{ hreflang: "ja", href: `${PAGES}/turbowarp-zxing/ja/` }];
  const html = renderHeaderContent(
    resolveSite(`${PAGES}/turbowarp-zxing/`, { alternates: declared }),
    { langSwitch: "buttons" },
  );
  assert.doesNotMatch(html, /hreflang=/u);
});

/** The label of each menu item marked as current, with how it is marked. */
const current = (html: string): string[][] =>
  [
    ...html.matchAll(
      /twp-header__item" href="[^"]*" aria-current="(\w+)">([^<]+)</gu,
    ),
  ].map(([, kind, label]) => [label ?? "", kind ?? ""]);

test("every page carries the family menu, in the page's language", () => {
  const labels = (html: string) =>
    [...html.matchAll(/twp-header__item"[^>]*>([^<]+)</gu)].map(
      ([, label]) => label,
    );
  const page = `${PAGES}/turbowarp-zxing/`;
  assert.deepEqual(
    labels(renderHeaderContent(resolveSite(page, { lang: "ja" }))),
    ["つくる", "まなぶ", "紙芝居", "アプリ", "拡張", "開発"],
  );
  assert.deepEqual(
    labels(renderHeaderContent(resolveSite(page, { lang: "en" }))),
    ["Create", "Learn", "Kamishibai", "Apps", "Extensions", "Develop"],
  );
});

test("the menu marks the part of the family a package belongs to", () => {
  for (const [path, label] of [
    ["turbowarp-plus-editor/features/", "Create"],
    ["turbowarp-plus-editor/", "Create"],
    ["turbowarp-plus-guides-git/", "Learn"],
    ["turbowarp-kamishibai-docs/", "Kamishibai"],
    ["turbowarp-photogrammetry-app/", "Apps"],
    ["turbowarp-zxing/", "Extensions"],
    // The dashboard covers the whole family; it is reached from Develop.
    ["turbowarp-plus-packages/dashboard.html", "Develop"],
    ["turbowarp-extension-template/", "Develop"],
    ["turbowarp-plus-editor-git/", "Develop"],
    ["sb3-toolchain/", "Develop"],
  ] as const) {
    const html = renderHeaderContent(resolveSite(`${PAGES}/${path}`));
    assert.deepEqual(current(html), [[label, "true"]], path);
  }
});

test("a menu item's own page is marked as the page itself", () => {
  for (const [path, label] of [
    ["turbowarp-plus-editor/editor.html?lang=en", "Create"],
    ["turbowarp-plus-packages/courses.html", "Learn"],
    ["turbowarp-plus-packages/extensions.html#category-data", "Extensions"],
    ["turbowarp-plus-packages/apps.html#category-foundation", "Apps"],
    ["turbowarp-plus-packages/develop.html", "Develop"],
  ] as const) {
    const html = renderHeaderContent(resolveSite(`${PAGES}/${path}`));
    assert.deepEqual(current(html), [[label, "page"]], path);
  }
  const entry = resolveSite(`${PAGES}/turbowarp-plus-packages/`);
  assert.deepEqual(current(renderHeaderContent(entry)), []);
});

test("a page can name its section, or none", () => {
  const page = `${PAGES}/turbowarp-scene-graph/`;
  const named = resolveSite(page, { section: "develop" });
  assert.deepEqual(current(renderHeaderContent(named)), [["Develop", "true"]]);
  const none = resolveSite(page, { section: null });
  assert.deepEqual(current(renderHeaderContent(none)), []);
});

test("the menu leads only to the family's own pages", () => {
  for (const { href } of FAMILY_MENU) {
    assert.ok(href.startsWith(`${PAGES}/turbowarp-`), href);
  }
});

test("the family menu opens the primary destinations directly", () => {
  assert.deepEqual(
    FAMILY_MENU.map(({ href }) => href),
    [
      `${PAGES}/turbowarp-plus-editor/editor.html`,
      `${PAGES}/turbowarp-plus-packages/courses.html`,
      `${PAGES}/turbowarp-kamishibai-app/`,
      `${PAGES}/turbowarp-plus-packages/apps.html`,
      `${PAGES}/turbowarp-plus-packages/extensions.html`,
      `${PAGES}/turbowarp-plus-packages/develop.html`,
    ],
  );
});

test("the closed disclosure controls the one family menu in either language", () => {
  for (const [lang, label] of [
    ["en", "Main menu"],
    ["ja", "全体メニュー"],
  ] as const) {
    const html = renderHeaderContent(resolveSite(PAGES, { lang }), {
      idPrefix: "sample",
    });
    assert.ok(
      html.includes(
        `<details class="twp-header__disclosure"><summary aria-controls="sample-menu">${label}</summary></details>`,
      ),
    );
    assert.match(html, /<nav class="twp-header__menu" id="sample-menu"/u);
    assert.equal(html.match(/class="twp-header__item"/gu)?.length, 6);
  }
});
