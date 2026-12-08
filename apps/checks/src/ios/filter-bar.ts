// A filter bar on a phone, at the playground's `/filter-bar`: a finger on Filter opens the
// editor as a sheet that brings no keyboard, the keyboard comes for a finger on the value
// and the sheet keeps the value above it, and a condition that was applied is a chip, which
// a finger takes away again.
import { pause } from "../in-turn.ts";
import { numberAt, textAt } from "../json.ts";
import type { Frame, Point, Safari } from "./safari.ts";
import { typed } from "./table-edits.ts";
import { bottom, closeTip, laidOut, one, out, say, section, tally } from "./steps.ts";

const BAR = '[data-test="bar"]';
export const ADD = `${BAR} [data-ui="filter-bar.add"]`;
export const VALUE = '[data-ui="filter-bar.editor-value"] input';
export const APPLY = '[data-ui="filter-bar.editor-footer"] button:last-child';
export const REMOVE = `${BAR} [data-ui="tag.remove"]`;

// What the first bar of the page shows, what its editor is in, and what has the focus.
export const READ_BAR = `
  const bar = document.querySelector(${JSON.stringify(BAR)});
  if (!bar) return {};
  const open = document.querySelector('[data-presentation]:popover-open:has([data-ui="filter-bar.editor"])');
  const editor = open ? open.querySelector('[data-ui="filter-bar.editor"]') : null;
  const active = document.activeElement;
  const root = document.documentElement;
  const chips = [...bar.querySelectorAll('[data-ui="filter-bar.chip"] [data-ui="tag.label"]')];
  return {
    chips: chips.map((chip) => chip.textContent.trim()).join(" | "),
    presentation: open ? open.dataset.presentation : "",
    title: open ? (open.querySelector("h2")?.textContent.trim() ?? "") : "",
    wide: editor ? Math.round(editor.getBoundingClientRect().width) : 0,
    screen: root.clientWidth,
    focus: !active || active === document.body ? "body" : (active.closest("[data-ui]")?.dataset.ui ?? active.tagName),
    inText: active instanceof HTMLInputElement && editor !== null && editor.contains(active) ? 1 : 0,
    typed: active instanceof HTMLInputElement ? active.value : "",
    rows: document.querySelectorAll('[data-test="orders"] tbody [data-ui="table.row"]').length,
    wider: root.scrollWidth - root.clientWidth,
    pageX: Math.round(window.scrollX),
  };`;

/** Brings what a selector finds into the middle of the page, and says where it stands then. */
export const placeIn = (selector: string): string => `
  const found = document.querySelector(${JSON.stringify(selector)});
  if (!found) return {};
  if (!found.closest('[role="dialog"]')) found.scrollIntoView({ block: "center" });
  const at = found.getBoundingClientRect();
  return { x: at.left, y: at.top, middleX: at.left + at.width / 2, middleY: at.top + at.height / 2 };`;

// How far the screen's count is from the page's, as the last thing both knew said it.
let apart: Point = { x: 0, y: 60 };

/**
 * The middle of what a selector finds, on the screen. The page counts from its own corner
 * and the phone from the screen's: the frame the phone gives the thing of that name says how
 * far the two are apart. Without one, the last that was learned holds.
 */
async function pointIn(safari: Safari, selector: string, label: string): Promise<Point> {
  // The first look brings it into view, and the second says where it stands then.
  await safari.page(placeIn(selector));
  await pause(900);
  const place = await safari.page(placeIn(selector));
  const [x, y] = [numberAt(place, "x"), numberAt(place, "y")];
  const away = (frame: Frame): number =>
    Math.abs(frame.x - apart.x - x) + Math.abs(frame.y - apart.y - y);
  const frames = await safari.frames({ label, where: "visible == 1" });
  const frame = frames.toSorted((first, other) => away(first) - away(other)).at(0);
  if (frame === undefined || Number.isNaN(x) || Number.isNaN(y)) {
    tally.note(`the phone has no "${label}" on its screen: the finger goes by what was learned`);
  } else {
    apart = { x: frame.x - x, y: frame.y - y };
  }
  return { x: numberAt(place, "middleX") + apart.x, y: numberAt(place, "middleY") + apart.y };
}

// Filter: the editor is a sheet on a phone, and a sheet starts in no text field.
async function opened(safari: Safari): Promise<unknown> {
  const before = await safari.page(READ_BAR);
  const at = await pointIn(safari, ADD, "Filter");
  await closeTip(safari);
  await safari.tap(at.x, at.y);
  await pause(2200);
  const open = await safari.page(READ_BAR);
  const keyboard = await one(safari, { type: "Keyboard" });
  await safari.screenshot(`${out}filter-bar-1-editor.png`);
  say("the filter bar, a finger on Filter", JSON.stringify({ at, before, open, keyboard }));
  tally.check(
    "the page of the filter bar is no wider than the screen",
    numberAt(before, "wider") <= 0 && numberAt(before, "pageX") === 0,
    before,
  );
  tally.check(
    "a finger on Filter opens the editor as a sheet, as wide as the sheet",
    textAt(open, "presentation") === "sheet" &&
      textAt(open, "title") === "Add filter" &&
      numberAt(open, "wide") > numberAt(open, "screen") - 80,
    open,
  );
  tally.check(
    "the sheet starts in no text field, and brings no keyboard",
    numberAt(open, "inText") === 0 && keyboard === null,
    { open, keyboard },
  );
  return before;
}

// The value: the keyboard comes for a finger on it, and the sheet rides the keyboard.
async function typing(safari: Safari): Promise<void> {
  const at = await pointIn(safari, VALUE, "Customer");
  await safari.tap(at.x, at.y);
  await pause(2800);
  const there = await safari.page(READ_BAR);
  const keyboard = await one(safari, { type: "Keyboard" });
  const field = await one(safari, { type: "TextField", where: "visible == 1" });
  await safari.screenshot(`${out}filter-bar-2-value.png`);
  say("the filter bar, a finger on the value", JSON.stringify({ at, there, keyboard, field }));
  tally.check(
    "a finger on the value gives it the focus and brings the keyboard",
    numberAt(there, "inText") === 1 && keyboard !== null,
    { there, keyboard },
  );
  tally.check(
    "the value can be seen above the keyboard",
    field !== null && keyboard !== null && bottom(field) <= keyboard.y + 1,
    { field, keyboard },
  );
}

// Apply: the condition is a chip, the table has the rows that match, and the focus is back.
async function applied(safari: Safari, before: unknown): Promise<void> {
  const text = await safari.page(typed("aff"));
  const at = await pointIn(safari, APPLY, "Apply");
  await safari.tap(at.x, at.y);
  await pause(2500);
  const after = await safari.page(READ_BAR);
  const keyboard = await one(safari, { type: "Keyboard" });
  await safari.screenshot(`${out}filter-bar-3-chip.png`);
  say("the filter bar, Apply", JSON.stringify({ text, at, after, keyboard }));
  tally.check(
    "a finger on Apply closes the sheet and leaves the condition as a chip",
    text === "aff" &&
      textAt(after, "presentation") === "" &&
      textAt(after, "chips") === "Customer contains aff",
    { text, after },
  );
  tally.check(
    "the table has the rows that match, and the keyboard is gone",
    numberAt(after, "rows") > 0 &&
      numberAt(after, "rows") < numberAt(before, "rows") &&
      keyboard === null,
    { before, after, keyboard },
  );
  tally.check(
    "the focus is on Filter when the sheet has gone, and not on the page",
    textAt(after, "focus") === "filter-bar.add",
    after,
  );
}

// The chip's own button takes the condition away, and the focus goes to Filter.
async function removed(safari: Safari, before: unknown): Promise<void> {
  const at = await pointIn(safari, REMOVE, "Remove Customer contains aff");
  await safari.tap(at.x, at.y);
  await pause(2000);
  const gone = await safari.page(READ_BAR);
  await safari.screenshot(`${out}filter-bar-4-removed.png`);
  say("the filter bar, a chip's remove button", JSON.stringify({ at, gone }));
  tally.check(
    "a finger on a chip's remove button takes the condition away, and the rows are back",
    textAt(gone, "chips") === "" && numberAt(gone, "rows") === numberAt(before, "rows"),
    { before, gone },
  );
  tally.check(
    "the focus goes to Filter as the last chip goes, and not to the page",
    textAt(gone, "focus") === "filter-bar.add",
    gone,
  );
}

export async function onTheFilterBar(safari: Safari, playground: string): Promise<void> {
  const from = tally.said.length;
  await safari.go(`${playground}/filter-bar`);
  await pause(3000);
  await laidOut(safari);
  await closeTip(safari);
  const before = await opened(safari);
  await typing(safari);
  await applied(safari, before);
  await removed(safari, before);
  section("the filter bar", from);
}
