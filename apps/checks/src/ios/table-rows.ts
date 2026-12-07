// The rows of a table on a phone, at the playground's `/table`: a finger opens the detail of
// a row and deletes one. Safari focuses nothing for a press on a button, so where the focus
// goes after the question is asked here, and in no test browser.
import { pause } from "../in-turn.ts";
import { numberAt, textAt } from "../json.ts";
import type { Safari } from "./safari.ts";
import { closeTip, out, say, tally } from "./steps.ts";
import { centered, middleOf, tableIn } from "./table.ts";

// The toggle of the first row, the details that are open, and where both stand.
export const detailOf = (test: string): string => `${tableIn(test)}
  const toggle = table.querySelector('tbody [data-ui="table.toggle"]');
  const at = toggle.getBoundingClientRect();
  const detail = table.querySelector('[data-ui="table.detail"] > div');
  const from = (element) => Math.round(element.getBoundingClientRect().left - view.left - scroller.clientLeft);
  return {
    open: toggle.getAttribute("aria-expanded") === "true" ? 1 : 0,
    wide: Math.round(at.width),
    tall: Math.round(at.height),
    toggle: from(toggle),
    details: table.querySelectorAll('[data-ui="table.detail-row"]').length,
    detail: detail ? from(detail) : -1,
    detailWide: detail ? Math.round(detail.getBoundingClientRect().width) : -1,
    view: scroller.clientWidth,
    left: Math.round(scroller.scrollLeft),
    pageY: Math.round(window.scrollY),
  };`;

// The rows of a table that can be deleted, the question where it is asked, and the focus.
export const deleteOf = (test: string): string => `${tableIn(test)}
  const action = table.querySelector('tbody [data-action="delete"]');
  const dialog = document.querySelector('[data-ui="confirm-dialog"]');
  const active = document.activeElement;
  return {
    rows: table.querySelectorAll('tbody [data-ui="table.row"]').length,
    tall: Math.round(action.closest("td").getBoundingClientRect().height),
    asked: dialog ? 1 : 0,
    question: dialog ? dialog.textContent.replace(/\\s+/g, " ").trim().slice(0, 60) : "",
    focus: !active || active === document.body ? "body" : active.dataset.action ?? active.dataset.ui ?? active.tagName,
    first: table.querySelector("tbody th").textContent.trim(),
  };`;

const TOGGLE = 'tbody [data-ui="table.toggle"]';
const DELETE = 'tbody [data-action="delete"]';

export async function opening(safari: Safari): Promise<void> {
  await safari.page(centered("detail"));
  await pause(1200);
  await closeTip(safari);
  const before = await safari.page(detailOf("detail"));
  const at = await middleOf(safari, "detail", "Nordlys Papir", TOGGLE);
  await safari.tap(at.x, at.y);
  await pause(1200);
  const open = await safari.page(detailOf("detail"));
  const row = await middleOf(safari, "detail", "Nordlys Papir");
  await safari.slide({ x: row.x + 90, y: at.y }, { x: row.x - 70, y: at.y });
  await pause(1500);
  const after = await safari.page(detailOf("detail"));
  await safari.screenshot(`${out}table-4-detail.png`);
  say(
    "the table, a detail opened and dragged sideways",
    JSON.stringify({ at, before, open, after }),
  );
  tally.check(
    "the toggle of a row is a hit target under a finger",
    numberAt(before, "wide") >= 44 && numberAt(before, "tall") >= 44,
    before,
  );
  tally.check(
    "a finger on it opens the detail of its row",
    numberAt(before, "open") === 0 &&
      numberAt(open, "open") === 1 &&
      numberAt(open, "details") === numberAt(before, "details") + 1,
    { before, open },
  );
  tally.check(
    "the detail is as wide as what is seen of the table",
    numberAt(open, "detail") === 0 && numberAt(open, "detailWide") === numberAt(open, "view"),
    open,
  );
  tally.check(
    "the columns scroll under the toggles and the detail, which stay",
    numberAt(after, "left") > numberAt(open, "left") + 40 &&
      numberAt(after, "toggle") === 0 &&
      numberAt(after, "detail") === 0,
    { open, after },
  );
}

async function asking(safari: Safari): Promise<void> {
  const before = await safari.page(deleteOf("deletable"));
  const at = await middleOf(safari, "deletable", textAt(before, "first") ?? "", DELETE);
  await safari.tap(at.x, at.y);
  await pause(1500);
  const asked = await safari.page(deleteOf("deletable"));
  await safari.screenshot(`${out}table-5-question.png`);
  const cancelled = await safari.press({ type: "Button", label: "Cancel" });
  await pause(1500);
  const after = await safari.page(deleteOf("deletable"));
  say(
    "the table, a delete asked about and cancelled",
    JSON.stringify({ at, before, asked, after }),
  );
  tally.check(
    "a row with actions is as tall as a hit target under a finger",
    numberAt(before, "tall") >= 44,
    before,
  );
  tally.check(
    "a finger on Delete asks first",
    numberAt(asked, "asked") === 1 && (textAt(asked, "question") ?? "").startsWith("Delete"),
    asked,
  );
  tally.check(
    "Cancel deletes nothing, and the action has the focus back",
    cancelled &&
      numberAt(after, "asked") === 0 &&
      numberAt(after, "rows") === numberAt(before, "rows") &&
      textAt(after, "focus") === "delete",
    { cancelled, after },
  );
}

async function confirming(safari: Safari): Promise<void> {
  const before = await safari.page(deleteOf("deletable"));
  const at = await middleOf(safari, "deletable", textAt(before, "first") ?? "", DELETE);
  await safari.tap(at.x, at.y);
  await pause(1500);
  // While the question is asked the page behind it is inert: the one Delete the phone has
  // is the question's own.
  const confirmed = await safari.press({ type: "Button", label: "Delete" });
  await pause(2500);
  const after = await safari.page(deleteOf("deletable"));
  await safari.screenshot(`${out}table-6-deleted.png`);
  say("the table, a delete confirmed", JSON.stringify({ at, before, after }));
  tally.check(
    "a confirmed delete takes the row away once the page has let go of it",
    confirmed &&
      numberAt(after, "asked") === 0 &&
      numberAt(after, "rows") === numberAt(before, "rows") - 1 &&
      textAt(after, "first") !== textAt(before, "first"),
    { confirmed, before, after },
  );
  tally.check(
    "the focus is on the table then, and not on the page",
    textAt(after, "focus") === "table.scroll",
    after,
  );
}

export async function deleting(safari: Safari): Promise<void> {
  await safari.page(centered("deletable"));
  await pause(1200);
  await closeTip(safari);
  await asking(safari);
  await confirming(safari);
}
