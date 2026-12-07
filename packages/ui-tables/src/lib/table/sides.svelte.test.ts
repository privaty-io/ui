import "../testing/tailwind.fixture.css";
import { afterEach, describe, expect, it } from "vitest";
import { page as screen } from "vitest/browser";
import { cleanup } from "vitest-browser-svelte";
import { measured, part, parts, px, show, silence } from "../testing/page.fixture.js";
import { wide, type ColumnSpec, type Deleted } from "./table.fixture.js";

// The two columns a table adds itself: the toggles at the start and the actions at the end,
// outside the columns that are pinned.

const remove: Deleted = silence;
const area = (): HTMLElement => part("table.scroll");
const box = (element: Element): DOMRect => element.getBoundingClientRect();

const unpinned: ColumnSpec[] = [
  { field: "name", label: "Name", width: "6rem" },
  { field: "city", label: "City", width: "12rem" },
  { field: "note", label: "Note", width: "20rem" },
  { field: "extra", label: "Extra", width: "20rem", accessor: () => "more" },
];
const counted: ColumnSpec[] = wide.map((column) => ({
  ...column,
  counted: column.field === "age",
}));

function first(selector: string): HTMLElement {
  const found = part("table.row").querySelector<HTMLElement>(selector);
  if (!found) throw new Error(`no ${selector} in the first row`);
  return found;
}

/** Where something of the first row stands in what the scroller shows: from its start, to its end. */
function place(selector: string): [fromStart: number, toEnd: number] {
  const start = box(area()).left + area().clientLeft;
  const at = box(first(selector));
  return [Math.round(at.left - start), Math.round(start + area().clientWidth - at.right)];
}

const toggle = '[data-ui="table.toggle-cell"]';
const actions = '[data-ui="table.actions"]';
const cell = (field: string): string => `[data-column="${field}"]`;
const sticks = (selector: string): string => getComputedStyle(first(selector)).position;
const stands = (element: Element | null | undefined): string =>
  element ? getComputedStyle(element).position : "missing";
const widthOf = (selector: string): number => Math.round(box(first(selector)).width);
const line = (selector: string, side: "Start" | "End"): number =>
  px(getComputedStyle(first(selector))[`borderInline${side}Width`]);
const spans = (row: Element | null | undefined): number =>
  [...(row?.children ?? [])].reduce(
    (sum, child) => sum + (child as HTMLTableCellElement).colSpan,
    0,
  );

async function scrolled(left: number): Promise<void> {
  // The table hears of a scroll with the frame that draws it.
  const heard = new Promise<void>((resolve) => {
    const once = (): void => {
      resolve();
    };
    area().addEventListener("scroll", once, { once: true });
  });
  area().scrollLeft = left;
  await heard;
  expect(area().scrollLeft).toBe(left);
}

const frame = (): Promise<void> =>
  new Promise((resolve) => {
    requestAnimationFrame(() => {
      resolve();
    });
  });

afterEach(async () => {
  cleanup();
  await screen.viewport(1000, 700);
});

describe("the columns a table adds, beside pinned ones", () => {
  it("stay at the edges while the rest scrolls, with the pinned columns clear of them", async () => {
    await show({ detailed: true, ondelete: remove, columns: wide, box: "w-[44rem]" });
    await measured();
    await scrolled(120);
    const room = widthOf(toggle);
    expect([place(toggle)[0], place(cell("name"))[0], place(cell("id"))[0]]).toEqual([
      0,
      room,
      room + 96,
    ]);
    expect([place(actions)[1], place(cell("age"))[1]]).toEqual([0, widthOf(actions)]);
    expect([sticks(toggle), sticks(actions)]).toEqual(["sticky", "sticky"]);
  });

  it("leave the boundary line to the pinned column beside them, and draw it where there is none", async () => {
    await show({ detailed: true, ondelete: remove, columns: wide, box: "w-[44rem]" });
    expect([
      line(toggle, "End"),
      line(cell("id"), "End"),
      line(actions, "Start"),
      line(cell("age"), "Start"),
    ]).toEqual([0, 1, 0, 1]);
    cleanup();
    await show({ detailed: true, ondelete: remove, columns: unpinned, box: "w-[44rem]" });
    expect([line(toggle, "End"), line(actions, "Start")]).toEqual([1, 1]);
  });

  it("tell the scroller how much of each edge they cover", async () => {
    await show({ detailed: true, ondelete: remove, columns: wide, box: "w-[44rem]" });
    await measured();
    const style = getComputedStyle(area());
    // The actions are as wide as their content, which is no whole number of pixels.
    expect([
      px(style.scrollPaddingInlineStart),
      Math.round(px(style.scrollPaddingInlineEnd)),
    ]).toEqual([widthOf(toggle) + 96 + 64, widthOf(actions) + 80]);
  });
});

describe("the rows over and under the body", () => {
  it("have a cell for each added column, so every row is as wide", async () => {
    await show({ detailed: true, ondelete: remove, columns: counted, box: "w-[44rem]" });
    expect([
      spans(part("table.group-row")),
      spans(part("table.header-row")),
      spans(part("table.row")),
      spans(part("table.foot").querySelector("tr")),
    ]).toEqual([8, 8, 8, 8]);
    expect(parts("table.summary").map((summary) => summary.dataset.side ?? "")).toEqual([
      "toggle",
      ...wide.map(() => ""),
      "actions",
    ]);
  });

  it("scroll a column the table is told to start at clear of the toggles", async () => {
    await show({ detailed: true, columns: unpinned, box: "w-80", initialColumn: "note" });
    await measured();
    await expect.poll(() => place(cell("note"))[0]).toBe(widthOf(toggle));
  });
});

describe("in a container narrower than the compact width", () => {
  it("keeps the toggles pinned and lets the actions scroll with the rest", async () => {
    await screen.viewport(420, 700);
    await show({ detailed: true, ondelete: remove, columns: wide, box: "w-80" });
    await measured();
    expect([
      sticks(toggle),
      sticks(cell("name")),
      sticks(cell("id")),
      sticks(actions),
      sticks(cell("age")),
    ]).toEqual(["sticky", "sticky", "static", "static", "static"]);
    await scrolled(100);
    expect([place(toggle)[0], place(cell("name"))[0], line(actions, "Start")]).toEqual([
      0,
      widthOf(toggle),
      0,
    ]);
    const style = getComputedStyle(area());
    expect([px(style.scrollPaddingInlineStart), px(style.scrollPaddingInlineEnd)]).toEqual([
      widthOf(toggle) + 96,
      0,
    ]);
  });

  it("does the same to the cells over and under them", async () => {
    await screen.viewport(420, 700);
    await show({ detailed: true, ondelete: remove, columns: counted, box: "w-80" });
    expect([
      stands(part("table.group-row").firstElementChild),
      stands(part("table.toggle-header")),
      stands(parts("table.summary").at(0)),
    ]).toEqual(["sticky", "sticky", "sticky"]);
    expect([
      stands(part("table.group-row").lastElementChild),
      stands(part("table.actions-header")),
      stands(parts("table.summary").at(-1)),
    ]).toEqual(["static", "static", "static"]);
  });
});

describe("the width of the two columns", () => {
  it("is the toggle's own for the toggles, and what the actions need or `actionsWidth` for the actions", async () => {
    const page = await show({ detailed: true, ondelete: remove });
    const probe = document.createElement("div");
    probe.style.width = "var(--ui-control-height)";
    part("table").append(probe);
    expect(widthOf(toggle)).toBe(Math.round(box(probe).width));
    // The toggle fills its cell, inside the line the cell draws where no column is pinned.
    expect(box(first('[data-ui="table.toggle"]')).width).toBe(
      box(first(toggle)).width - line(toggle, "End"),
    );
    const fitted = widthOf(actions);
    await page.rerender({ actionsWidth: "10rem" });
    expect([
      fitted < 160,
      widthOf(actions),
      Math.round(box(part("table.actions-header")).width),
    ]).toEqual([true, 160, 160]);
  });
});

describe("a focus on what stays in view sideways", () => {
  it.for([
    ["the toggle of a row", '[data-ui="table.toggle"]'],
    ["a control in a detail", '[data-test="about-note"]'],
    ["an action", '[data-action="delete"]'],
  ] as const)("leaves the table where it stands: %s", async ([, selector]) => {
    await show({
      detailed: true,
      ondelete: remove,
      columns: wide,
      expanded: [1],
      box: "w-[44rem]",
    });
    await measured();
    await scrolled(120);
    part("table.body").querySelector<HTMLElement>(selector)?.focus();
    // A browser that scrolls for the focus is heard of a frame later, and taken back.
    await frame();
    await frame();
    expect([document.activeElement?.matches(selector), area().scrollLeft]).toEqual([true, 120]);
  });
});
