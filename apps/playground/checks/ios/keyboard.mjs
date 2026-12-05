// The on-screen keyboard of iOS, which no test browser has: Safari in the iOS Simulator at
// the playground's `/keyboard`. Everything is found and pressed as the phone sees it, with a
// real touch. Each state is read twice: what the page reports, and where the phone says
// things stand on its screen, which no quirk of the page's own coordinates reaches.
// usage: IOS_UDID=… node keyboard.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { openSafari, pause } from "./appium.mjs";
import { notice } from "./report.mjs";

const server = process.env.APPIUM_SERVER ?? "http://127.0.0.1:4723";
const base = process.env.PLAYGROUND ?? "http://127.0.0.1:4173";
const out = new URL("../../test-results/ios/", import.meta.url).pathname;
mkdirSync(out, { recursive: true });

const device = `${process.env.IOS_NAME} iOS ${process.env.IOS_VERSION}`;
const report = { device, states: {}, checks: [] };
function check(what, ok, detail) {
  report.checks.push({ what, ok, detail });
  console.log(`${ok ? "ok  " : "FAIL"} ${what} (${JSON.stringify(detail)})`);
}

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
const reveal = (label) => `
  const named = [...document.querySelectorAll("label")].find((entry) => entry.textContent.trim() === ${JSON.stringify(label)});
  document.getElementById(named?.htmlFor ?? "")?.scrollIntoView({ block: "center" });`;

const safari = await openSafari(server, process.env.IOS_UDID, `${base}/keyboard`);
await pause(3000);

const bottom = (frame) => frame.y + frame.height;
const one = async (type, label) => (await safari.frames(type, label)).at(-1) ?? null;

async function state(name) {
  const read = { page: await safari.page(READ), keyboard: await one("Keyboard") };
  report.states[name] = read;
  await safari.screenshot(`${out}${name}.png`);
  notice(name, JSON.stringify(read));
  return read;
}

async function press(type, label) {
  const frame = await one(type, label);
  if (frame === null) throw new Error(`The phone shows no ${type} named "${label}".`);
  await safari.tap(frame.x + frame.width / 2, frame.y + frame.height / 2);
  return frame;
}

try {
  const before = await state("1-loaded");
  await safari.source(`${out}1-loaded.xml`);

  // A field in the page itself: the browser is left to it.
  await safari.page(reveal("A field in the page"));
  await pause(800);
  await press("TextField", "A field in the page");
  await pause(2500);
  const plain = await state("2-field-in-the-page");
  check("the keyboard comes up for a finger on a field", plain.keyboard !== null, plain.keyboard);
  check(
    "the visual viewport is lower by it",
    plain.page.visual.height < before.page.visual.height - 100,
    [before.page.visual.height, plain.page.visual.height],
  );
  check(
    "the field that was pressed has the focus",
    plain.page.focused === "INPUT A field in the page",
    plain.page.focused,
  );
  await safari.page("document.activeElement.blur(); window.scrollTo(0, 0);");
  await pause(1500);
  const away = await state("3-keyboard-away");
  check("the keyboard goes when the field is left", away.keyboard === null, away.keyboard);

  // The same in a sheet, which the library places.
  await press("Button", "Sheet");
  await pause(1500);
  const sheet = await state("4-sheet");
  check("the sheet opens for a finger", sheet.page.surface !== null, sheet.page.surface);
  await press("TextField", "First");
  await pause(2500);
  const typing = await state("5-sheet-with-keyboard");
  await safari.source(`${out}5-sheet-with-keyboard.xml`);
  const onScreen = { field: await one("TextField", "First"), done: await one("Button", "Done") };
  notice("5-on-screen", JSON.stringify(onScreen));
  report.states["5-sheet-with-keyboard"].onScreen = onScreen;
  const { keyboard } = typing;
  check("the keyboard comes up for the field in the sheet", keyboard !== null, keyboard);
  check(
    "the field in the sheet has the focus",
    typing.page.focused === "INPUT First",
    typing.page.focused,
  );
  check(
    "on the screen, the field stands above the keyboard",
    keyboard !== null && onScreen.field !== null && bottom(onScreen.field) <= keyboard.y,
    [onScreen.field, keyboard],
  );
  check(
    "on the screen, the sheet's footer stands above the keyboard",
    keyboard !== null && onScreen.done !== null && bottom(onScreen.done) <= keyboard.y,
    [onScreen.done, keyboard],
  );
  // A sheet that stood on the bottom of a page that was panned is higher up than this.
  const gap =
    keyboard === null || onScreen.done === null ? null : keyboard.y - bottom(onScreen.done);
  check(
    "on the screen, the sheet ends right above the keyboard",
    gap !== null && gap >= 0 && gap <= 80,
    gap,
  );
  check(
    "the page was not panned for it",
    typing.page.visual.top === 0 && typing.page.scrollY === sheet.page.scrollY,
    [typing.page.visual, typing.page.scrollY],
  );
} catch (error) {
  check("the run came to its end", false, String(error?.message ?? error).slice(0, 600));
  await safari.screenshot(`${out}where-it-stopped.png`).catch(() => {});
} finally {
  writeFileSync(`${out}keyboard.json`, JSON.stringify(report, null, 2));
  await safari.close().catch(() => {});
}

const failed = report.checks.filter((entry) => !entry.ok);
notice(
  "checks",
  `${device}: ${report.checks.map((entry) => `${entry.ok ? "ok" : "FAIL"} ${entry.what}${entry.ok ? "" : ` ${JSON.stringify(entry.detail)}`}`).join("; ")}`,
);
console.log(`${report.checks.length - failed.length} ok, ${failed.length} failed, on ${device}`);
process.exitCode = failed.length > 0 ? 1 : 0;
