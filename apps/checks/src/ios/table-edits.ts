// The rows of a table edited on a phone, at the playground's `/table`: a finger opens the
// editor of a row, saves it, and opens and closes the row for a new one. Safari focuses
// nothing for a press on a button, so where the focus goes as an editor closes is asked
// here, and so is what stays in view of a table narrower than its columns.
import { pause } from "../in-turn.ts";
import { numberAt, textAt } from "../json.ts";
import type { Safari } from "./safari.ts";
import { closeTip, one, out, say, tally } from "./steps.ts";
import { centered, middleOf, tableIn } from "./table.ts";

// The editor of a table, where its own actions stand, and what has the focus.
export const editOf = (test: string): string => `${tableIn(test)}
  const row = table.querySelector("tbody tr[data-editing]");
  const own = row ? row.querySelector('[data-ui="table.actions"]') : null;
  const active = document.activeElement;
  const inRow = row !== null && row.contains(active);
  const end = view.left + scroller.clientLeft + scroller.clientWidth;
  const plain = [...table.querySelectorAll("tbody tr:not([data-editing])")].filter((one) => one.querySelector("th"));
  const at = inRow ? active.getBoundingClientRect() : null;
  return {
    rows: table.querySelectorAll('tbody [data-ui="table.row"]').length,
    editing: row ? 1 : 0,
    above: row && row === table.querySelector("tbody tr") ? 1 : 0,
    focus: !active || active === document.body ? "body" : active.dataset.action ?? active.dataset.ui ?? active.tagName,
    fromEnd: own ? Math.round(end - own.getBoundingClientRect().right) : -1,
    tall: own ? Math.round(own.getBoundingClientRect().height) : -1,
    sticks: own ? getComputedStyle(own).position : "",
    clear: at && own ? (at.left >= view.left - 1 && at.right <= own.getBoundingClientRect().left + 1 ? 1 : 0) : -1,
    save: row && row.querySelector('[data-action="save"]').disabled === false ? 1 : 0,
    name: row ? row.querySelector('[data-column="name"] input').value : "",
    first: plain.length > 0 ? plain[0].querySelector("th").textContent.trim() : "",
    last: plain.length > 0 ? plain[0].querySelector("td:nth-last-child(2)").textContent.trim() : "",
    left: Math.round(scroller.scrollLeft),
    most: Math.round(scroller.scrollWidth - scroller.clientWidth),
    pageX: Math.round(window.scrollX),
  };`;

/** Scrolls a table to the end of its columns, where its actions are on a phone. */
export const toTheEnd = (test: string): string => `${tableIn(test)}
  scroller.scrollLeft = scroller.scrollWidth;
  return Math.round(scroller.scrollLeft);`;

/**
 * Writes into the control that has the focus as typing does, with the event a key makes.
 * The check has no keys of the phone's keyboard to press.
 */
export const typed = (text: string): string => `
  const input = document.activeElement;
  if (!(input instanceof HTMLInputElement)) return "";
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
  set.call(input, input.value + ${JSON.stringify(text)});
  input.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: ${JSON.stringify(text)} }));
  return input.value;`;

const EDIT = 'tbody [data-action="edit"]';
const SAVE = 'tbody tr[data-editing] [data-action="save"]';
const CANCEL = 'tbody tr[data-editing] [data-action="cancel"]';
const ADD = 'thead [data-action="add"]';
const TEST = "editable";

async function opened(safari: Safari): Promise<unknown> {
  const before = await safari.page(editOf(TEST));
  // On a phone the actions scroll away with the columns. A finger on the columns is the
  // first check of the table: here a script brings them.
  await safari.page(toTheEnd(TEST));
  await pause(800);
  const at = await middleOf(safari, TEST, textAt(before, "last") ?? "", EDIT);
  await safari.tap(at.x, at.y);
  await pause(1800);
  const open = await safari.page(editOf(TEST));
  const keyboard = await one(safari, { type: "Keyboard" });
  await safari.screenshot(`${out}table-7-editing.png`);
  say("the table, a row's Edit pressed", JSON.stringify({ at, before, open, keyboard }));
  tally.check(
    "a finger on Edit puts the controls in the row's place",
    numberAt(before, "editing") === 0 &&
      numberAt(open, "editing") === 1 &&
      numberAt(open, "above") === 1 &&
      textAt(open, "name") === textAt(before, "first"),
    { before, open },
  );
  tally.check(
    "the first control has the focus, in view and clear of the actions",
    textAt(open, "focus") === "text-input.input" && numberAt(open, "clear") === 1,
    open,
  );
  tally.check(
    "the editor's own actions stay at the end of what is seen, as tall as a hit target",
    textAt(open, "sticks") === "sticky" &&
      Math.abs(numberAt(open, "fromEnd")) <= 1 &&
      numberAt(open, "tall") >= 44,
    open,
  );
  tally.check("the page is no wider for the editor", numberAt(open, "pageX") === 0, open);
  return before;
}

async function saved(safari: Safari, before: unknown): Promise<void> {
  const wrote = await safari.page(typed(" 2"));
  await pause(1000);
  const dirty = await safari.page(editOf(TEST));
  const at = await middleOf(safari, TEST, textAt(dirty, "first") ?? "", SAVE);
  await safari.tap(at.x, at.y);
  await pause(3000);
  const after = await safari.page(editOf(TEST));
  await safari.screenshot(`${out}table-8-saved.png`);
  say("the table, an edited row saved", JSON.stringify({ wrote, at, dirty, after }));
  tally.check(
    "Save waits for a change, and can be pressed once there is one",
    numberAt(dirty, "save") === 1 && textAt(dirty, "name") === wrote,
    { wrote, dirty },
  );
  tally.check(
    "a finger on Save saves the row and closes the editor",
    numberAt(after, "editing") === 0 &&
      numberAt(after, "rows") === numberAt(before, "rows") &&
      textAt(after, "first") === wrote,
    { wrote, after },
  );
  tally.check(
    "the focus is on the action that opened it then, and not on the page",
    textAt(after, "focus") === "edit",
    after,
  );
}

async function added(safari: Safari): Promise<void> {
  const before = await safari.page(editOf(TEST));
  await safari.page(toTheEnd(TEST));
  await pause(800);
  const add = await middleOf(safari, TEST, textAt(before, "last") ?? "", ADD);
  await safari.tap(add.x, add.y);
  await pause(1800);
  const open = await safari.page(editOf(TEST));
  await safari.screenshot(`${out}table-9-adding.png`);
  const cancel = await middleOf(safari, TEST, textAt(open, "first") ?? "", CANCEL);
  await safari.tap(cancel.x, cancel.y);
  await pause(1500);
  const after = await safari.page(editOf(TEST));
  say("the table, a row added and let go", JSON.stringify({ add, cancel, before, open, after }));
  tally.check(
    "a finger on Add opens a row for a new one above the first, with the focus in it",
    numberAt(open, "editing") === 1 &&
      numberAt(open, "above") === 1 &&
      numberAt(open, "rows") === numberAt(before, "rows") + 1 &&
      textAt(open, "name") === "" &&
      textAt(open, "focus") === "text-input.input",
    { before, open },
  );
  tally.check(
    "Cancel closes it and adds nothing, and Add has the focus back",
    numberAt(after, "editing") === 0 &&
      numberAt(after, "rows") === numberAt(before, "rows") &&
      textAt(after, "focus") === "add",
    after,
  );
}

export async function editing(safari: Safari): Promise<void> {
  await safari.page(centered(TEST));
  await pause(1200);
  await closeTip(safari);
  const before = await opened(safari);
  await saved(safari, before);
  await closeTip(safari);
  await added(safari);
}
