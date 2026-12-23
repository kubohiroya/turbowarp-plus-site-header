import { test } from "node:test";
import assert from "node:assert/strict";

import { asDemo, demoEditorUrl, findDemo, loadDemos } from "../src/demos.ts";
import { renderHeaderContent } from "../src/markup.ts";
import { resolveSite } from "../src/resolve.ts";

const PAGE = "https://kubohiroya.github.io/turbowarp-zxing/";
const PROJECT = `${PAGE}samples/read-qr.sb3`;
const list = {
  schemaVersion: 1,
  demos: { "turbowarp-zxing": { projectUrl: PROJECT, title: "Read <QR>" } },
};

test("a package with a demo offers to open it in the editor", () => {
  const demo = findDemo(list, "turbowarp-zxing");
  const html = renderHeaderContent(resolveSite(PAGE, { demo, lang: "ja" }));
  assert.match(html, /エディターで試す/u);
  assert.doesNotMatch(html, /<QR>/u);

  assert.ok(demo);
  const url = new URL(demoEditorUrl(demo, "ja"));
  assert.equal(url.pathname, "/turbowarp-plus-editor/editor.html");
  assert.equal(url.searchParams.get("project_url"), PROJECT);
  assert.equal(url.searchParams.get("project_title"), "Read <QR>");
  assert.equal(url.searchParams.get("lang"), "ja");
});

test("a package without a demo shows no button", () => {
  for (const repo of ["turbowarp-other", "constructor", null]) {
    assert.equal(findDemo(list, repo), null);
  }
  assert.doesNotMatch(renderHeaderContent(resolveSite(PAGE)), /Try it/u);
});

test("a list it does not understand gives no demo", () => {
  for (const odd of [
    null,
    [],
    { ...list, schemaVersion: 2 },
    { schemaVersion: 1 },
  ]) {
    assert.equal(findDemo(odd, "turbowarp-zxing"), null);
  }
});

test("only a public HTTPS project becomes a link", () => {
  for (const url of [
    "javascript:alert(1)//.sb3",
    "http://example.org/a.sb3",
    "https://user:pass@example.org/a.sb3",
    "https://example.org/a.html",
    "a.sb3",
    undefined,
  ]) {
    assert.equal(asDemo(url), null, String(url));
  }
});

test("a list that cannot be fetched is no error", async () => {
  const demos = await loadDemos(() => Promise.reject(new Error("offline")));
  assert.equal(demos, null);
});

test("a site can leave out the package row", () => {
  const html = renderHeaderContent(resolveSite(PAGE), { familyOnly: true });
  assert.doesNotMatch(html, /twp-header__package/u);
  assert.match(html, /twp-header__menu/u);
});
