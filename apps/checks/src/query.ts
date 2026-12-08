// A query state whose view is in the address, against the real framework: the playground's
// `/query`, where one table keeps its view in a search parameter and another gets its rows
// from the page's load function for the view in its own. A reload, a link, a step back and a
// step forward are the browser's, which no test page has.
// Against a dev server it also hears what Svelte says of markup that differs as it hydrates:
//   pnpm --filter playground dev --port 5174
//   PLAYGROUND=http://127.0.0.1:5174 node src/query.ts
// usage: node src/query.ts [chromium firefox webkit]
import { chromium, firefox, webkit, type Browser } from "playwright";
import { inTurn } from "./in-turn.ts";
import { fetchedRows } from "./query/fetched.ts";
import { base, open, until } from "./query/page.ts";
import { keptView } from "./query/kept.ts";
import { Tally } from "./tally.ts";

const engines = { chromium, firefox, webkit };
type Engine = keyof typeof engines;
const isEngine = (name: string): name is Engine => name in engines;
const asked = process.argv.slice(2).filter((name) => isEngine(name));
const names: Engine[] = asked.length > 0 ? asked : ["chromium", "firefox", "webkit"];

const tally = new Tally();

// A dev server compiles a page when it is first asked for, and loads it again when it finds a
// dependency it had not seen. Both are over before anything is checked.
async function warm(browser: Browser): Promise<void> {
  const page = await browser.newPage();
  await page.goto(`${base}/query`, { waitUntil: "load", timeout: 120_000 });
  await page.waitForSelector("[data-live]", { state: "attached", timeout: 120_000 });
  await page.waitForTimeout(1000);
  await page.close();
  const seen = await open(browser);
  await until(seen.page, "window.list.live()", 300);
  await seen.context.close();
}

await inTurn(names, async (name, index) => {
  const browser = await engines[name].launch();
  if (index === 0) await warm(browser);
  await keptView(tally, name, browser);
  await fetchedRows(tally, name, browser);
  await browser.close();
});
tally.end();
