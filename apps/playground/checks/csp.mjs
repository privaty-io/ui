// The playground under a content security policy: every page is loaded, layers are opened and
// the theme is switched, and nothing may be refused by the policy.
// Build and serve it first:
//   PLAYGROUND_CSP=strict pnpm --filter playground build
//   pnpm --filter playground preview --port 4174
// usage: node csp.mjs [chromium firefox webkit]
import { readdirSync } from "node:fs";
import * as playwright from "playwright";

const base = process.env.PLAYGROUND ?? "http://127.0.0.1:4174";
const names =
  process.argv.slice(2).length > 0 ? process.argv.slice(2) : ["chromium", "firefox", "webkit"];
const routes = new URL("../src/routes/", import.meta.url);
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

let failed = 0;
function check(what, ok, detail) {
  if (!ok) failed += 1;
  console.log(`${ok ? "ok  " : "FAIL"} ${what}${ok ? "" : ` (${JSON.stringify(detail)})`}`);
}

// Opens what a page has to open: a refusal shows when a layer is drawn, not before.
const OPEN = `
  const triggers = [...document.querySelectorAll("main [aria-haspopup], main [aria-expanded]")];
  for (const trigger of triggers.slice(0, 6)) trigger.click();
  return triggers.length;`;

async function sweep(context, name) {
  const page = await context.newPage();
  const refused = [];
  const said = [];
  page.on("console", (message) => {
    if (/content.security.policy/iu.test(message.text())) said.push(message.text().slice(0, 160));
  });
  for (const path of pages) {
    await page.goto(`${base}${path}`, { waitUntil: "load" });
    await page.waitForTimeout(250);
    await page.evaluate((source) => new Function(source)(), OPEN).catch(() => 0);
    await page.waitForTimeout(250);
    const here = await page.evaluate(() => window.refused);
    refused.push(...here.map((entry) => `${path}: ${entry}`));
  }
  check(
    `${name}: nothing is refused on ${pages.length} pages`,
    refused.length === 0,
    refused.slice(0, 6),
  );
  check(`${name}: the console names no policy`, said.length === 0, said.slice(0, 3));
  await page.close();
  return refused.length;
}

async function theme(browser, name) {
  // No cookie and a dark system: only the script in the head can know before the app loads.
  const context = await browser.newContext({ colorScheme: "dark" });
  await context.addInitScript(WATCH);
  const page = await context.newPage();
  const response = await page.goto(`${base}/foundations`, { waitUntil: "load" });
  const policy = response?.headers()["content-security-policy"] ?? "";
  check(
    `${name}: the policy has a nonce and no inline script`,
    /script-src[^;]*'nonce-/u.test(policy) && !/script-src[^;]*unsafe-inline/u.test(policy),
    policy.slice(0, 200),
  );
  const markup = await response.text();
  const scripts = markup.match(/<script(?![^>]*\bsrc=)[^>]*>/gu) ?? [];
  check(
    `${name}: every script in the markup carries the nonce`,
    scripts.length > 0 && scripts.every((tag) => tag.includes("nonce=")),
    scripts,
  );
  const early = await page.evaluate(() => window.early);
  check(
    `${name}: the theme is set before the app loads`,
    early?.theme === "dark" && early?.themePreference === "system",
    early,
  );
  await page.waitForTimeout(300);
  const toggle = page.locator('[data-ui="theme-toggle"]').first();
  await toggle.click();
  await page.waitForTimeout(600);
  const after = await page.evaluate(() => ({
    ...document.documentElement.dataset,
    refused: window.refused,
  }));
  check(`${name}: the toggle switches the theme`, after.themePreference !== "system", after);
  check(`${name}: the switch is refused nothing`, after.refused.length === 0, after.refused);
  await context.close();
}

for (const name of names) {
  const browser = await playwright[name].launch();
  await theme(browser, name);
  const context = await browser.newContext();
  await context.addInitScript(WATCH);
  await sweep(context, name);
  await browser.close();
}
console.log(failed === 0 ? "all ok" : `${failed} failed`);
process.exitCode = failed === 0 ? 0 : 1;
