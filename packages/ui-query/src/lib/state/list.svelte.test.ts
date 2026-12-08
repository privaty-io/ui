import { afterEach, describe, expect, it, vi } from "vitest";
import { page as screen, userEvent } from "vitest/browser";
import { cleanup, render } from "vitest-browser-svelte";
import { allMarked, part, parts, silence } from "../testing/page.fixture.js";
import type { Changed, ListApi, ListPage } from "./list.fixture.js";
import List from "./list.fixture.svelte";

// A real table, a real pagination control and a real search field on one state: what the
// state hands each is spread onto it, and the rows are those the state's `apply` leaves.

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

async function show(given: ListPage = {}) {
  const onchange = vi.fn<Changed>();
  const rendered = await render(List, { onchange, ...given });
  const list = (rendered.component as unknown as ListApi).state();
  const reasons = (): string[] => onchange.mock.calls.map(([, detail]) => detail.reason);
  return { rendered, list, reasons };
}

const names = (): string[] =>
  parts("table.cell")
    .filter((cell) => cell.dataset.column === "name")
    .map((cell) => cell.textContent.trim());
const lines = (): string[] => allMarked("line").map((line) => line.textContent.trim());
const go = (name: string): Promise<void> =>
  screen.getByRole("button", { name, exact: true }).click();
const field = (): HTMLInputElement => part("search-input.input") as HTMLInputElement;

function header(name: string): HTMLElement {
  const found = parts("table.header").find((candidate) => candidate.dataset.column === name);
  if (!found) throw new Error(`no header of ${name}`);
  return found;
}

const first = ["Brie", "Camembert", "Riesling", "Baguette", "Comté"];
const second = ["Rye", "Merlot", "brioche", "Gouda", "Chablis"];

describe("a table on a query state", () => {
  it("turns the page, and returns to the first for an order a header asks for", async () => {
    const { list, reasons } = await show();
    expect(names()).toEqual(first);
    await go("Next page");
    await expect.poll(names).toEqual(second);
    await screen.elementLocator(header("name")).getByRole("button").click();
    await expect.poll(names).toEqual(["Baguette", "Brie", "Camembert", "Chablis", "Ciabatta"]);
    expect([header("name").getAttribute("aria-sort"), list.page, list.orderBy]).toEqual([
      "ascending",
      1,
      [{ field: "name", direction: "asc" }],
    ]);
    // The table reports the page it returned to as well, which the state was at already.
    expect(reasons()).toEqual(["page", "sort"]);
  });

  it("keeps the first row on the page when the size of a page changes", async () => {
    const { list, reasons } = await show({ options: { pageSizeOptions: [5, 10] } });
    list.page = 3;
    await expect.poll(names).toEqual(["Feta", "Ciabatta"]);
    await screen.getByRole("combobox").click();
    await screen.getByRole("option", { name: "10", exact: true }).click();
    await expect.poll(() => [list.page, list.pageSize]).toEqual([2, 10]);
    expect([names(), reasons()]).toEqual([
      ["Feta", "Ciabatta"],
      ["set", "page-size"],
    ]);
  });
});

describe("a table whose rows a query state decides", () => {
  it("says that no rows match where a filter left none, and has them back once it is cleared", async () => {
    const { list } = await show();
    list.searchText = "zz";
    await expect
      .poll(() => parts("table.empty").at(0)?.textContent.trim())
      .toBe("No rows match the filter");
    list.clear();
    await expect.poll(names).toEqual(first);
  });

  it("goes to its last page when the rows no longer reach its page, and the state hears why", async () => {
    const { rendered, list, reasons } = await show();
    list.page = 3;
    await expect.poll(names).toEqual(["Feta", "Ciabatta"]);
    await rendered.rerender({ count: 4 });
    await expect.poll(() => list.page).toBe(1);
    expect([names(), reasons()]).toEqual([first.slice(0, 4), ["set", "correction"]]);
  });

  it("ignores a header the definition lets no rows be ordered by, and says so", async () => {
    const said = vi.spyOn(console, "warn").mockImplementation(silence);
    const { list, reasons } = await show({ sortAll: true });
    await screen.elementLocator(header("category")).getByRole("button").click();
    const meant = said.mock.calls.filter(([text]) =>
      /cannot be ordered by "category"/u.test(String(text)),
    );
    expect([meant.length, list.orderBy, reasons(), names()]).toEqual([1, [], [], first]);
  });
});

describe("a search field on a query state", () => {
  it("writes what is typed after a moment, and shows a search from elsewhere", async () => {
    const { list, reasons } = await show({ options: { searchDebounce: 30 } });
    await userEvent.fill(field(), "bri");
    await expect.poll(names).toEqual(["Brie", "brioche"]);
    expect([list.searchText, field().value, reasons()]).toEqual(["bri", "bri", ["search"]]);
    list.searchText = "feta";
    await expect.poll(() => field().value).toBe("feta");
    expect(names()).toEqual(["Feta"]);
  });

  it("sends the search at once for Enter, and submits no form it stands in", async () => {
    const onsubmit = vi.fn<() => void>();
    const { list, reasons } = await show({ onsubmit, options: { searchDebounce: 60_000 } });
    field().focus();
    await userEvent.keyboard("rye{Enter}");
    await expect.poll(() => list.searchText).toBe("rye");
    expect([names(), reasons(), onsubmit.mock.calls.length]).toEqual([["Rye"], ["search"], 0]);
  });
});

describe("a list that is no table, on a query state", () => {
  it("turns the page by a pagination control", async () => {
    const { list, reasons } = await show({ plain: true });
    expect(lines()).toEqual(first);
    await go("Next page");
    await expect.poll(lines).toEqual(second);
    expect([list.page, reasons()]).toEqual([2, ["page"]]);
  });

  it("is taken to its last page by the state, once the total says its page is gone", async () => {
    const { rendered, list, reasons } = await show({ plain: true });
    list.page = 3;
    await expect.poll(lines).toEqual(["Feta", "Ciabatta"]);
    await rendered.rerender({ count: 4 });
    await expect.poll(() => list.page).toBe(1);
    expect([lines(), reasons()]).toEqual([first.slice(0, 4), ["set", "correction"]]);
  });
});
