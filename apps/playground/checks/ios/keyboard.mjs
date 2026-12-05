// The on-screen keyboard of iOS, which no test browser has: Safari in the iOS Simulator at
// the playground's `/keyboard`, with real touches. It reads what the browser reports and
// where things stand while the keyboard is up, and keeps a picture of each state.
// usage: IOS_UDID=… node keyboard.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { openSafari, pause } from "./appium.mjs";

const server = process.env.APPIUM_SERVER ?? "http://127.0.0.1:4723";
const base = process.env.PLAYGROUND ?? "http://localhost:4173";
const out = new URL("../../test-results/ios/", import.meta.url).pathname;
mkdirSync(out, { recursive: true });

const report = {
  device: `${process.env.IOS_NAME} iOS ${process.env.IOS_VERSION}`,
  states: {},
  checks: [],
};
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
    return { top: round(box.top), bottom: round(box.bottom), left: round(box.left), height: round(box.height) };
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

// The middle of an element in the page, brought into view first. `find` is an expression.
const middle = (find) => `
  const element = ${find};
  if (!element) return null;
  element.scrollIntoView({ block: "center" });
  const box = element.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };`;

const field = (label) =>
  `[...document.querySelectorAll("label")].filter((entry) => entry.textContent.trim().startsWith(${JSON.stringify(label)})).map((entry) => document.getElementById(entry.htmlFor)).findLast((entry) => entry && entry.getClientRects().length > 0)`;
const button = (name) =>
  `[...document.querySelectorAll("button")].find((entry) => entry.textContent.trim() === ${JSON.stringify(name)})`;

const safari = await openSafari(server, process.env.IOS_UDID, `${base}/keyboard`);
await pause(3000);

// Where the page stands on the screen: a button is found both ways, by the phone and by the
// page, and the difference is the same for everything else.
async function origin() {
  const inPage = await safari.page(middle(button("Sheet")));
  const [onScreen] = await safari.frames(
    "-ios predicate string",
    'label == "Sheet" AND type == "XCUIElementTypeButton"',
  );
  if (!inPage || !onScreen)
    throw new Error(`The Sheet button was not found: ${JSON.stringify([inPage, onScreen])}`);
  return {
    x: onScreen.x + onScreen.width / 2 - inPage.x,
    y: onScreen.y + onScreen.height / 2 - inPage.y,
  };
}

async function state(name) {
  const [keyboard] = await safari.frames("class name", "XCUIElementTypeKeyboard");
  const read = { ...(await safari.page(READ)), keyboard: keyboard ?? null };
  report.states[name] = read;
  console.log(name, JSON.stringify(read));
  await safari.screenshot(`${out}${name}.png`);
  return read;
}

async function press(find, at) {
  const point = await safari.page(middle(find));
  if (!point) throw new Error(`Nothing to press: ${find}`);
  await safari.tap(at.x + point.x, at.y + point.y);
}

try {
  const at = await origin();
  console.log("origin", JSON.stringify(at));
  const before = await state("1-loaded");

  // A field in the page itself: the browser is left to it.
  await press(field("A field in the page"), at);
  await pause(2500);
  const plain = await state("2-field-in-the-page");
  check("the keyboard comes up for a finger on a field", plain.keyboard !== null, plain.keyboard);
  check("the visual viewport is lower by it", plain.visual.height < before.visual.height - 100, [
    before.visual.height,
    plain.visual.height,
  ]);
  check(
    "the field that was pressed has the focus",
    plain.focused === "INPUT A field in the page",
    plain.focused,
  );
  await safari.page("document.activeElement.blur(); window.scrollTo(0, 0);");
  await pause(1500);
  await state("3-keyboard-away");

  // The same in a sheet, which the library places.
  await press(button("Sheet"), await origin());
  await pause(1500);
  const sheet = await state("4-sheet");
  check("the sheet opens for a finger", sheet.surface !== null, sheet.surface);
  await press(`document.querySelector('[role="dialog"] input')`, await origin().catch(() => at));
  await pause(2500);
  const typing = await state("5-sheet-with-keyboard");
  check(
    "the keyboard comes up for the field in the sheet",
    typing.keyboard !== null,
    typing.keyboard,
  );
  check(
    "the sheet ends above the keyboard",
    typing.surface !== null && typing.surface.bottom <= typing.visual.height + 1,
    [typing.surface, typing.visual],
  );
  check(
    "the field in the sheet is in view",
    typing.field !== null && typing.field.top >= 0 && typing.field.bottom <= typing.visual.height,
    [typing.field, typing.visual],
  );
  await safari.source(`${out}5-sheet-with-keyboard.xml`);
} finally {
  writeFileSync(`${out}keyboard.json`, JSON.stringify(report, null, 2));
  await safari.close().catch(() => {});
}

const failed = report.checks.filter((entry) => !entry.ok);
console.log(
  `${report.checks.length - failed.length} ok, ${failed.length} failed, on ${report.device}`,
);
process.exitCode = failed.length > 0 ? 1 : 0;
