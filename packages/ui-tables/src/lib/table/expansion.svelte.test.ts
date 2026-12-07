import "../testing/tailwind.fixture.css";
import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { cleanup } from "vitest-browser-svelte";
import { TableController } from "../controller/controller.svelte.js";
import {
  focused,
  measured,
  opened,
  part,
  parts,
  show,
  silence,
  texts,
} from "../testing/page.fixture.js";
import { crowd, people, plain, wide, type ExpandedChanged } from "./table.fixture.js";

const toggles = (): HTMLElement[] => parts("table.toggle");
const states = (): (string | null)[] =>
  toggles().map((toggle) => toggle.getAttribute("aria-expanded"));
const details = (): string[] => texts([...document.querySelectorAll('[data-test="about"]')]);
const toggle = (index: number): HTMLElement => {
  const found = toggles().at(index);
  if (!found) throw new Error(`no toggle ${String(index)}`);
  return found;
};

const note = (): HTMLInputElement | null =>
  document.querySelector<HTMLInputElement>('[data-test="about-note"]');

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("a table whose rows have a detail", () => {
  it("has a toggle before the first cell of every row, and a header that names the column", async () => {
    await show({ detailed: true });
    expect(states()).toEqual(["false", "false", "false"]);
    expect(toggles().map((button) => button.getAttribute("aria-label"))).toEqual([
      "Details",
      "Details",
      "Details",
    ]);
    const cells = [...(part("table.row").children as HTMLCollectionOf<HTMLElement>)];
    expect(cells.map((cell) => cell.dataset.ui)).toEqual([
      "table.toggle-cell",
      "table.cell",
      "table.cell",
      "table.cell",
    ]);
    expect(part("table.toggle-header").textContent.trim()).toBe("Details");
    expect(part("table.toggle-header").getAttribute("scope")).toBe("col");
  });

  it("leaves a row without a key of its own without a toggle", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const [ada, bo] = people;
    await show({
      detailed: true,
      rows: [ada, bo, { ...bo, name: "Twin" }].filter((row) => row !== undefined),
    });
    expect(toggles()).toHaveLength(2);
    expect(parts("table.toggle-cell")).toHaveLength(3);
    expect(warn).toHaveBeenCalledOnce();
  });

  it("has none without a detail", async () => {
    await show();
    expect([toggles(), parts("table.toggle-header")]).toEqual([[], []]);
  });
});

describe("a press on a toggle", () => {
  it("opens the detail under its row on a press, writes the list and says what changed", async () => {
    const onexpandedchange = vi.fn<ExpandedChanged>();
    await show({ detailed: true, onexpandedchange });
    await userEvent.click(toggle(1));
    const row = parts("table.row").at(1);
    const under = row?.nextElementSibling as HTMLElement | null;
    expect([states(), details(), opened()]).toEqual([
      ["false", "true", "false"],
      ["About Bo"],
      [2],
    ]);
    expect([
      under?.dataset.ui,
      row?.dataset.expanded,
      toggle(1).getAttribute("aria-controls"),
    ]).toEqual(["table.detail-row", "", under?.id]);
    expect(part("table.detail").getAttribute("colspan")).toBe("4");
    expect(onexpandedchange.mock.calls).toEqual([[[2], { key: 2, expanded: true }]]);
  });

  it("keeps several open, and closes one on a second press", async () => {
    const onexpandedchange = vi.fn<ExpandedChanged>();
    await show({ detailed: true, onexpandedchange });
    await userEvent.click(toggle(2));
    await userEvent.click(toggle(0));
    expect([details(), opened()]).toEqual([
      ["About Ada", "About Cy"],
      [3, 1],
    ]);
    await userEvent.click(toggle(2));
    expect([details(), opened(), toggle(2).getAttribute("aria-controls")]).toEqual([
      ["About Ada"],
      [1],
      null,
    ]);
    expect(onexpandedchange.mock.calls.at(-1)).toEqual([[1], { key: 3, expanded: false }]);
  });

  it("renders a detail only while it is open: what it held is gone when it opens again", async () => {
    await show({ detailed: true, expanded: [1] });
    await userEvent.fill(note() ?? document.body, "kept?");
    await userEvent.click(toggle(0));
    expect(note()).toBeNull();
    await userEvent.click(toggle(0));
    expect(note()?.value).toBe("");
  });
});

describe("the list of open rows", () => {
  it("keeps a key that no row on screen has, and it opens nothing", async () => {
    await show({ detailed: true, expanded: [99, 3] });
    expect([states(), details()]).toEqual([["false", "false", "true"], ["About Cy"]]);
    await userEvent.click(toggle(0));
    expect(opened()).toEqual([99, 3, 1]);
  });

  it("is told to the page that passes a plain value, which follows or not", async () => {
    const onexpandedchange = vi.fn<ExpandedChanged>();
    const page = await show({ detailed: true, loose: true, expanded: [], onexpandedchange });
    await userEvent.click(toggle(0));
    expect([states(), opened(), onexpandedchange.mock.calls]).toEqual([
      ["true", "false", "false"],
      [],
      [[[1], { key: 1, expanded: true }]],
    ]);
    await page.rerender({ expanded: [2] });
    expect(states()).toEqual(["false", "true", "false"]);
    // Told of presses alone: a list the page wrote is the page's.
    expect(onexpandedchange).toHaveBeenCalledOnce();
  });

  it("is the controller's where the table has one, and the prop's where both are there", async () => {
    const controller = new TableController({ expanded: [2] });
    const page = await show({ detailed: true, controller });
    expect(states()).toEqual(["false", "true", "false"]);
    await userEvent.click(toggle(0));
    expect([controller.expanded, opened()]).toEqual([[2, 1], null]);
    controller.expanded = [3];
    await expect.poll(states).toEqual(["false", "false", "true"]);
    await page.rerender({ expanded: [1] });
    await userEvent.click(toggle(1));
    expect([states(), opened(), controller.expanded]).toEqual([
      ["true", "true", "false"],
      [1, 2],
      [3],
    ]);
  });
});

describe("the detail of a row, in the page", () => {
  it("hands the focus to its toggle when it is closed with the focus in it", async () => {
    const page = await show({ detailed: true, loose: true, expanded: [2] });
    document.querySelector<HTMLElement>('[data-test="about-note"]')?.focus();
    expect(focused()).toBe("about-note");
    await page.rerender({ expanded: [] });
    expect([details(), document.activeElement === toggle(1)]).toEqual([[], true]);
  });

  it("is as wide as what is seen of the table, and stays there while the columns scroll", async () => {
    await show({ detailed: true, columns: wide, expanded: [1], box: "w-96" });
    await measured();
    const area = part("table.scroll");
    const inner = part("table.detail").firstElementChild as HTMLElement;
    const left = (): number =>
      Math.round(
        inner.getBoundingClientRect().left - area.getBoundingClientRect().left - area.clientLeft,
      );
    expect([left(), inner.getBoundingClientRect().width]).toEqual([0, area.clientWidth]);
    area.scrollLeft = 200;
    await expect.poll(() => [area.scrollLeft, left()]).toEqual([200, 0]);
  });

  it("has the place of its row among all there are, where the table says such places", async () => {
    await show({
      detailed: true,
      rows: crowd(7),
      columns: plain,
      paginated: true,
      pageSize: 3,
      page: 2,
      expanded: [5],
    });
    const row = parts("table.row").at(1);
    expect([
      row?.getAttribute("aria-rowindex"),
      part("table.detail-row").getAttribute("aria-rowindex"),
    ]).toEqual(["6", "6"]);
    expect(part("table.table").getAttribute("aria-rowcount")).toBe("8");
  });
});
