// A journey: a page of the playground, a control on it, and the keys a keyboard user would
// press there. What the screen reader says after each of them comes back as text.
import type { Page } from "@playwright/test";
import { inTurn, pause } from "../in-turn.ts";

/** What a journey needs of a screen reader, VoiceOver and NVDA alike. */
export interface Reader {
  press(key: string): Promise<void>;
  type(text: string): Promise<void>;
  lastSpokenPhrase(): Promise<string>;
  spokenPhraseLog(): Promise<string[]>;
  clearSpokenPhraseLog(): Promise<void>;
  navigateToWebContent(): Promise<void>;
}

export interface Journey {
  /** The name of its transcript. */
  name: string;
  /** The playground's page. */
  path: string;
  /**
   * The control it starts at, as a selector. The keyboard leaves it and comes back, so that
   * it is arrived at by a key, from outside whatever group it is in.
   */
  start: string;
  /** The keys after that. `type:` before a text types it, `wait:` before a number waits. */
  keys: readonly string[];
  /** What has to be heard on the way, whichever screen reader it is. */
  heard?: readonly Heard[];
}

export interface Heard {
  /** After which key, counted from the first of `keys`. -1 is the arrival at the start. */
  at: number;
  says?: RegExp;
  never?: RegExp;
}

export interface Said {
  after: string;
  /** What has the focus then, as the page knows it. */
  focused: string;
  /** The last thing the screen reader said. */
  phrase: string;
  /** Everything it said after the key, until it fell silent. */
  since: string[];
}

// What has the focus: the tag, the role or type, the label, and the row a list is at. After
// a line break, the word a screen reader cannot name it without.
const FOCUSED = `(() => {
  const element = document.activeElement;
  if (!element) return "nothing";
  const label = element.labels?.[0]?.textContent ?? element.getAttribute("aria-label") ?? element.textContent ?? "";
  const active = document.getElementById(element.getAttribute("aria-activedescendant") ?? "");
  const kind = element.getAttribute("role") ?? element.getAttribute("type") ?? "";
  const row = active ? active.textContent.trim().replace(/\\s+/g, " ").slice(0, 30) : "";
  const name = label.trim().replace(/\\s+/g, " ").slice(0, 40);
  const shown = [element.tagName.toLowerCase(), kind, name].join(" ") + (row ? " at " + row : "");
  const word = element === document.body ? "" : (row || name).split(/[^\\p{L}\\p{N}]+/u).find(Boolean) ?? "";
  return shown + "\\n" + word;
})()`;

// What is said is written down while it is being said, and a key that comes too early cuts
// it off. Waits until something was said and nothing was added for a moment. NVDA writes a
// long announcement down in parts, the landmark first and the control seconds later: while
// the word that names what has the focus has not been heard, the wait goes on, to a limit. A
// key that says nothing is given two seconds.
async function quiet(reader: Reader, word: string, waited = 0, before = ""): Promise<string[]> {
  const log = await reader.spokenPhraseLog();
  const text = log.join("|");
  const named = word === "" || text.toLowerCase().includes(word.toLowerCase());
  const done = text !== "" && text === before && (named || waited >= 4000);
  if (done || waited >= (text === "" ? 2000 : 8000)) return log;
  await pause(400);
  return quiet(reader, word, waited + 400, text);
}

async function step(reader: Reader, key: string): Promise<void> {
  if (key.startsWith("type:")) await reader.type(key.slice(5));
  else if (key.startsWith("wait:")) await pause(Number(key.slice(5)));
  else await reader.press(key);
}

/** Goes through a journey and gives what was said after each key. */
export async function walk(page: Page, reader: Reader, journey: Journey): Promise<Said[]> {
  await page.goto(journey.path, { waitUntil: "load" });
  const start = page.locator(journey.start).first();
  await start.waitFor({ timeout: 10_000 });
  await reader.navigateToWebContent();
  await start.focus();
  await pause(600);
  const said: Said[] = [];
  await inTurn(["Shift+Tab", "Tab", ...journey.keys], async (key) => {
    await reader.clearSpokenPhraseLog();
    await step(reader, key);
    await pause(300);
    const [focused = "", word = ""] = (await page.evaluate<string>(FOCUSED)).split("\n");
    const since = await quiet(reader, word);
    said.push({ after: key, focused, phrase: since.at(-1) ?? "", since });
  });
  return said;
}

/** A journey as lines of text: the key, what has the focus, and what was said. */
export function transcript(journey: Journey, said: readonly Said[]): string {
  const lines = said.map(
    (entry) => `  ${entry.after} [${entry.focused}]: ${entry.since.join(" | ")}`,
  );
  return `${journey.name} (${journey.path})\n${lines.join("\n")}`;
}

/** What a journey was to hear and did not, or heard and was not to. */
export function misheard(journey: Journey, said: readonly Said[]): string[] {
  const found: string[] = [];
  for (const { at, says, never } of journey.heard ?? []) {
    const entry = said.at(at + 2);
    const text = entry?.since.join(" | ") ?? "";
    const where = `${journey.name}, after ${entry?.after ?? "?"} (${String(at)})`;
    if (says && !says.test(text)) found.push(`${where}: no ${String(says)} in "${text}"`);
    if (never?.test(text) === true) found.push(`${where}: ${String(never)} in "${text}"`);
  }
  return found;
}
