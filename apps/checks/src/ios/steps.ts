// What every simulator check does on its way: it says what it sees, reads a state of the
// page and of the phone, and presses things as the phone sees them.
import { mkdirSync, writeFileSync } from "node:fs";
import { inTurn, pause } from "../in-turn.ts";
import { numberAt } from "../json.ts";
import { notice } from "../report.ts";
import { Tally } from "../tally.ts";
import { listing } from "./listing.ts";
import { LAID_OUT, READ, reveal, sizeInModal } from "./page.ts";
import type { Frame, Safari, What } from "./safari.ts";

export const out = new URL("../../test-results/ios/", import.meta.url).pathname;
mkdirSync(out, { recursive: true });

export const device = `${process.env.IOS_NAME ?? "iPhone"} iOS ${process.env.IOS_VERSION ?? "?"}`;
export const tally = new Tally();
const states: Record<string, unknown> = {};
// Everything the run saw, in the order it saw it. The workflow says its end as notices.
const journal: string[] = [];

export function say(title: string, text: string): void {
  journal.push(`## ${title}\n${text}`);
  console.log(`${title}: ${text.slice(0, 400)}`);
}

export const bottom = (frame: Frame): number => frame.y + frame.height;

/** For what is tried on the way out, when the run has already said what went wrong. */
export function quietly(): void {
  // Nothing to do.
}

export interface State {
  page: unknown;
  keyboard: Frame | null;
}

export async function one(safari: Safari, what: What): Promise<Frame | null> {
  return (await safari.frames(what)).at(-1) ?? null;
}

/** What the page reports and whether the phone has its keyboard up, with a screenshot. */
export async function state(safari: Safari, name: string, listed = false): Promise<State> {
  const read = { page: await safari.page(READ), keyboard: await one(safari, { type: "Keyboard" }) };
  states[name] = read;
  await safari.screenshot(`${out}${name}.png`);
  say(name, JSON.stringify(read));
  if (listed)
    say(`${name}, on the screen`, listing(await safari.source(`${out}${name}.xml`)).join("\n"));
  return read;
}

// Safari lays a page out as wide as a desk first, and for the phone a moment later. What is
// read or pressed before that is read off another page: waits for it, up to a limit.
export async function laidOut(safari: Safari, waited = 0): Promise<void> {
  if ((await safari.page(LAID_OUT)) === true) return;
  if (waited >= 20_000) {
    tally.note("the page was not laid out for the phone after 20 s");
    return;
  }
  await pause(500);
  await laidOut(safari, waited + 500);
}

// Safari greets a new phone with a tip that lies over the whole page and takes the presses.
// It comes a few seconds after the page, so it is looked for before every press.
export async function closeTip(safari: Safari): Promise<void> {
  const tip = { label: "dismiss popup" };
  if ((await safari.frames(tip)).length === 0) return;
  await safari.press({ type: "Button", label: "Close" });
  await pause(1500);
  const left = (await safari.frames(tip)).length;
  say("Safari's tip", left === 0 ? "closed" : "still there after a press on Close");
  if (left > 0) await safari.tap(40, 300);
}

// The keyboard of the phone may have a button of the same name. The page's own is the one of
// the size the page says it has.
export async function ownButton(safari: Safari, label: string): Promise<Frame | null> {
  const size = await safari.page(sizeInModal(label));
  const found = await safari.frames({ type: "Button", label });
  const off = (frame: Frame): number =>
    Math.abs(frame.width - numberAt(size, "width")) +
    Math.abs(frame.height - numberAt(size, "height"));
  say(`buttons named ${label}`, JSON.stringify({ size, found }));
  return found.toSorted((first, second) => off(first) - off(second)).at(0) ?? null;
}

// The three roads a check has into the phone, tried in turn until the page says it was
// pressed: the thing itself, a tap at its middle, and a finger as pointer actions.
const ways = ["element", "tap", "touch"] as const;

/** Presses what the phone shows until the page says `landed`, and says by which road. */
export async function press(safari: Safari, what: What, landed: string): Promise<string> {
  let how = "nothing";
  await safari.page(reveal(what.label ?? ""));
  await pause(800);
  await inTurn(ways, async (way) => {
    if (how !== "nothing") return;
    await closeTip(safari);
    const frame = await one(safari, what);
    if (frame === null) {
      say(`press ${what.label ?? ""}`, `${way}: the phone shows no such thing`);
      return;
    }
    const [x, y] = [frame.x + frame.width / 2, frame.y + frame.height / 2];
    if (way === "element") await safari.press(what);
    else if (way === "tap") await safari.tap(x, y);
    else await safari.touch(x, y);
    await pause(2500);
    const ok = (await safari.page(`return ${landed};`)) === true;
    say(
      `press ${what.label ?? ""}`,
      `${way} at ${JSON.stringify(frame)}: ${ok ? "landed" : "nothing"}`,
    );
    if (ok) how = way;
  });
  return how;
}

/** Says the findings since `from` as a notice of their own: the run's page shows 1800 characters of one. */
export function section(title: string, from: number): void {
  notice(`checks, ${title}`, `${device}: ${tally.said.slice(from).join("; ")}`);
}

/** Writes what the run saw beside its screenshots. */
export function writeDown(): void {
  say("checks", `${device}\n${tally.said.join("\n")}`);
  writeFileSync(`${out}keyboard.json`, JSON.stringify({ device, states }, null, 2));
  writeFileSync(`${out}journal.txt`, journal.join("\n\n"));
}
