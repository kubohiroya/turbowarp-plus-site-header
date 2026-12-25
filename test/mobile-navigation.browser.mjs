import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { chromium } from "playwright-core";
import {
  renderSiteHeader,
  SITE_SHELL_CSS_URL,
} from "../dist/kamishibai/index.js";

test("the static two-level header works with a keyboard and JavaScript disabled", async (t) => {
  const browser = await chromium.launch({ channel: "chrome" });
  t.after(() => browser.close());
  const css = await readFile(SITE_SHELL_CSS_URL, "utf8");
  for (const [repo, path, current] of [
    ["docs", "workshops/", "ワークショップ"],
    ["app", "downloads/", "ダウンロード"],
    ["samples", "", "作品"],
  ]) {
    await t.test(repo, async () => {
      const site = "turbowarp-kamishibai-" + repo;
      const html = renderSiteHeader({
        site,
        pathname: "/" + site + "/" + path,
      });
      const page = await browser.newPage({
        javaScriptEnabled: false,
        viewport: { width: 390, height: 844 },
      });
      await page.setContent(
        '<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}' +
          css +
          "</style>" +
          html,
      );
      const toggle = page.locator("summary");
      const family = page.locator(".twp-header__menu");
      const local = page.getByRole("navigation", { name: "紙芝居内メニュー" });
      const active = () => page.locator(":focus").innerText();
      for (const width of [320, 390, 640]) {
        await page.setViewportSize({ width, height: 844 });
        assert.ok(await toggle.isVisible());
        assert.ok(await family.isHidden());
        assert.equal(
          await local.locator("[aria-current]").innerText(),
          current,
        );
        for (const link of await local.getByRole("link").all()) {
          const box = await link.boundingBox();
          assert.ok(box && box.x >= 0 && box.x + box.width <= width);
        }
        await toggle.focus();
        await page.keyboard.press("Enter");
        for (const link of await family.getByRole("link").all()) {
          await page.keyboard.press("Tab");
          assert.equal(await active(), await link.innerText());
        }
        assert.ok(await local.isVisible());
        await toggle.focus();
        await page.keyboard.press("Space");
        assert.ok(await family.isHidden());
        await page.keyboard.press("Tab");
        assert.equal(await active(), "TurboWarp紙芝居");
        await page.keyboard.press("Tab");
        assert.equal(await active(), "トップ");
      }
      await page.setViewportSize({ width: 1024, height: 768 });
      assert.ok(await toggle.isHidden());
      assert.ok(await family.isVisible());
      assert.equal(await family.getByRole("link").count(), 6);
      await page.close();
    });
  }
});
