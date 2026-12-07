import "../testing/tailwind.fixture.css";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { measured, part, parts, px, show } from "../testing/page.fixture.js";
import { crowd, plain, type ColumnSpec } from "./table.fixture.js";

const box = (element: Element): DOMRect => element.getBoundingClientRect();
const area = (): HTMLElement => part("table.scroll");
const heights = (): number[] => parts("table.row").map((row) => box(row).height);

/** How far the bottom of an element is from the end of what the scroller shows. */
function fromBottom(element: Element): number {
  const scroller = area();
  const end = box(scroller).top + scroller.clientTop + scroller.clientHeight;
  return Math.round(end - box(element).bottom);
}

const fromTop = (element: Element): number => Math.round(box(element).top - box(area()).top);

const counted: ColumnSpec[] = [...plain.slice(0, 2), { field: "age", label: "Age", counted: true }];

afterEach(() => {
  cleanup();
});

describe("the height of a table", () => {
  it("is that of a box that has one, and its rows scroll under a header that stays", async () => {
    await show({ rows: crowd(30), box: "h-64" });
    await measured();
    expect(box(part("table")).height).toBe(256);
    expect(area().scrollHeight).toBeGreaterThan(area().clientHeight);
    area().scrollTop = 150;
    expect([area().scrollTop, fromTop(part("table.head"))]).toEqual([150, 0]);
  });

  it("is what a flex column has left, with no minimum height from whoever wrote it", async () => {
    await show({ rows: crowd(30), box: "flex h-64 flex-col", above: true });
    await measured();
    expect(box(part("table")).height).toBe(216);
    expect(Math.round(box(part("table")).bottom)).toBe(
      Math.round(box(part("table").parentElement ?? part("table")).bottom),
    );
  });

  it("is that of its rows in a box without one", async () => {
    await show();
    await measured();
    expect(area().scrollHeight).toBe(area().clientHeight);
    const borders = 2 * px(getComputedStyle(part("table")).borderTopWidth);
    expect(box(part("table")).height).toBeCloseTo(box(part("table.table")).height + borders, 1);
    expect(part("table.table").querySelector("tfoot")).toBeNull();
  });
});

describe("the rows of a table", () => {
  it("are as tall as the density of the table has them", async () => {
    const page = await show();
    await measured();
    const [usual] = heights();
    await page.rerender({ density: "compact" });
    await expect.poll(() => heights().at(0)).toBeLessThan(usual ?? 0);
    expect(new Set(heights()).size).toBe(1);
  });
});

describe("the summary of a table", () => {
  it("rests at the bottom edge of a table its rows do not fill, and no row is taller for it", async () => {
    const page = await show({ columns: counted, box: "h-96" });
    await measured();
    const foot = part("table.foot");
    expect(foot.textContent.trim()).toBe("3/3");
    expect(fromBottom(foot)).toBe(0);
    expect(area().scrollHeight).toBe(area().clientHeight);
    const filled = heights();
    await page.rerender({ box: "" });
    await expect.poll(() => box(part("table")).height).toBeLessThan(300);
    expect(filled).toEqual(heights());
    expect(new Set(filled).size).toBe(1);
  });

  it("stays at the bottom edge while the rows scroll", async () => {
    await show({ rows: crowd(30), columns: counted, box: "h-64" });
    await measured();
    const foot = part("table.foot");
    expect(fromBottom(foot)).toBe(0);
    area().scrollTop = 150;
    expect([fromBottom(foot), fromTop(part("table.head"))]).toEqual([0, 0]);
  });
});

describe("what takes the focus in a table", () => {
  it("is scrolled clear of the header and of the summary", async () => {
    await show({ rows: crowd(30), columns: counted, box: "h-64" });
    await measured();
    const head = part("table.head");
    const foot = part("table.foot");
    const style = getComputedStyle(area());
    expect([px(style.scrollPaddingTop), px(style.scrollPaddingBottom)]).toEqual([
      box(head).height,
      box(foot).height,
    ]);
    const cells = parts("table.cell").filter((cell) => cell.dataset.column === "name");
    const [under, below] = [cells.at(12), cells.at(20)];
    if (!under || !below) throw new Error("the page has thirty rows");
    for (const cell of [under, below]) cell.tabIndex = -1;
    // Just behind the header, where a browser takes it to be in view.
    area().scrollTop += box(under).top - box(area()).top;
    under.focus();
    expect(box(under).top).toBeGreaterThanOrEqual(box(head).bottom - 1);
    area().scrollTop = 0;
    below.focus();
    expect(box(below).bottom).toBeLessThanOrEqual(box(foot).top + 1);
  });
});
