// The on-screen keyboard of iOS, which no test browser has: Safari in the iOS Simulator at
// the playground's `/keyboard`. Everything is found and pressed as the phone sees it, with a
// real touch. Each state is read twice: what the page reports, and where the phone says
// things stand on its screen, which no quirk of the page's own coordinates reaches.
// usage: IOS_UDID=… node src/ios/keyboard.ts
import { mkdirSync, writeFileSync } from "node:fs";
import { inTurn, pause } from "../in-turn.ts";
import { at, numberAt, textAt } from "../json.ts";
import { notice } from "../report.ts";
import { Tally } from "../tally.ts";
import { listing } from "./listing.ts";
import { focusOn, MODAL_OPEN, READ, reveal, sizeInModal, WATCH } from "./page.ts";
import { alike, colorAt, down, pictureOf } from "./pixels.ts";
import { Safari, type Frame, type What } from "./safari.ts";

const server = process.env.APPIUM_SERVER ?? "http://127.0.0.1:4723";
const base = process.env.PLAYGROUND ?? "http://127.0.0.1:4173";
const out = new URL("../../test-results/ios/", import.meta.url).pathname;
mkdirSync(out, { recursive: true });

const device = `${process.env.IOS_NAME ?? "iPhone"} iOS ${process.env.IOS_VERSION ?? "?"}`;
const tally = new Tally();
const states: Record<string, unknown> = {};
// Everything the run saw, in the order it saw it. The workflow says its end as notices.
const journal: string[] = [];

function say(title: string, text: string): void {
  journal.push(`## ${title}\n${text}`);
  console.log(`${title}: ${text.slice(0, 400)}`);
}

const bottom = (frame: Frame): number => frame.y + frame.height;

// For what is tried on the way out, when the run has already said what went wrong.
function quietly(): void {
  // Nothing to do.
}

interface State {
  page: unknown;
  keyboard: Frame | null;
}

async function one(safari: Safari, what: What): Promise<Frame | null> {
  return (await safari.frames(what)).at(-1) ?? null;
}

async function state(safari: Safari, name: string, listed = false): Promise<State> {
  const read = { page: await safari.page(READ), keyboard: await one(safari, { type: "Keyboard" }) };
  states[name] = read;
  await safari.screenshot(`${out}${name}.png`);
  say(name, JSON.stringify(read));
  if (listed)
    say(`${name}, on the screen`, listing(await safari.source(`${out}${name}.xml`)).join("\n"));
  return read;
}

// Safari greets a new phone with a tip that lies over the whole page and takes the presses.
async function closeTip(safari: Safari): Promise<void> {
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
async function ownButton(safari: Safari, label: string): Promise<Frame | null> {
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

async function press(safari: Safari, what: What, landed: string): Promise<string> {
  let how = "nothing";
  await safari.page(reveal(what.label ?? ""));
  await pause(800);
  await inTurn(ways, async (way) => {
    if (how !== "nothing") return;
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

// A field in the page itself: the browser is left to it.
async function inThePage(safari: Safari): Promise<void> {
  const before = await state(safari, "1-loaded", true);
  const label = "A field in the page";
  const how = await press(safari, { type: "TextField", label }, focusOn(label));
  const typing = await state(safari, "2-field-in-the-page", true);
  const heights = [before, typing].map((read) => numberAt(read.page, "visual", "height"));
  tally.check("a press on a field reaches the page", how !== "nothing", how);
  tally.check("the keyboard comes up for a finger on a field", typing.keyboard !== null);
  tally.check(
    "the visual viewport is lower by it",
    (heights.at(1) ?? 0) < (heights.at(0) ?? 0) - 100,
    heights,
  );
  const focused = textAt(typing.page, "focused");
  tally.check("the field that was pressed has the focus", focused === `INPUT ${label}`, focused);
  await safari.page("document.activeElement.blur(); window.scrollTo(0, 0);");
  await pause(1500);
  const away = await state(safari, "3-keyboard-away");
  tally.check("the keyboard goes when the field is left", away.keyboard === null, away.keyboard);
}

// The strip between the sheet's edge and what the phone puts under the page: the sheet's own
// color, or the page showing through. Read off the screenshot of a state.
async function stripUnder(safari: Safari, name: string, sheet: Frame, under: Frame): Promise<void> {
  const screen = await one(safari, { type: "Application" });
  const picture = pictureOf(`${out}${name}.png`, screen?.width ?? 402);
  const edge = bottom(sheet);
  const colors = [edge - 8, edge + 5, edge + 12].map((y) => colorAt(picture, 10, y));
  const lines = down(picture, 10, sheet.y - 20, under.y + 4);
  say(`${name}, colors`, `${JSON.stringify(colors)}\n${lines.join("\n")}`);
  const own = colors.slice(1).every((color) => alike(color, colors.at(0) ?? []));
  tally.check(`${name}: under its edge the sheet goes on in its own color`, own, colors);
}

const dialog = { where: 'label CONTAINS "web dialog"' };

// Where the sheet stands on the screen beside what the phone puts under the page: Safari's
// own bar, the bar of the keyboard, the keyboard. A sheet that stood on the bottom of a page
// that was panned is a keyboard's height further up.
async function sheetOnScreen(safari: Safari, keyboard: Frame | null): Promise<void> {
  const field = await one(safari, { type: "TextField", label: "First" });
  const done = await ownButton(safari, "Done");
  const sheet = await one(safari, dialog);
  const under = (await one(safari, { type: "Toolbar" })) ?? keyboard;
  say("5-on-screen", JSON.stringify({ field, done, sheet, under }));
  const above = keyboard !== null && field !== null && bottom(field) <= keyboard.y;
  tally.check("on the screen, the field stands above the keyboard", above, [field, keyboard]);
  const inside = sheet !== null && done !== null && bottom(done) <= bottom(sheet);
  tally.check("on the screen, the sheet's footer is in the sheet", inside, [done, sheet]);
  const gap = sheet === null || under === null ? Number.NaN : under.y - bottom(sheet);
  tally.check(
    "on the screen, the sheet ends right above the phone's own bars",
    gap >= 0 && gap <= 60,
    gap,
  );
  if (sheet !== null && under !== null)
    await stripUnder(safari, "5-sheet-with-keyboard", sheet, under);
}

// The same in a sheet, which the library places.
async function inASheet(safari: Safari): Promise<void> {
  // A button that opens something is no `Button` to the phone, and a link of the navigation
  // has the same name.
  const opened = await press(safari, { type: "Other", label: "Sheet" }, MODAL_OPEN);
  const sheet = await state(safari, "4-sheet", true);
  tally.check("the sheet opens for a finger", at(sheet.page, "surface") !== null, opened);
  const [surface, bar] = [await one(safari, dialog), await one(safari, { label: "Address" })];
  if (surface !== null && bar !== null) await stripUnder(safari, "4-sheet", surface, bar);
  const how = await press(safari, { type: "TextField", label: "First" }, focusOn("First"));
  const typing = await state(safari, "5-sheet-with-keyboard", true);
  const focused = textAt(typing.page, "focused");
  tally.check("the keyboard comes up for the field in the sheet", typing.keyboard !== null, how);
  tally.check("the field in the sheet has the focus", focused === "INPUT First", focused);
  await sheetOnScreen(safari, typing.keyboard);
  const panned = [numberAt(typing.page, "visual", "top"), numberAt(typing.page, "scrollY")];
  const still = panned.at(0) === 0 && panned.at(1) === numberAt(sheet.page, "scrollY");
  tally.check("the page was not panned for it", still, panned);
}

const safari = await Safari.open(server, process.env.IOS_UDID ?? "", `${base}/keyboard`);
await pause(3000);
try {
  await closeTip(safari);
  await safari.page(WATCH);
  await inThePage(safari);
  await inASheet(safari);
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  tally.check("the run came to its end", false, message.slice(0, 600));
  await safari.screenshot(`${out}where-it-stopped.png`).catch(quietly);
} finally {
  say("checks", `${device}\n${tally.said.join("\n")}`);
  writeFileSync(`${out}keyboard.json`, JSON.stringify({ device, states }, null, 2));
  writeFileSync(`${out}journal.txt`, journal.join("\n\n"));
  await safari.close().catch(quietly);
}
notice("checks", `${device}: ${tally.said.join("; ")}`);
tally.end();
