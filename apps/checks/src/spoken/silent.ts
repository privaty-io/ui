// The journeys without a screen reader: what has the focus after each key. A journey is tried
// here before it is pushed, since a run under a screen reader takes a quarter of an hour and
// a key that leads somewhere else than was meant says nothing of use.
// Serve the playground first, or name one that runs: PLAYGROUND=http://localhost:5173
// usage: node src/spoken/silent.ts [chromium|firefox|webkit] [journey ...]
import { chromium, firefox, webkit, type Page } from "playwright";
import { inTurn, pause } from "../in-turn.ts";
import { FOCUSED, type Journey } from "./journey.ts";
import { journeys } from "./journeys.ts";

const base = process.env.PLAYGROUND ?? "http://127.0.0.1:4173";
const engines = { chromium, firefox, webkit };
type Engine = keyof typeof engines;
const isEngine = (name: string): name is Engine => name in engines;
const [first = "", ...others] = process.argv.slice(2);
const engine: Engine = isEngine(first) ? first : "chromium";
const wanted = isEngine(first) ? others : [first, ...others].filter((name) => name !== "");

async function press(page: Page, key: string): Promise<void> {
  if (key.startsWith("type:")) await page.keyboard.type(key.slice(5));
  else if (key.startsWith("wait:")) await pause(Number(key.slice(5)));
  else await page.keyboard.press(key);
}

async function through(page: Page, journey: Journey): Promise<string> {
  await page.goto(`${base}${journey.path}`, { waitUntil: "load" });
  const start = page.locator(journey.start).first();
  await start.waitFor({ timeout: 10_000 });
  await start.focus();
  // As `walk` does: a page is still measuring as it loads, and what is clipped becomes a tab
  // stop a moment after.
  await pause(600);
  const lines: string[] = [];
  await inTurn(["Shift+Tab", "Tab", ...journey.keys], async (key) => {
    await press(page, key);
    await pause(250);
    lines.push(`  ${key} [${await page.evaluate<string>(FOCUSED)}]`);
  });
  return `${journey.name} (${journey.path})\n${lines.join("\n")}`;
}

const browser = await engines[engine].launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const chosen = journeys.filter(({ name }) => wanted.length === 0 || wanted.includes(name));
await inTurn(chosen, async (journey) => {
  console.log(await through(page, journey));
});
await browser.close();
