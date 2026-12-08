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
  itemText(): Promise<string>;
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
  /**
   * Its keys lead over links. The `Tab` of macOS passes over them, so there the keys would
   * lead out of the page: the journey is not gone through with VoiceOver.
   */
  links?: boolean;
}

/** The journeys this machine's screen reader can be taken on. */
export function passable(journeys: readonly Journey[], platform: string): readonly Journey[] {
  return journeys.filter((journey) => journey.links !== true || platform !== "darwin");
}

export interface Heard {
  /** After which key, counted from the first of `keys`. -1 is the arrival at the start. */
  at: number;
  /**
   * What has the focus then, for this to hold: its tag, its role and its name. A `Tab` of
   * macOS passes over links, and what is said where it stops instead is held to nothing.
   */
  on?: RegExp;
  says?: RegExp;
  never?: RegExp;
  /**
   * What is said in the moment of the arrival by something else: an announcement. A log
   * that holds that alone caught nothing of the arrival, and the reader's cursor is asked.
   */
  beside?: RegExp;
}

export interface Said {
  after: string;
  /** What has the focus then, as the page knows it. */
  focused: string;
  /** The last thing the screen reader said. */
  phrase: string;
  /** Everything it said after the key, until it fell silent. */
  since: string[];
  /** What it has under its cursor, asked for where its log caught nothing of the arrival. */
  item: string;
}

// What has the focus: the tag, the role or type, the label, and the row a list is at. What
// is hidden from a screen reader is left out of the label, as a calendar cell's number is.
export const FOCUSED = `(() => {
  const element = document.activeElement;
  if (!element) return "nothing";
  const told = (node) => [...node.childNodes].map((child) => {
    if (child.nodeType === 3) return child.textContent;
    return child.nodeType === 1 && child.getAttribute("aria-hidden") !== "true" ? told(child) : "";
  }).join("");
  const ids = (element.getAttribute("aria-labelledby") ?? "").split(" ").filter(Boolean);
  const named = ids.map((id) => document.getElementById(id)?.textContent ?? "").join(" ").trim();
  const label = element.labels?.[0]?.textContent ?? element.getAttribute("aria-label") ?? (named || told(element));
  const active = document.getElementById(element.getAttribute("aria-activedescendant") ?? "");
  const kind = element.getAttribute("role") ?? element.getAttribute("type") ?? "";
  const row = active ? active.textContent.trim().replace(/\\s+/g, " ").slice(0, 30) : "";
  const name = label.trim().replace(/\\s+/g, " ").slice(0, 40);
  return [element.tagName.toLowerCase(), kind, name].join(" ") + (row ? " at " + row : "");
})()`;

// Both readers are listened to while a key is pressed, and until they have fallen silent
// after it: the log holds one entry for the key, and nothing is added to it later. A phrase
// that comes after that, a toast that is slow, is not heard at all.
async function heardAfter(reader: Reader): Promise<string[]> {
  await pause(300);
  return (await reader.spokenPhraseLog()).filter((phrase) => phrase !== "");
}

// VoiceOver ends what it says of a control with how to use one: "You are currently on a
// button. To click this button, press Control-Option-Space." It says nothing of the page,
// and is left out of the lines that are read. `journeys.json` has all of it.
const hints =
  /You are currently on [^.]*\.(?: (?:To |Type text or|Press Control-Option)[^.]*\.)*\.?/gu;
const withoutHints = (phrase: string): string => phrase.replaceAll(hints, "").trim();

// Now and then VoiceOver's log holds those hints for a key and nothing of what it arrived
// at, a second time as surely as the first: the hint of the control before, or the end of
// what was said of it, and then the hint of the new one. A reader that arrives says the role
// at the least, so such a log is no sign of a control without a name: it shows nothing. What
// the reader has under its cursor is asked for then, and the journey is held to that.
const keys = /Shortcuts available: '[^']*'/gu;

/** Whether a log holds the hint of what was arrived at, and nothing else of it. */
export function caughtNothing(since: readonly string[]): boolean {
  const all = since.join(" ");
  const found = [...all.matchAll(hints)];
  const last = found.at(-1);
  if (last === undefined) return false;
  // What stands before the hint before the last is left over from the control before.
  const before = found.at(-2);
  const from = before === undefined ? 0 : before.index + before[0].length;
  const own = all.slice(from, last.index) + all.slice(last.index + last[0].length);
  return own.replaceAll(keys, "").replaceAll(/[\s.|]/gu, "") === "";
}

// An announcement that comes as the focus lands (the page of a table whose rows a filter
// changed) is the last thing VoiceOver said by the time it is asked, and the arrival it
// said before that, or cut short for it, is in no log. Which of the two it was the log
// cannot tell: a journey names the announcement, and is held to the cursor there as well.
/** Whether a log holds what a journey says comes beside an arrival, and nothing else. */
export function caughtBeside(since: readonly string[], beside: readonly RegExp[]): boolean {
  const all = withoutHints(since.join(" "));
  const left = (said: RegExp): string => all.replace(said, "").replaceAll(/[\s.|]/gu, "");
  return beside.some((said) => said.test(all) && left(said) === "");
}

const besideAt = (journey: Journey, index: number): RegExp[] =>
  (journey.heard ?? []).flatMap((heard) =>
    heard.at + 2 === index && heard.beside ? [heard.beside] : [],
  );

async function step(reader: Reader, key: string): Promise<void> {
  if (key.startsWith("type:")) await reader.type(key.slice(5));
  else if (key.startsWith("wait:")) await pause(Number(key.slice(5)));
  else await reader.press(key);
}

// On its way into a page the tooling presses the middle of it, for NVDA, and whatever stands
// there is pressed: a checkbox of the page was checked that way, and NVDA said so. Something
// lies over the page while the tooling goes in, and the pointer is taken to a corner after.
const SHIELD = `(() => {
  const shield = document.createElement("div");
  shield.id = "journey-shield";
  shield.style.cssText = "position:fixed;inset:0;z-index:2147483647";
  document.body.append(shield);
})()`;
const UNSHIELD = `document.getElementById("journey-shield")?.remove()`;

async function enter(page: Page, reader: Reader): Promise<void> {
  await page.evaluate(SHIELD);
  try {
    await reader.navigateToWebContent();
  } finally {
    await page.evaluate(UNSHIELD);
  }
  await page.mouse.move(2, 2);
}

/** Goes through a journey and gives what was said after each key. */
export async function walk(page: Page, reader: Reader, journey: Journey): Promise<Said[]> {
  await page.goto(journey.path, { waitUntil: "load" });
  const start = page.locator(journey.start).first();
  await start.waitFor({ timeout: 10_000 });
  await enter(page, reader);
  await start.focus();
  await pause(600);
  const said: Said[] = [];
  await inTurn(["Shift+Tab", "Tab", ...journey.keys], async (key, index) => {
    await reader.clearSpokenPhraseLog();
    await step(reader, key);
    const since = await heardAfter(reader);
    const focused = await page.evaluate<string>(FOCUSED);
    const missed = caughtNothing(since) || caughtBeside(since, besideAt(journey, index));
    const item = missed ? await reader.itemText().catch(() => "") : "";
    said.push({ after: key, focused, phrase: since.at(-1) ?? "", since, item });
  });
  return said;
}

/** A journey as lines of text: the key, what has the focus, and what was said. */
export function transcript(journey: Journey, said: readonly Said[]): string {
  const lines = said.map((entry) => {
    const told = entry.since.map(withoutHints).join(" | ");
    const under = entry.item === "" ? "" : ` (not caught; under the cursor: ${entry.item})`;
    return `  ${entry.after} [${entry.focused}]: ${told}${under}`;
  });
  return `${journey.name} (${journey.path})\n${lines.join("\n")}`;
}

/** What a journey was to hear and did not, or heard and was not to. */
export function misheard(journey: Journey, said: readonly Said[]): string[] {
  const found: string[] = [];
  for (const { at, on, says, never } of journey.heard ?? []) {
    const entry = said.at(at + 2);
    if (on?.test(entry?.focused ?? "") === false) continue;
    const text = entry?.since.join(" | ") ?? "";
    const where = `${journey.name}, after ${entry?.after ?? "?"} (${String(at)})`;
    const item = entry?.item ?? "";
    const held = item === "" ? text : `${text} | under the cursor: ${item}`;
    if (says && !says.test(held)) found.push(`${where}: no ${String(says)} in "${held}"`);
    if (never?.test(text) === true) found.push(`${where}: ${String(never)} in "${text}"`);
  }
  return found;
}
