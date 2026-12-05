// The playground under a content security policy: every page is loaded, layers are opened and
// the theme is switched, and the policy may refuse nothing.
// Build and serve it first:
//   PLAYGROUND_CSP=strict pnpm --filter playground build
//   pnpm --filter playground preview --port 4174
// usage: node src/csp.ts [chromium firefox webkit]
import { readdirSync } from "node:fs";
import { chromium, firefox, webkit, type Browser, type BrowserContext } from "playwright";
import { inTurn } from "./in-turn.ts";
import { Tally } from "./tally.ts";

const base = process.env.PLAYGROUND ?? "http://127.0.0.1:4174";
const engines = { chromium, firefox, webkit };
type Engine = keyof typeof engines;
const isEngine = (name: string): name is Engine => name in engines;
const asked = process.argv.slice(2).filter((name) => isEngine(name));
const names: Engine[] = asked.length > 0 ? asked : ["chromium", "firefox", "webkit"];

const routes = new URL("../../playground/src/routes/", import.meta.url);
const pages = [
  "/",
  ...readdirSync(routes, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => `/${entry.name}`)
    .toSorted(),
];

// Before any script of the page: what the policy refuses, and the theme as the body begins,
// which is before the app has loaded.
const WATCH = `
  window.refused = [];
  document.addEventListener("securitypolicyviolation", (event) => {
    window.refused.push(event.effectiveDirective + " " + (event.blockedURI || "inline") + " " + (event.sample || ""));
  });
  new MutationObserver((records, observer) => {
    if (!document.body) return;
    window.early = { ...document.documentElement.dataset };
    observer.disconnect();
  }).observe(document, { childList: true, subtree: true });`;

// Opens what a page has to open: a refusal shows when a layer is drawn, not before.
const OPEN = `(() => {
  const triggers = [...document.querySelectorAll("main [aria-haspopup], main [aria-expanded]")];
  for (const trigger of triggers.slice(0, 6)) trigger.click();
})()`;

const tally = new Tally();

async function sweep(context: BrowserContext, name: Engine): Promise<void> {
  const page = await context.newPage();
  const refused: string[] = [];
  const said: string[] = [];
  page.on("console", (message) => {
    if (/content.security.policy/iu.test(message.text())) said.push(message.text().slice(0, 160));
  });
  await inTurn(pages, async (path) => {
    await page.goto(`${base}${path}`, { waitUntil: "load" });
    await page.waitForTimeout(250);
    await page.evaluate(OPEN);
    await page.waitForTimeout(250);
    const here = await page.evaluate<string[]>("window.refused");
    refused.push(...here.map((entry) => `${path}: ${entry}`));
  });
  tally.check(
    `${name}: nothing is refused on ${String(pages.length)} pages`,
    refused.length === 0,
    refused.slice(0, 6),
  );
  tally.check(`${name}: the console names no policy`, said.length === 0, said.slice(0, 3));
  await page.close();
}

type Dataset = Partial<Record<string, string>>;

async function theme(browser: Browser, name: Engine): Promise<void> {
  // No cookie and a dark system: only the script in the head can know before the app loads.
  const context = await browser.newContext({ colorScheme: "dark" });
  await context.addInitScript(WATCH);
  const page = await context.newPage();
  const response = await page.goto(`${base}/foundations`, { waitUntil: "load" });
  const policy = response?.headers()["content-security-policy"] ?? "";
  tally.check(
    `${name}: the policy has a nonce and no inline script`,
    /script-src[^;]*'nonce-/u.test(policy) && !/script-src[^;]*unsafe-inline/u.test(policy),
    policy.slice(0, 200),
  );
  const markup = (await response?.text()) ?? "";
  const scripts = markup.match(/<script(?![^>]*\bsrc=)[^>]*>/gu) ?? [];
  tally.check(
    `${name}: every script in the markup carries the nonce`,
    scripts.length > 0 && scripts.every((tag) => tag.includes("nonce=")),
    scripts,
  );
  const early = await page.evaluate<Dataset | undefined>("window.early");
  tally.check(
    `${name}: the theme is set before the app loads`,
    early?.theme === "dark" && early.themePreference === "system",
    early,
  );
  await page.waitForTimeout(300);
  await page.locator('[data-ui="theme-toggle"]').first().click();
  await page.waitForTimeout(600);
  const after = await page.evaluate<Dataset>("({ ...document.documentElement.dataset })");
  const refused = await page.evaluate<string[]>("window.refused");
  tally.check(`${name}: the toggle switches the theme`, after.themePreference !== "system", after);
  tally.check(`${name}: the switch is refused nothing`, refused.length === 0, refused);
  await context.close();
}

await inTurn(names, async (name) => {
  const browser = await engines[name].launch();
  await theme(browser, name);
  const context = await browser.newContext();
  await context.addInitScript(WATCH);
  await sweep(context, name);
  await browser.close();
});
tally.end();
