import "../testing/tailwind.fixture.css";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { measured, part, parts, px, show, silence, texts } from "../testing/page.fixture.js";
import { wide, type ColumnSpec } from "./table.fixture.js";

const box = (element: Element): DOMRect => element.getBoundingClientRect();
const area = (): HTMLElement => part("table.scroll");

function cell(field: string): HTMLElement {
  const found = parts("table.cell").find((candidate) => candidate.dataset.column === field);
  if (!found) throw new Error(`no cell of ${field}`);
  return found;
}

/** Where a cell of the first row stands in what the scroller shows: from its start, to its end. */
function place(field: string): [fromStart: number, toEnd: number] {
  const view = box(area());
  const start = view.left + area().clientLeft;
  const at = box(cell(field));
  return [Math.round(at.left - start), Math.round(start + area().clientWidth - at.right)];
}

const sticks = (field: string): string => getComputedStyle(cell(field)).position;

function padding(): [start: number, end: number] {
  const style = getComputedStyle(area());
  return [px(style.scrollPaddingInlineStart), px(style.scrollPaddingInlineEnd)];
}

const groupRow = (): string[] =>
  parts("table.group-header").map((header) =>
    `${header.tagName}${String(header.getAttribute("colspan") ?? 1)} ${header.textContent.trim()}`.trim(),
  );

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("the pinned columns of a table", () => {
  it("are moved to their edges in the markup, each side in the order it is written in", async () => {
    const scattered = [wide[2], wide[5], wide[0], wide[3], wide[1]] as ColumnSpec[];
    await show({ columns: scattered });
    expect(texts(parts("table.header"))).toEqual(["Name", "Id", "City", "Note", "Age"]);
    expect(
      parts("table.header").map((header) => {
        const { pin = "", pinEdge, pinLead } = header.dataset;
        const marks = [
          pin,
          pinEdge === undefined ? "" : "edge",
          pinLead === undefined ? "" : "lead",
        ];
        return marks.filter((mark) => mark !== "").join(" ");
      }),
    ).toEqual(["start lead", "start edge", "", "", "end edge"]);
  });

  it("stay at their edges on a surface of their own while the others scroll", async () => {
    await show({ columns: wide, box: "w-[44rem]" });
    await measured();
    area().scrollLeft = 200;
    expect([area().scrollLeft, place("name"), place("id")[0], place("age")[1]]).toEqual([
      200,
      [0, area().clientWidth - 96],
      96,
      0,
    ]);
    expect(place("city")[0]).toBe(160 - 200);
    expect(getComputedStyle(cell("name")).backgroundColor).not.toBe("rgba(0, 0, 0, 0)");
    expect(padding()).toEqual([160, 80]);
    // The line that says where the pinned columns end.
    expect([
      px(getComputedStyle(cell("id")).borderInlineEndWidth),
      px(getComputedStyle(cell("name")).borderInlineEndWidth),
      px(getComputedStyle(cell("age")).borderInlineStartWidth),
    ]).toEqual([1, 0, 1]);
  });
});

describe("the pinned columns of a table that is short of room", () => {
  it("give way in a narrow container, all but the first", async () => {
    await show({ columns: wide, box: "w-80" });
    await measured();
    expect([sticks("name"), sticks("id"), sticks("age")]).toEqual(["sticky", "static", "static"]);
    await expect.poll(padding).toEqual([96, 0]);
    area().scrollLeft = 200;
    expect([place("name")[0], place("id")[0]]).toEqual([0, 96 - 200]);
    expect(px(getComputedStyle(cell("name")).borderInlineEndWidth)).toBe(1);
  });

  it("need a width, and the table says so", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    await show({ columns: [{ field: "name", label: "Name", pin: "start" }] });
    await expect.poll(() => warn.mock.calls.flat().join(" ")).toContain("needs a width");
  });
});

describe("the groups of a table", () => {
  it("are a row of headers over the columns they hold, with a place for each column that has none", async () => {
    await show({ columns: wide });
    expect(groupRow()).toEqual(["TD1", "TD1", "TH2 Place", "TD1", "TD1"]);
    expect(part("table.group-row").querySelector("th")?.getAttribute("scope")).toBe("colgroup");
    expect(part("table.head").firstElementChild).toBe(part("table.group-row"));
  });

  it("lose a column that is pinned, and are no row where only pinned columns have one", async () => {
    const page = await show({
      columns: [
        { field: "name", label: "Name", group: "Who", pin: "start", width: "6rem" },
        { field: "city", label: "City", group: "Who" },
        { field: "age", label: "Age", group: "Who" },
      ],
    });
    expect(groupRow()).toEqual(["TD1", "TH2 Who"]);
    await page.rerender({
      columns: [{ field: "name", label: "Name", group: "Who", pin: "start", width: "6rem" }],
    });
    expect(parts("table.group-row")).toHaveLength(0);
  });

  it("keep their label in view for as long as one of their columns is", async () => {
    await show({ columns: wide, box: "w-[44rem]" });
    await measured();
    const label = part("table.group-label");
    const pinnedEnd = (): number => Math.round(box(cell("id")).right);
    expect(Math.round(box(label).left)).toBeGreaterThan(pinnedEnd());
    const rested = Math.round(box(label).left);
    area().scrollLeft = 200;
    expect([area().scrollLeft, Math.round(box(label).left)]).toEqual([200, rested]);
  });
});
