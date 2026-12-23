import { escapeHtml, renderHeaderContent } from "../markup.ts";
import { resolveSite } from "../resolve.ts";
import navigationContract from "./navigation-contract.json" with { type: "json" };
import type {
  NavigationContract,
  SiteHeaderOptions,
  SiteNavigationOptions,
} from "./types.ts";

export type {
  ChangeLocation,
  CurrentSectionRule,
  NavigationContract,
  NavigationContractItem,
  NavigationSiteSettings,
  SiteHeaderOptions,
  SiteNavigationOptions,
} from "./types.ts";

const githubMark = `<svg class="site-repository__icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M10.226 17.284c-2.965-.36-5.054-2.493-5.054-5.256 0-1.123.404-2.336 1.078-3.144-.292-.741-.247-2.314.09-2.965.898-.112 2.111.36 2.83 1.01.853-.269 1.752-.404 2.853-.404 1.1 0 1.999.135 2.807.382.696-.629 1.932-1.1 2.83-.988.315.606.36 2.179.067 2.942.72.854 1.101 2 1.101 3.167 0 2.763-2.089 4.852-5.098 5.234.763.494 1.28 1.572 1.28 2.807v2.336c0 .674.561 1.056 1.235.786 4.066-1.55 7.255-5.615 7.255-10.646C23.5 6.188 18.334 1 11.978 1 5.62 1 .5 6.188.5 12.545c0 4.986 3.167 9.12 7.435 10.669.606.225 1.19-.18 1.19-.786V20.63a2.9 2.9 0 0 1-1.078.224c-1.483 0-2.359-.808-2.987-2.313-.247-.607-.517-.966-1.034-1.033-.27-.023-.359-.135-.359-.27 0-.27.45-.471.898-.471.652 0 1.213.404 1.797 1.235.45.651.921.943 1.483.943.561 0 .92-.202 1.437-.719.382-.381.674-.718.944-.943"/>
      </svg>`;

export const NAVIGATION_CONTRACT = navigationContract as NavigationContract;
export const NAVIGATION_CONTRACT_VERSION = NAVIGATION_CONTRACT.contractVersion;
export const SITE_SHELL_CSS_URL = new URL("./site-shell.css", import.meta.url);
export const NAVIGATION_CONTRACT_JSON_URL = new URL(
  "./navigation-contract.json",
  import.meta.url,
);

function normalizePath(pathname: string): string {
  const value = pathname || "/";
  return value.startsWith("/") ? value : `/${value}`;
}

export function resolveCurrentSection(
  site: string,
  pathname: string,
): string | null {
  const normalizedPath = normalizePath(pathname);
  const matches = NAVIGATION_CONTRACT.currentSectionRules
    .filter(
      (rule) =>
        rule.site === site &&
        normalizedPath.startsWith(normalizePath(rule.pathPrefix)),
    )
    .sort((left, right) => right.pathPrefix.length - left.pathPrefix.length);
  return matches[0]?.current ?? null;
}

export function renderSiteNavigation({
  site,
  pathname,
}: SiteNavigationOptions): string {
  const settings = NAVIGATION_CONTRACT.siteSettings[site];
  if (!settings)
    throw new Error(`Unknown site in navigation contract: ${site}`);
  const current = resolveCurrentSection(site, pathname);
  if (!current)
    throw new Error(`No current-section rule matches ${site}:${pathname}`);
  const links = NAVIGATION_CONTRACT.items
    .map(({ id, label, href }) => {
      const currentAttribute = id === current ? ' aria-current="page"' : "";
      return `      <a class="site-nav__link" href="${escapeHtml(href)}"${currentAttribute}>${escapeHtml(label)}</a>`;
    })
    .join("\n");
  const repositoryUrl = escapeHtml(settings.repository);
  const repositoryLabel = escapeHtml(settings.repositoryLabel);
  return `<nav class="site-nav" aria-label="紙芝居内メニュー" data-navigation-contract-version="${escapeHtml(NAVIGATION_CONTRACT_VERSION)}">
${links}
    </nav>
    <a class="site-repository" href="${repositoryUrl}" target="_blank" rel="noopener" aria-label="${repositoryLabel}をGitHubで開く" title="${repositoryLabel}をGitHubで開く">
      ${githubMark}
    </a>`;
}

function renderHeaderElement({
  assetBase = "",
  site,
  pathname,
}: SiteHeaderOptions): string {
  const home = NAVIGATION_CONTRACT.items.find(({ id }) => id === "home");
  if (!home)
    throw new Error("The navigation contract is missing the home item.");
  const family = renderHeaderContent(
    resolveSite(new URL(pathname, home.href), {
      repo: site,
      lang: "ja",
      section: "kamishibai",
    }),
    { familyOnly: true, theme: "light" },
  );
  return `<header class="site-header">
  ${family}
  <div class="site-header__inner">
    <a class="site-brand" href="${escapeHtml(home.href)}">
      <img class="site-brand__symbol" src="${escapeHtml(assetBase)}favicon.png" width="40" height="40" alt="">
      <span>TurboWarp紙芝居</span>
    </a>
    ${renderSiteNavigation({ site, pathname })}
  </div>
</header>`;
}

export function renderSiteHeader(options: SiteHeaderOptions): string {
  return `<a class="skip-link" href="#main-content">本文へ移動</a>
${renderHeaderElement(options)}`;
}

/** Replace the existing header only. Keep the page's skip target, footer and body. */
export function replaceSiteHeader(
  source: string,
  options: SiteHeaderOptions,
): string {
  const header =
    /<header\b[^>]*\bclass=(["'])site-header\1[^>]*>[\s\S]*?<\/header>/giu;
  const matches = [...source.matchAll(header)];
  if (matches.length !== 1)
    throw new Error("Expected exactly one site header.");
  return source.replace(header, () => renderHeaderElement(options));
}
