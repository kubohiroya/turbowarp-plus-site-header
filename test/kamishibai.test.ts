import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import {
  NAVIGATION_CONTRACT,
  SITE_SHELL_CSS_URL,
  renderSiteHeader,
  replaceSiteHeader,
} from "@kubohiroya/turbowarp-plus-site-header/kamishibai";

test("every Kamishibai route has one current item per menu and one repository link", async () => {
  for (const rule of NAVIGATION_CONTRACT.currentSectionRules) {
    const options = {
      site: rule.site,
      pathname: rule.pathPrefix,
      assetBase: "../",
    };
    const html = renderSiteHeader(options);
    const menus = [...html.matchAll(/<nav\b[^>]*>[\s\S]*?<\/nav>/gu)].map(
      ([nav]) => nav,
    );
    assert.equal(menus.length, 2);
    for (const nav of menus) {
      assert.equal(nav.match(/ aria-current=/gu)?.length, 1);
    }
    // The family menu, then the Kamishibai one.
    assert.deepEqual(
      menus.map((nav) => nav.match(/<a /gu)?.length),
      [6, 5],
    );
    assert.match(menus[0]!, /aria-current="(?:page|true)">紙芝居</u);
    const item = NAVIGATION_CONTRACT.items.find(
      ({ id }) => id === rule.current,
    )!;
    assert.ok(
      menus[1]!.includes(
        `href="${item.href}" aria-current="page">${item.label}</a>`,
      ),
    );
    assert.equal(html.match(/class="site-repository"/gu)?.length, 1);
    assert.equal(replaceSiteHeader(html, options), html);
    assert.match(html, /src="\.\.\/favicon.png"/u);
  }
  const css = await readFile(SITE_SHELL_CSS_URL, "utf8");
  assert.match(css, /\.twp-header__menu/u);
  assert.match(css, /\.site-nav__link/u);
});
