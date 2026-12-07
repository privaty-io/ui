import "../testing/tailwind.fixture.css";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { measured, part, parts, show } from "../testing/page.fixture.js";
import { people, plain, wide, type ColumnSpec } from "./table.fixture.js";

const box = (element: Element): DOMRect => element.getBoundingClientRect();
const area = (): HTMLElement => part("table.scroll");
const of = (field: string): HTMLElement[] => [
  ...part("table.table").querySelectorAll<HTMLElement>(`[data-column="${field}"]`),
];
const clip = (cell: Element | undefined): HTMLElement | null =>
  cell?.querySelector<HTMLElement>('[data-ui="truncate"]') ?? null;

const noted: ColumnSpec[] = [
  { field: "name", label: "Name" },
  { field: "note", label: "A note of some length", width: "6rem" },
];

afterEach(() => {
  cleanup();
});

describe("a column with a width", () => {
  it("is exactly that wide in its header and its cells, and clips what is longer", async () => {
    await show({ columns: noted, box: "w-80" });
    await measured();
    expect(of("note").map((cell) => box(cell).width)).toEqual([96, 96, 96, 96]);
    const [header, ada] = of("note").map((cell) => clip(cell));
    expect([header?.textContent.trim(), ada?.textContent.trim()]).toEqual([
      "A note of some length",
      people.at(0)?.note,
    ]);
    expect(ada?.scrollWidth).toBeGreaterThan(ada?.clientWidth ?? 0);
    // What is clipped is a tab stop, which shows the whole of it.
    await expect.poll(() => [header?.tabIndex, ada?.tabIndex]).toEqual([0, 0]);
    expect(clip(of("name").at(1))).toBeNull();
    // Bo has no note: what fits is no stop.
    expect(clip(of("note").at(2))?.hasAttribute("tabindex")).toBe(false);
  });

  it("makes no tab stop of what it clips when it is told not to", async () => {
    await show({ columns: [noted[0], { ...noted[1], clippedFocusable: false }] as ColumnSpec[] });
    await measured();
    const ada = clip(of("note").at(1));
    await expect.poll(() => "clipped" in (ada?.dataset ?? {})).toBe(true);
    expect(ada?.hasAttribute("tabindex")).toBe(false);
  });

  it("clips at its edge what a cell of its own draws", async () => {
    await show({
      columns: [{ field: "note", label: "Note", width: "4rem", loud: true }, ...plain],
    });
    const cell = of("note").at(1);
    if (!cell) throw new Error("the page has rows");
    expect(getComputedStyle(cell).overflowX).toBe("hidden");
    expect(box(cell).width).toBe(64);
    expect(cell.scrollWidth).toBeGreaterThan(cell.clientWidth);
  });
});

describe("the width of a table", () => {
  it("is that of its box at the least", async () => {
    await show({ box: "w-[30rem]" });
    await measured();
    expect(box(part("table.table")).width).toBe(area().clientWidth);
    expect(area().clientWidth).toBe(478);
  });

  it("is what its text needs beyond that: nothing wraps, and the table scrolls sideways", async () => {
    await show({ columns: [...plain, { field: "note", label: "Note" }], box: "w-64" });
    await measured();
    expect(area().scrollWidth).toBeGreaterThan(area().clientWidth);
    const rows = parts("table.row").map((row) => box(row).height);
    expect(new Set(rows).size).toBe(1);
    expect(parts("table.cell").map((cell) => getComputedStyle(cell).whiteSpace)).not.toContain(
      "normal",
    );
  });

  it("is shared out where every column has a width and they do not fill the box", async () => {
    await show({ columns: wide.slice(2, 4), box: "w-[44rem]" });
    await measured();
    expect(box(part("table.table")).width).toBe(area().clientWidth);
    const widths = ["city", "note"].map((field) => box(of(field).at(0) ?? area()).width);
    expect(widths.at(0)).toBeGreaterThan(192);
    expect(widths.at(1)).toBeGreaterThan(320);
  });

  it("is seen in part, and what spans it is as wide as that part and stays in it", async () => {
    await show({ rows: [], columns: wide, box: "w-[44rem]" });
    await measured();
    const said = part("table.empty").firstElementChild;
    if (!said) throw new Error("an empty table says so");
    expect(box(part("table.table")).width).toBeGreaterThan(area().clientWidth);
    expect(box(said).width).toBe(area().clientWidth);
    // Measured: a container unit counts a scrollbar in where one takes room.
    expect(area().style.getPropertyValue("--ui-table-view-width")).toBe(
      `${String(area().clientWidth)}px`,
    );
    area().scrollLeft = 120;
    expect([
      area().scrollLeft,
      Math.round(box(said).left - box(area()).left - area().clientLeft),
    ]).toEqual([120, 0]);
  });
});
