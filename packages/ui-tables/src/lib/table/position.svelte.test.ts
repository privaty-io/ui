import "../testing/tailwind.fixture.css";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { column, header, measured, part, show } from "../testing/page.fixture.js";
import { crowd, type ColumnSpec } from "./table.fixture.js";

// Where a table stands, sideways and down, is the user's. What the table does to its rows
// moves it nowhere.

const columns: ColumnSpec[] = [
  { field: "id", label: "Id", width: "6rem" },
  { field: "name", label: "Name", width: "20rem" },
  { field: "city", label: "City", width: "20rem" },
  { field: "age", label: "Age", width: "20rem", sortable: true },
];
const area = (): HTMLElement => part("table.scroll");
const stands = (): [number, number] => [area().scrollLeft, area().scrollTop];
// A press by a script: a press by the pointer scrolls what it is aimed at into view first.
const press = (element: Element | null): void => {
  if (element instanceof HTMLElement) element.click();
};

afterEach(() => {
  cleanup();
});

describe("where a table stands", () => {
  it("is kept as its rows are sorted and as its page is turned", async () => {
    await show({
      rows: crowd(40),
      columns,
      paginated: true,
      pageSize: 20,
      box: "h-64 w-[30rem]",
    });
    await measured();
    area().scrollTo(300, 120);
    expect(stands()).toEqual([300, 120]);
    const sort = part("table.sort", header("age"));
    press(sort);
    press(sort);
    await expect.poll(() => column("id").at(0)).toBe("40");
    expect(stands()).toEqual([300, 120]);
    press(part("pagination").querySelector('[aria-label="Next page"]'));
    await expect.poll(() => column("id").at(0)).toBe("20");
    expect(stands()).toEqual([300, 120]);
  });

  it("is kept as other rows come in the place of the ones it had", async () => {
    const page = await show({ rows: crowd(20), columns, box: "h-64 w-[30rem]" });
    await measured();
    area().scrollTo(300, 120);
    await page.rerender({ rows: crowd(40).slice(20) });
    await expect.poll(() => column("id").at(0)).toBe("21");
    expect(stands()).toEqual([300, 120]);
  });
});
