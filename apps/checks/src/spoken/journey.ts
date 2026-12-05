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
}

export interface Said {
  after: string;
  /** What has the focus then, as the page knows it. */
  focused: string;
  /** The last thing the screen reader said. */
  phrase: string;
  /** Everything it said since the step before. */
  since: string[];
}

// What has the focus: the tag, the role or type, the label, and the row a list is at.
const FOCUSED = `(() => {
  const element = document.activeElement;
  if (!element) return "nothing";
  const label = element.labels?.[0]?.textContent ?? element.getAttribute("aria-label") ?? element.textContent ?? "";
  const active = document.getElementById(element.getAttribute("aria-activedescendant") ?? "");
  const kind = element.getAttribute("role") ?? element.getAttribute("type") ?? "";
  const at = active ? " at " + active.textContent.trim().replace(/\\s+/g, " ").slice(0, 30) : "";
  return [element.tagName.toLowerCase(), kind, label.trim().replace(/\\s+/g, " ").slice(0, 40)].join(" ") + at;
})()`;

// A screen reader may say the key first and what took the focus a moment later. Waits, for
// two seconds at most, until more than a word was said.
async function settled(last: () => Promise<string>, tries = 8): Promise<string> {
  const phrase = await last();
  if (tries === 0 || phrase.trim().includes(" ")) return phrase;
  await pause(250);
  return settled(last, tries - 1);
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
  await reader.clearSpokenPhraseLog();
  const said: Said[] = [];
  let heard = 0;
  await inTurn(["Shift+Tab", "Tab", ...journey.keys], async (key) => {
    await step(reader, key);
    const phrase = await settled(() => reader.lastSpokenPhrase());
    const log = await reader.spokenPhraseLog();
    const focused = await page.evaluate<string>(FOCUSED);
    said.push({ after: key, focused, phrase, since: log.slice(heard) });
    heard = log.length;
  });
  return said;
}

/** A journey as lines of text: the key, what has the focus, and what was said. */
export function transcript(journey: Journey, said: readonly Said[]): string {
  const lines = said.map(
    (entry) => `  ${entry.after} [${entry.focused}]: ${entry.since.join(" | ") || entry.phrase}`,
  );
  return `${journey.name} (${journey.path})\n${lines.join("\n")}`;
}
