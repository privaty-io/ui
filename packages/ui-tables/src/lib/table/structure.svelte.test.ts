import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "vitest-browser-svelte";
import Column from "../column/column.svelte";
import { part, parts, show, silence, texts } from "../testing/page.fixture.js";
import { people, plain, type ColumnSpec } from "./table.fixture.js";

const cellsOf = (row: Element): string[] => texts([...row.children]);
const headers = (): string[] => texts(parts("table.header"));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("a table", () => {
  it("is a native table with a header for each column and a row for each row", async () => {
    await show();
    const table = part("table.table");
    expect(table).toBeInstanceOf(HTMLTableElement);
    expect([table.getAttribute("role"), table.getAttribute("aria-label")]).toEqual([
      null,
      "People",
    ]);
    expect(headers()).toEqual(["Name", "City", "Age"]);
    expect(
      parts("table.header").map(
        (header) => `${header.tagName} ${header.getAttribute("scope") ?? ""}`,
      ),
    ).toEqual(["TH col", "TH col", "TH col"]);
    expect(parts("table.row").map((row) => cellsOf(row))).toEqual([
      ["Ada", "Aarhus", "36"],
      // Nothing for a value that is missing, and a number as it is, with no grouping.
      ["Bo", "", "2027"],
      ["Cy", "Odense", "51"],
    ]);
  });

  it("says of every cell which column it is of, and how it is aligned", async () => {
    await show();
    const row = parts("table.row").at(0);
    const cells = [...(row?.children ?? [])].filter((cell) => cell instanceof HTMLElement);
    expect(
      cells.map((cell) => `${cell.tagName} ${cell.dataset.column} ${cell.dataset.align}`),
    ).toEqual(["TH name start", "TD city start", "TD age end"]);
    expect(cells.at(0)?.getAttribute("scope")).toBe("row");
    expect(parts("table.header").map((header) => header.dataset.column)).toEqual([
      "name",
      "city",
      "age",
    ]);
  });
});

describe("what a table is given", () => {
  it("takes a value from an accessor, a text from a format, and hands both to a cell", async () => {
    const columns: ColumnSpec[] = [
      { field: "initial", label: "Initial", accessor: (row) => row.name.at(0) },
      { field: "age", label: "Age", format: (value, row) => `${String(value)} (${row.name})` },
      {
        field: "city",
        label: "City",
        loud: true,
        format: (value) => (typeof value === "string" ? value : "nowhere"),
      },
    ];
    await show({ columns });
    expect(
      parts("table.row")
        .map((row) => cellsOf(row))
        .at(1),
    ).toEqual(["B", "2027 (Bo)", "Bo|object|nowhere"]);
  });

  it("gives a column's classes and its alignment to its header, its cells and its summary", async () => {
    const classes = { header: "its-header", cell: "its-cell", summary: "its-summary" };
    const age: ColumnSpec = { field: "age", label: "Age", align: "end", counted: true, classes };
    await show({ columns: [...plain.slice(0, 2), age] });
    const of = [...part("table.table").querySelectorAll<HTMLElement>('[data-column="age"]')];
    expect(
      of.map((cell) => [cell.dataset.ui, cell.dataset.align, [...cell.classList].at(-1)].join(" ")),
    ).toEqual([
      "table.header end its-header",
      "table.cell end its-cell",
      "table.cell end its-cell",
      "table.cell end its-cell",
      "table.summary end its-summary",
    ]);
    // That attribute is the root of a form field in core.
    expect(part("table").querySelector("[data-field]")).toBeNull();
  });
});

describe("the root and the table element", () => {
  it("take the class, and the rest and the ref", async () => {
    await show({
      class: "mine",
      id: "people",
      classes: { cell: "each" },
      "aria-describedby": "more",
    });
    expect(part("table").classList.contains("mine")).toBe(true);
    const table = part("table.table");
    expect([table.id, table.getAttribute("aria-describedby")]).toEqual(["people", "more"]);
    expect(document.querySelector<HTMLElement>('[data-test="box"]')?.dataset.ref).toBe(
      "table.table",
    );
    expect(parts("table.cell").every((cell) => cell.classList.contains("each"))).toBe(true);
  });
});

describe("the columns of a table", () => {
  it("follow their props", async () => {
    const page = await show();
    await page.rerender({
      columns: [
        { field: "name", label: "Who", group: "People" },
        { field: "city", label: "City", pin: "start", width: "9rem" },
      ],
    });
    expect(headers()).toEqual(["City", "Who"]);
    const city = parts("table.header").at(0);
    expect([city?.dataset.pin, city?.style.width]).toEqual(["start", "9rem"]);
    expect(texts(parts("table.group-header"))).toEqual(["", "People"]);
    await page.rerender({
      columns: [
        { field: "name", label: "Name" },
        { field: "city", label: "City", align: "end" },
      ],
    });
    expect(headers()).toEqual(["Name", "City"]);
    expect(parts("table.group-row")).toHaveLength(0);
    const row = parts("table.row").at(0);
    const cells = [...(row?.querySelectorAll<HTMLElement>(":scope > *") ?? [])];
    expect(cells.map((cell) => `${cell.tagName} ${cell.dataset.align ?? ""}`)).toEqual([
      "TD start",
      "TD end",
    ]);
  });

  it("stand where they are written, one that came later too", async () => {
    const page = await show({
      columns: [plain[0], plain[2]].filter((column) => column !== undefined),
    });
    expect(headers()).toEqual(["Name", "Age"]);
    await page.rerender({ columns: plain });
    await expect.poll(headers).toEqual(["Name", "City", "Age"]);
    expect(
      parts("table.row")
        .map((row) => cellsOf(row))
        .at(0),
    ).toEqual(["Ada", "Aarhus", "36"]);
  });

  it("are one to a field: a second is left out, with a warning", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    await show({ columns: [...plain, { field: "city", label: "City again", key: "twice" }] });
    expect(headers()).toEqual(["Name", "City", "Age"]);
    await expect.poll(() => warn.mock.calls.flat().join(" ")).toContain('the field "city"');
  });
});

describe("what a table warns of", () => {
  it("is a table without a name", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    await show({ label: null });
    await expect.poll(() => warn.mock.calls.flat().join(" ")).toContain("it has no name");
  });

  it("is a column outside a table, which renders nothing", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const screen = await render(Column, { field: "name", label: "Name" });
    expect(screen.container.children).toHaveLength(0);
    await expect.poll(() => warn.mock.calls.flat().join(" ")).toContain("no table");
  });

  it("is a row without a key and two with the same, once each, and the rows stay", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const [ada, bo] = people;
    await show({ rows: [ada, { ...bo, id: 1 }, { ...bo, id: undefined }] as typeof people });
    expect(parts("table.row")).toHaveLength(3);
    const said = warn.mock.calls.flat().join(" ");
    expect([said.includes("has no key"), said.includes("the same key")]).toEqual([true, true]);
    expect(warn).toHaveBeenCalledTimes(2);
  });
});
