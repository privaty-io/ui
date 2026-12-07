import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { page as screen, userEvent } from "vitest/browser";
import { cleanup } from "vitest-browser-svelte";
import {
  announced,
  announcerReady,
  clearAnnouncements,
  column,
  header,
  held,
  parts,
  show,
  silence,
} from "../testing/page.fixture.js";
import { people, sortable, type PageChanged, type SortChanged } from "./table.fixture.js";

const sorts = (): (string | null)[] =>
  parts("table.header").map((cell) => cell.getAttribute("aria-sort"));
const control = (field: string): HTMLElement => {
  const button = header(field).querySelector("button");
  if (!button) throw new Error(`the header of ${field} is no control`);
  return button;
};
const names = (): string => column("name").join(" ");

beforeAll(announcerReady);

afterEach(() => {
  cleanup();
  clearAnnouncements();
  vi.restoreAllMocks();
});

describe("the header of a sortable column", () => {
  it("orders the rows ascending, then descending, then not at all, and says so", async () => {
    const onsortchange = vi.fn<SortChanged>();
    await show({ columns: sortable, onsortchange });
    await userEvent.click(control("city"));
    // Bo has no city: an empty value is last going up and first going down.
    expect([names(), sorts(), held().sort]).toEqual([
      "Ada Cy Bo",
      [null, "ascending", null, null],
      [{ field: "city", direction: "asc" }],
    ]);
    await userEvent.click(control("city"));
    expect([names(), sorts()]).toEqual(["Bo Cy Ada", [null, "descending", null, null]]);
    await userEvent.click(control("city"));
    expect([names(), sorts(), held().sort]).toEqual(["Ada Bo Cy", [null, null, null, null], []]);
    expect(onsortchange.mock.calls.map(([sort, detail]) => [sort.length, detail])).toEqual([
      [1, { field: "city", direction: "asc" }],
      [1, { field: "city", direction: "desc" }],
      [0, { field: "city", direction: null }],
    ]);
    await expect
      .poll(announced)
      .toEqual(["Sorted by City, ascending", "Sorted by City, descending", "Sorting removed"]);
    expect(people.map((person) => person.id)).toEqual([1, 2, 3]);
  });

  it("starts at ascending when another column was sorted, under the column's sort field", async () => {
    await show({ columns: sortable, sort: [{ field: "city", direction: "desc" }] });
    expect(names()).toBe("Bo Cy Ada");
    control("age").focus();
    await userEvent.keyboard("{Enter}");
    expect([names(), held().sort, sorts()]).toEqual([
      "Ada Cy Bo",
      [{ field: "years", direction: "asc" }],
      [null, null, "ascending", null],
    ]);
    expect(document.activeElement).toBe(control("age"));
  });
});

describe("the sort control of a header", () => {
  it("is a button named by the column, with an icon that says nothing", async () => {
    await show({ columns: sortable, sort: [{ field: "name", direction: "desc" }] });
    await expect.element(screen.getByRole("button", { name: "Name", exact: true })).toBeVisible();
    const icon = control("name").querySelector('[data-ui="table.sort-icon"]');
    expect(icon).toBeInstanceOf(SVGElement);
    expect([icon?.getAttribute("aria-hidden"), "sortable" in header("name").dataset]).toEqual([
      "true",
      true,
    ]);
    expect(["sortable" in header("note").dataset, header("note").querySelector("button")]).toEqual([
      false,
      null,
    ]);
  });
});

describe("an order that is set from outside", () => {
  it("shows on every header it names, a column that is no control included", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const sort = [
      { field: "years", direction: "desc" },
      { field: "note", direction: "asc" },
      { field: "gone", direction: "asc" },
    ] as const;
    const page = await show({ columns: sortable, sort });
    expect([names(), sorts()]).toEqual(["Bo Cy Ada", [null, null, "descending", "ascending"]]);
    expect(header("note").querySelector('span[data-ui="table.sort"] svg')).toBeInstanceOf(
      SVGElement,
    );
    expect(warn.mock.calls.map(([message]) => String(message))).toEqual([
      expect.stringContaining('no column is sorted by "gone"'),
    ]);
    await page.rerender({ sort: [{ field: "name", direction: "desc" }] });
    expect([names(), sorts()]).toEqual(["Cy Bo Ada", ["descending", null, null, null]]);
    expect(announced()).toEqual([]);
  });

  it("returns to the first page when a header changes it, and says why", async () => {
    const onpagechange = vi.fn<PageChanged>();
    await show({ columns: sortable, paginated: true, pageSize: 2, page: 2, onpagechange });
    expect(names()).toBe("Cy");
    await userEvent.click(control("name"));
    await userEvent.click(control("name"));
    expect([names(), held().page]).toEqual(["Cy Bo", 1]);
    expect(onpagechange.mock.calls).toEqual([[1, { reason: "sort" }]]);
  });
});

describe("a table whose rows are sorted elsewhere", () => {
  it("shows them as they are given, and reports the press all the same", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const onsortchange = vi.fn<SortChanged>();
    await show({
      columns: sortable,
      processing: "external",
      sort: [{ field: "gone", direction: "asc" }],
      onsortchange,
    });
    await userEvent.click(control("city"));
    await userEvent.click(control("city"));
    expect([names(), sorts(), held().sort]).toEqual([
      "Ada Bo Cy",
      [null, "descending", null, null],
      [{ field: "city", direction: "desc" }],
    ]);
    expect(onsortchange).toHaveBeenLastCalledWith([{ field: "city", direction: "desc" }], {
      field: "city",
      direction: "desc",
    });
    expect(warn).not.toHaveBeenCalled();
  });

  it("is told the order as a plain value, and holds what it wrote until it is told another", async () => {
    const onsortchange = vi.fn<SortChanged>();
    const page = await show({ columns: sortable, loose: true, sort: [], onsortchange });
    await userEvent.click(control("name"));
    await userEvent.click(control("name"));
    expect([names(), held().sort, onsortchange.mock.calls.length]).toEqual(["Cy Bo Ada", [], 2]);
    await page.rerender({ sort: [{ field: "years", direction: "asc" }] });
    expect(names()).toBe("Ada Cy Bo");
  });
});
