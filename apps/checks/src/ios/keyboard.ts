// The on-screen keyboard of iOS, which no test browser has: Safari in the iOS Simulator at
// the playground's `/keyboard`. Everything is found and pressed as the phone sees it, with a
// real touch. Each state is read twice: what the page reports, and where the phone says
// things stand on its screen, which no quirk of the page's own coordinates reaches.
// usage: IOS_UDID=… node src/ios/keyboard.ts
import { mkdirSync, writeFileSync } from "node:fs";
import { pause } from "../in-turn.ts";
import { at, numberAt, textAt } from "../json.ts";
import { notice } from "../report.ts";
import { Tally } from "../tally.ts";
import { Safari, type Frame } from "./safari.ts";

const server = process.env.APPIUM_SERVER ?? "http://127.0.0.1:4723";
const base = process.env.PLAYGROUND ?? "http://127.0.0.1:4173";
const out = new URL("../../test-results/ios/", import.meta.url).pathname;
mkdirSync(out, { recursive: true });

const device = `${process.env.IOS_NAME ?? "iPhone"} iOS ${process.env.IOS_VERSION ?? "?"}`;
const tally = new Tally();
const states: Record<string, unknown> = {};

// What the browser reports of its viewports, and where the modal and the field stand.
const READ = `
  const view = window.visualViewport;
  const root = getComputedStyle(document.documentElement);
  const round = (value) => Math.round(value * 10) / 10;
  const frame = (element) => {
    if (!element) return null;
    const box = element.getBoundingClientRect();
    return { top: round(box.top), bottom: round(box.bottom), height: round(box.height) };
  };
  const focused = document.activeElement;
  return {
    inner: [window.innerWidth, window.innerHeight],
    visual: { height: round(view.height), top: round(view.offsetTop), pageTop: round(view.pageTop), scale: view.scale },
    scrollY: round(window.scrollY),
    published: [root.getPropertyValue("--ui-visual-viewport-top"), root.getPropertyValue("--ui-visual-viewport-height")],
    focused: focused ? focused.tagName + (focused.labels?.[0] ? " " + focused.labels[0].textContent.trim() : "") : null,
    field: focused && focused !== document.body ? frame(focused) : null,
    surface: frame(document.querySelector('[role="dialog"]')),
  };`;

// Brings the control a label names into the middle of the page.
const reveal = (label: string): string => `
  const named = [...document.querySelectorAll("label")].find((entry) => entry.textContent.trim() === ${JSON.stringify(label)});
  document.getElementById(named?.htmlFor ?? "")?.scrollIntoView({ block: "center" });`;

const bottom = (frame: Frame): number => frame.y + frame.height;

// For what is tried on the way out, when the run has already said what went wrong.
function quietly(): void {
  // Nothing to do.
}

interface State {
  page: unknown;
  keyboard: Frame | null;
}

async function one(safari: Safari, type: string, label?: string): Promise<Frame | null> {
  return (await safari.frames(type, label)).at(-1) ?? null;
}

async function state(safari: Safari, name: string): Promise<State> {
  const read = { page: await safari.page(READ), keyboard: await one(safari, "Keyboard") };
  states[name] = read;
  await safari.screenshot(`${out}${name}.png`);
  notice(name, JSON.stringify(read));
  return read;
}

async function press(safari: Safari, type: string, label: string): Promise<void> {
  const frame = await one(safari, type, label);
  if (frame === null) throw new Error(`The phone shows no ${type} named "${label}".`);
  await safari.tap(frame.x + frame.width / 2, frame.y + frame.height / 2);
}

// A field in the page itself: the browser is left to it.
async function inThePage(safari: Safari): Promise<void> {
  const before = await state(safari, "1-loaded");
  await safari.source(`${out}1-loaded.xml`);
  await safari.page(reveal("A field in the page"));
  await pause(800);
  await press(safari, "TextField", "A field in the page");
  await pause(2500);
  const typing = await state(safari, "2-field-in-the-page");
  const heights = [before, typing].map((read) => numberAt(read.page, "visual", "height"));
  tally.check("the keyboard comes up for a finger on a field", typing.keyboard !== null);
  tally.check(
    "the visual viewport is lower by it",
    (heights.at(1) ?? 0) < (heights.at(0) ?? 0) - 100,
    heights,
  );
  const focused = textAt(typing.page, "focused");
  tally.check(
    "the field that was pressed has the focus",
    focused === "INPUT A field in the page",
    focused,
  );
  await safari.page("document.activeElement.blur(); window.scrollTo(0, 0);");
  await pause(1500);
  const away = await state(safari, "3-keyboard-away");
  tally.check("the keyboard goes when the field is left", away.keyboard === null, away.keyboard);
}

// The same in a sheet, which the library places.
async function inASheet(safari: Safari): Promise<void> {
  await press(safari, "Button", "Sheet");
  await pause(1500);
  const sheet = await state(safari, "4-sheet");
  tally.check("the sheet opens for a finger", at(sheet.page, "surface") !== null, sheet.page);
  await press(safari, "TextField", "First");
  await pause(2500);
  const typing = await state(safari, "5-sheet-with-keyboard");
  await safari.source(`${out}5-sheet-with-keyboard.xml`);
  const field = await one(safari, "TextField", "First");
  const done = await one(safari, "Button", "Done");
  notice("5-on-screen", JSON.stringify({ field, done }));
  const { keyboard } = typing;
  const focused = textAt(typing.page, "focused");
  tally.check("the keyboard comes up for the field in the sheet", keyboard !== null);
  tally.check("the field in the sheet has the focus", focused === "INPUT First", focused);
  // A sheet that stood on the bottom of a page that was panned is higher up than this.
  const gap = keyboard === null || done === null ? Number.NaN : keyboard.y - bottom(done);
  const above = keyboard !== null && field !== null && bottom(field) <= keyboard.y;
  tally.check("on the screen, the field stands above the keyboard", above, [field, keyboard]);
  tally.check("on the screen, the sheet ends right above the keyboard", gap >= 0 && gap <= 80, gap);
  const panned = [numberAt(typing.page, "visual", "top"), numberAt(typing.page, "scrollY")];
  const still = panned.at(0) === 0 && panned.at(1) === numberAt(sheet.page, "scrollY");
  tally.check("the page was not panned for it", still, panned);
}

const safari = await Safari.open(server, process.env.IOS_UDID ?? "", `${base}/keyboard`);
await pause(3000);
try {
  await inThePage(safari);
  await inASheet(safari);
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  tally.check("the run came to its end", false, message.slice(0, 600));
  await safari.screenshot(`${out}where-it-stopped.png`).catch(quietly);
} finally {
  writeFileSync(`${out}keyboard.json`, JSON.stringify({ device, states }, null, 2));
  await safari.close().catch(quietly);
}
notice("checks", `${device}: ${tally.said.join("; ")}`);
tally.end();
