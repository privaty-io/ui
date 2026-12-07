// The table on a phone, at the playground's `/table`: a finger scrolls its rows and its columns
// inside it, and what is to stay stays. No test browser has a finger that a scroller follows.
import { pause } from "../in-turn.ts";
import { isRecord, numberAt } from "../json.ts";
import type { Frame, Point, Safari } from "./safari.ts";
import { closeTip, laidOut, out, say, section, tally } from "./steps.ts";
import { editing } from "./table-edits.ts";
import { deleting, opening } from "./table-rows.ts";
import { standing } from "./table-stand.ts";

export const tableIn = (test: string): string => `
  const box = document.querySelector('[data-test="${test}"]');
  const scroller = box.querySelector('[data-ui="table.scroll"]');
  const table = box.querySelector("table");
  const view = scroller.getBoundingClientRect();`;

/** Brings a table to the middle of what is seen of the page. */
export const centered = (test: string): string => `${tableIn(test)}
  box.scrollIntoView({ block: "center", behavior: "instant" });
  return true;`;

// Where a table stands and how far it is scrolled, with the first two of its columns.
export const read = (test: string): string => `${tableIn(test)}
  const columns = [...table.querySelectorAll("tbody tr:first-child > *")].slice(0, 2);
  const fromStart = (cell) => Math.round(cell.getBoundingClientRect().left - view.left - scroller.clientLeft);
  return {
    left: Math.round(scroller.scrollLeft),
    top: Math.round(scroller.scrollTop),
    head: Math.round(table.tHead.getBoundingClientRect().top - view.top - scroller.clientTop),
    foot: Math.round(view.top + scroller.clientTop + scroller.clientHeight - table.tFoot.getBoundingClientRect().bottom),
    first: fromStart(columns[0]),
    second: fromStart(columns[1]),
    sticks: columns.map((cell) => getComputedStyle(cell).position).join(" "),
    pageX: Math.round(window.scrollX),
    pageY: Math.round(window.scrollY),
    wide: scroller.clientWidth,
  };`;

// The text of a cell, as the page places it: what the phone gives a frame of its own.
export const textAt = (test: string, text: string, aim?: string): string => `${tableIn(test)}
  const cell = [...table.querySelectorAll("tbody th, tbody td")].find((one) => one.textContent.trim() === ${JSON.stringify(text)});
  const range = document.createRange();
  range.selectNodeContents(cell);
  const at = range.getBoundingClientRect();
  const aim = ${aim === undefined ? "view" : `table.querySelector(${JSON.stringify(aim)}).getBoundingClientRect()`};
  return { x: at.left, y: at.top, middleX: aim.left + aim.width / 2, middleY: aim.top + aim.height / 2 };`;

// The sort control of the City column, and what the first row holds.
export const sortOf = (test: string): string => `${tableIn(test)}
  const header = table.querySelector('thead th[data-column="city"]');
  return {
    up: header.getAttribute("aria-sort") === "ascending" ? 1 : 0,
    tall: Math.round(header.querySelector("button").getBoundingClientRect().height),
    name: table.querySelector("tbody th").textContent.trim(),
  };`;

/**
 * The middle of a table on the screen. The page counts from its own corner and the phone from
 * the screen's: a text both of them know says how far the two are apart.
 */
export async function middleOf(
  safari: Safari,
  test: string,
  text: string,
  aim?: string,
): Promise<Point> {
  const page = await safari.page(textAt(test, text, aim));
  const [x, y] = [numberAt(page, "x"), numberAt(page, "y")];
  // Another table of the page may hold the same text: the one meant is the nearest to where
  // the page has it.
  const away = (frame: Frame): number => Math.abs(frame.x - x) + Math.abs(frame.y - y);
  const frames = await safari.frames({ label: text });
  const frame = frames.toSorted((one, other) => away(one) - away(other)).at(0);
  const middle = { x: numberAt(page, "middleX"), y: numberAt(page, "middleY") };
  if (frame === undefined) {
    tally.note(`the phone has no "${text}" on its screen: the finger goes by the page's own count`);
    return { x: middle.x, y: middle.y + 60 };
  }
  return { x: middle.x + frame.x - x, y: middle.y + frame.y - y };
}

async function columns(safari: Safari): Promise<void> {
  await safari.page(centered("pinned"));
  await pause(1200);
  await closeTip(safari);
  const at = await middleOf(safari, "pinned", "Sea salt");
  const before = await safari.page(read("pinned"));
  await safari.slide({ x: at.x - 20, y: at.y }, { x: at.x + 140, y: at.y });
  await pause(1500);
  const after = await safari.page(read("pinned"));
  await safari.screenshot(`${out}table-1-columns.png`);
  say("the table, dragged sideways", JSON.stringify({ at, before, after }));
  const [was, is] = [before, after].map((state) => numberAt(state, "left"));
  tally.check("the table starts at the column it was told", (was ?? 0) > 0, before);
  tally.check(
    "a finger dragged sideways on a table scrolls its columns",
    (is ?? 0) < (was ?? 0) - 40,
    {
      before,
      after,
    },
  );
  tally.check(
    "the first pinned column stays at its edge, and the second gives way on a phone",
    numberAt(after, "first") === 0 && numberAt(after, "second") !== numberAt(before, "second"),
    { before, after },
  );
  tally.check(
    "the page stays where it is for that drag",
    numberAt(after, "pageX") === 0 &&
      Math.abs(numberAt(after, "pageY") - numberAt(before, "pageY")) < 8,
    { before, after },
  );
}

async function rows(safari: Safari): Promise<void> {
  await safari.page(centered("tall"));
  await pause(1200);
  await closeTip(safari);
  const at = await middleOf(safari, "tall", "Hav & Havn Fiskeri");
  const before = await safari.page(read("tall"));
  await safari.slide({ x: at.x, y: at.y + 70 }, { x: at.x, y: at.y - 70 });
  await pause(1500);
  const after = await safari.page(read("tall"));
  await safari.screenshot(`${out}table-2-rows.png`);
  say("the table, dragged up", JSON.stringify({ at, before, after }));
  tally.check(
    "a finger dragged up on a table scrolls its rows",
    numberAt(after, "top") > numberAt(before, "top") + 40,
    { before, after },
  );
  tally.check(
    "the header and the summary stay at their edges",
    numberAt(after, "head") === 0 && numberAt(after, "foot") === 0,
    after,
  );
  tally.check(
    "the page stays where it is while the table has rows to scroll",
    Math.abs(numberAt(after, "pageY") - numberAt(before, "pageY")) < 8,
    { before, after },
  );
}

async function sorting(safari: Safari): Promise<void> {
  await safari.page(centered("sorted"));
  await pause(1200);
  await closeTip(safari);
  const before = await safari.page(sortOf("sorted"));
  const name = isRecord(before) && typeof before.name === "string" ? before.name : "";
  const at = await middleOf(safari, "sorted", name, 'thead th[data-column="city"] button');
  await safari.tap(at.x, at.y);
  await pause(1500);
  const after = await safari.page(sortOf("sorted"));
  await safari.screenshot(`${out}table-3-sorted.png`);
  say("the table, its City header pressed", JSON.stringify({ at, before, after }));
  tally.check(
    "the header of a sortable column is as tall as a hit target under a finger",
    numberAt(before, "tall") >= 44,
    before,
  );
  tally.check(
    "a finger on it sorts the rows by that column",
    numberAt(before, "up") === 0 && numberAt(after, "up") === 1,
    { before, after },
  );
}

export async function onTheTable(safari: Safari, playground: string): Promise<void> {
  const from = tally.said.length;
  await safari.go(`${playground}/table`);
  await pause(3000);
  await laidOut(safari);
  await columns(safari);
  await rows(safari);
  await sorting(safari);
  await standing(safari);
  await opening(safari);
  await deleting(safari);
  await editing(safari);
  section("the table", from);
}
