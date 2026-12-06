// The forms package against the real framework, in the playground: a form on an API, SvelteKit's
// remote form behind the same controller, and what each is before its script has run.
// Against a dev server it also hears what Svelte says of markup that differs as it hydrates:
//   pnpm --filter playground dev --port 5174
//   PLAYGROUND=http://127.0.0.1:5174 node src/forms.ts
// usage: node src/forms.ts [chromium firefox webkit]
import { chromium, firefox, webkit, type Browser } from "playwright";
import { apiForm } from "./forms/api.ts";
import { early } from "./forms/early.ts";
import { base } from "./forms/page.ts";
import { remoteForms } from "./forms/remote.ts";
import { inTurn } from "./in-turn.ts";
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
  await inTurn(["/form", "/remote-form"], async (path) => {
    await page.goto(`${base}${path}`, { waitUntil: "load", timeout: 120_000 });
    await page.waitForSelector("[data-live]", { state: "attached", timeout: 120_000 });
    await page.waitForTimeout(1000);
  });
  await page.close();
}

await inTurn(names, async (name, index) => {
  const browser = await engines[name].launch();
  if (index === 0) await warm(browser);
  await early(tally, name, browser);
  await apiForm(tally, name, browser);
  await remoteForms(tally, name, browser);
  await browser.close();
});
tally.end();
