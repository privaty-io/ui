import "../testing/tailwind.fixture.css";
import { flushSync } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import { page as screen, userEvent } from "vitest/browser";
import { cleanup, render } from "vitest-browser-svelte";
import { TableController } from "../index.js";
import {
  column,
  header,
  held,
  measured,
  part,
  parts,
  show,
  silence,
} from "../testing/page.fixture.js";
import Pair from "./pair.fixture.svelte";
import { crowd, sortable, wide, type PageChanged, type SortChanged } from "./table.fixture.js";

const names = (): string => column("name").join(" ");
const some = { rows: crowd(5), columns: sortable, paginated: true };

/** How far the header of a column stands from the end of the columns pinned to the start. */
function afterPins(field: string): number {
  const pins = parts("table.header").filter((candidate) => candidate.dataset.pin === "start");
  const edge = Math.max(...pins.map((pin) => pin.getBoundingClientRect().right));
  return Math.round(header(field).getBoundingClientRect().left - edge);
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("a table with a controller", () => {
  it("starts from the controller's state, and writes there what the user does", async () => {
    const controller = new TableController({
      sort: [{ field: "name", direction: "desc" }],
      page: 2,
      pageSize: 2,
    });
    const onsortchange = vi.fn<SortChanged>();
    const onpagechange = vi.fn<PageChanged>();
    await show({ ...some, controller, onsortchange, onpagechange });
    expect([names(), controller.attached]).toEqual(["Person 3 Person 2", true]);
    await screen.getByRole("button", { name: "Next page", exact: true }).click();
    await userEvent.click(screen.getByRole("button", { name: "Name", exact: true }));
    expect([names(), controller.sort, controller.page]).toEqual(["Person 1 Person 2", [], 1]);
    // What the page bound was given nothing: the state is the controller's.
    expect(held()).toEqual({ sort: null, page: undefined, pageSize: undefined });
    expect([onsortchange.mock.calls.length, onpagechange.mock.calls]).toEqual([
      1,
      [
        [3, { reason: "page" }],
        [1, { reason: "sort" }],
      ],
    ]);
  });

  it("follows what is assigned to the controller, with no callback", async () => {
    const controller = new TableController({ pageSize: 2 });
    const onpagechange = vi.fn<PageChanged>();
    await show({ ...some, controller, onpagechange });
    controller.page = 3;
    controller.sort = [{ field: "name", direction: "desc" }];
    flushSync();
    expect([names(), header("name").getAttribute("aria-sort")]).toEqual(["Person 1", "descending"]);
    expect(onpagechange).not.toHaveBeenCalled();
  });

  it("goes by a prop that is given, for that prop alone", async () => {
    const controller = new TableController({ page: 2, pageSize: 2 });
    await show({ ...some, controller, sort: [{ field: "name", direction: "desc" }] });
    expect(names()).toBe("Person 3 Person 2");
    await userEvent.click(screen.getByRole("button", { name: "Name", exact: true }));
    expect([held().sort, controller.sort, controller.page]).toEqual([[], [], 1]);
  });
});

describe("a controller and the tables it has", () => {
  it("keeps the state for the next table when its table has gone", async () => {
    const controller = new TableController({ pageSize: 2 });
    await show({ ...some, controller });
    await screen.getByRole("button", { name: "Page 3", exact: true }).click();
    cleanup();
    expect([controller.attached, controller.page]).toEqual([false, 3]);
    await show({ ...some, controller });
    expect([names(), controller.attached]).toEqual(["Person 5", true]);
  });

  it("drives one table: a second one says so and runs by its own state", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const controller = new TableController({ pageSize: 2 });
    await render(Pair, { controller, rows: crowd(5) });
    await expect
      .poll(() => parts("table").map((table) => table.querySelectorAll("tbody tr").length))
      .toEqual([2, 5]);
    expect(warn.mock.calls.map(([message]) => String(message))).toEqual([
      expect.stringContaining("drives another table already"),
    ]);
  });
});

describe("a table that its controller scrolls to a column", () => {
  it("stands with the column first among those that scroll, and ignores one it has not", async () => {
    const controller = new TableController();
    await show({ columns: wide, box: "w-[44rem]", controller });
    await measured();
    controller.scrollToColumn("note");
    await expect.poll(() => afterPins("note")).toBe(0);
    const stood = part("table.scroll").scrollLeft;
    controller.scrollToColumn("gone");
    controller.scrollToColumn("name");
    expect(part("table.scroll").scrollLeft).toBe(stood);
  });

  it("starts at a column that was asked for before there was a table", async () => {
    const controller = new TableController();
    controller.scrollToColumn("city");
    controller.scrollToColumn("note");
    await show({ columns: wide, box: "w-[44rem]", controller });
    await measured();
    await expect.poll(() => afterPins("note")).toBe(0);
  });
});
