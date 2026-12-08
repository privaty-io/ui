import { afterEach, describe, expect, it, vi } from "vitest";
import { page as screen } from "vitest/browser";
import { cleanup, render } from "vitest-browser-svelte";
import { parts } from "../testing/page.fixture.js";
import type { Changed, ListApi, ListPage } from "./list.fixture.js";
import List from "./list.fixture.svelte";
import { bar, type Bar } from "./products.fixture.js";

// A list whose view is in an address bar the test steers: what `createQueryState` does with
// `url` in a component, where an effect follows the address.

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

async function show(address: Bar, given: ListPage = {}) {
  const onchange = vi.fn<Changed>();
  const rendered = await render(List, { onchange, options: { url: address.binding }, ...given });
  const list = (rendered.component as unknown as ListApi).state();
  const reasons = (): string[] => onchange.mock.calls.map(([, detail]) => detail.reason);
  return { rendered, list, reasons };
}

const names = (): string[] =>
  parts("table.cell")
    .filter((cell) => cell.dataset.column === "name")
    .map((cell) => cell.textContent.trim());

function header(name: string): HTMLElement {
  const found = parts("table.header").find((candidate) => candidate.dataset.column === name);
  if (!found) throw new Error(`no header of ${name}`);
  return found;
}

const first = ["Brie", "Camembert", "Riesling", "Baguette", "Comté"];
const sorted = ["Baguette", "Brie", "Camembert", "Chablis", "Ciabatta"];
const next = ["Comté", "Feta", "Gouda", "Merlot", "Riesling"];

describe("a list whose view is in the address", () => {
  it("starts with the view the address holds, and writes nothing for it", async () => {
    const address = bar('{"limit":5,"offset":5,"orderBy":[{"field":"name"}]}');
    const { list, reasons } = await show(address);
    expect([names(), header("name").getAttribute("aria-sort"), list.page]).toEqual([
      next,
      "ascending",
      2,
    ]);
    expect([address.written, reasons()]).toEqual([[], []]);
  });

  it("writes what a header and the pagination change, and follows a step back", async () => {
    const address = bar();
    const { list, reasons } = await show(address);
    await screen.elementLocator(header("name")).getByRole("button").click();
    await expect.poll(names).toEqual(sorted);
    const ordered = list.text;
    await screen.getByRole("button", { name: "Next page", exact: true }).click();
    await expect.poll(names).toEqual(next);
    expect(address.written).toEqual([
      [ordered, undefined],
      [list.text, undefined],
    ]);
    // The user steps back, and then to the address the page was opened with.
    address.go(ordered);
    await expect.poll(names).toEqual(sorted);
    expect([list.page, header("name").getAttribute("aria-sort")]).toEqual([1, "ascending"]);
    address.go(null);
    await expect.poll(names).toEqual(first);
    expect([reasons(), address.written.length]).toEqual([["sort", "page", "url", "url"], 2]);
  });

  it("asks for the entry to be replaced where the table corrects a page that is gone", async () => {
    const address = bar('{"limit":5,"offset":10}');
    const { rendered, list } = await show(address);
    expect(names()).toEqual(["Feta", "Ciabatta"]);
    await rendered.rerender({ count: 7 });
    await expect.poll(() => list.page).toBe(2);
    expect(address.written).toEqual([['{"limit":5,"offset":5}', { replace: true }]]);
  });
});
