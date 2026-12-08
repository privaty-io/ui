import type { WhereInput } from "@privaty/query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { page as screen, userEvent } from "vitest/browser";
import { cleanup } from "vitest-browser-svelte";
import { archived, kind, organic, type ProductFields } from "../state/products.fixture.js";
import { marked, part, parts } from "../testing/page.fixture.js";
import {
  add,
  chip,
  chips,
  editor,
  focused,
  open,
  press,
  removeOf,
  show,
} from "./bar-page.fixture.js";

// The bar as a view of a state: it holds no filter of its own, and what it shows is the
// state's search, presets and entries, wherever they came from.

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const both: WhereInput<ProductFields>[] = [
  { price: { gte: 5 } },
  { category: { in: ["cheese", "wine"] } },
];
const held: WhereInput<ProductFields> = { and: both };
const search = (): HTMLInputElement =>
  part("search-input.input", part("filter-bar.search")) as HTMLInputElement;

describe("FilterBar, what it shows of a state", () => {
  it("is a named group with the state's search, presets and chips, and counts the chips", async () => {
    const { list } = await show({
      options: {
        presets: [organic, kind],
        initialValue: {
          where: {
            and: [...both, { organic: { eq: true } }, { or: [{ name: { contains: "b" } }] }],
          },
        },
      },
    });
    const bar = part("filter-bar");
    expect([bar.getAttribute("role"), bar.getAttribute("aria-label")]).toEqual([
      "group",
      "Filters",
    ]);
    expect([search().value, list.searchText, search().placeholder]).toEqual(["b", "b", "Search"]);
    const toggle = screen.getByRole("button", { name: "Organic", exact: true }).element();
    expect(toggle.getAttribute("aria-pressed")).toBe("true");
    expect(chips()).toEqual(["price is at least 5", "category is one of cheese, wine"]);
    expect(part("filter-bar.chips").getAttribute("aria-label")).toBe("Active filters");
    expect(part("filter-bar.count").textContent.trim()).toBe("2");
    expect(marked("extra").closest('[data-ui="filter-bar.extra"]')).toBeInstanceOf(HTMLElement);
  });

  it("shows what was set from outside, and a group it cannot edit as a chip that only goes", async () => {
    const { list } = await show();
    expect(parts("filter-bar.chips")).toHaveLength(0);
    list.where = { and: [{ price: { lt: 9 } }, { or: [{ organic: { eq: true } }] }] };
    await expect.poll(chips).toEqual(["price is less than 9", "Custom filter"]);
    expect([chip(0).tagName, chip(1).tagName]).toEqual(["BUTTON", "SPAN"]);
    removeOf(1).click();
    await expect.poll(chips).toEqual(["price is less than 9"]);
    expect(list.where).toEqual({ price: { lt: 9 } });
  });

  it("is told its words and its size by the config around it", async () => {
    await show({
      options: { initialValue: { where: held } },
      config: {
        labels: { filterBar: { add: "Filtrer", operators: { gte: "er mindst" } } },
        defaults: { FilterBar: { size: "sm" } },
      },
    });
    expect(add().textContent).toContain("Filtrer");
    expect(chips().at(0)).toBe("price er mindst 5");
    expect([part("filter-bar").dataset.size, add().dataset.size]).toEqual(["sm", "sm"]);
  });
});

describe("FilterBar, its presets and its search", () => {
  it("sets a preset from its toggle and from its select, and shows one that was set elsewhere", async () => {
    const { list, reasons } = await show({ options: { presets: [archived, kind] } });
    const toggle = screen.getByRole("button", { name: "Show archived", exact: true });
    await toggle.click();
    expect(list.presetState).toEqual({ archived: true, kind: "all" });
    const select = part("select.trigger", parts("filter-bar.preset").at(1));
    expect(part("field.label", parts("filter-bar.preset").at(1)).textContent.trim()).toBe("Kind");
    select.click();
    await screen.getByRole("option", { name: "wine", exact: true }).click();
    expect(list.where).toEqual({ category: { eq: "wine" } });
    list.setPreset("archived", false);
    await expect.element(toggle).toHaveAttribute("aria-pressed", "false");
    expect(reasons()).toEqual(["preset", "preset", "preset"]);
  });

  it("has the state's search in a field with a hidden label, and the same text as a field elsewhere", async () => {
    const { list } = await show({ outside: true, options: { searchDebounce: 0 } });
    expect(part("filter-bar.search").querySelector("[data-label-placement]")).toHaveProperty(
      "dataset.labelPlacement",
      "hidden",
    );
    await userEvent.fill(search(), "bri");
    await expect.poll(() => list.searchText).toBe("bri");
    await expect.poll(() => (marked("outside") as HTMLInputElement).value).toBe("bri");
  });

  it("leaves the search out when it is told to, and has none for a state without search fields", async () => {
    await show({ bar: { search: false } });
    expect(parts("filter-bar.search")).toHaveLength(0);
    cleanup();
    await show({ options: { searchFields: [] } });
    expect(parts("filter-bar.search")).toHaveLength(0);
  });
});

describe("FilterBar, clearing and taking away", () => {
  it("clears back to the filter the view started with in one change, and gives the focus to Add", async () => {
    const start: WhereInput<ProductFields> = { category: { eq: "wine" } };
    const { list, reasons } = await show({ options: { initialValue: { where: start } } });
    expect([parts("filter-bar.clear"), "filtered" in part("filter-bar").dataset]).toEqual([
      [],
      false,
    ]);
    list.addCondition({ field: "price", operator: "gt", value: 3 });
    await expect.poll(chips).toHaveLength(2);
    expect("filtered" in part("filter-bar").dataset).toBe(true);
    await press("Clear filters");
    expect(list.where).toEqual(start);
    expect([chips(), parts("filter-bar.clear")]).toEqual([["category is wine"], []]);
    expect(reasons()).toEqual(["condition", "clear"]);
    await expect.poll(focused).toBe(add());
  });

  it("takes a chip away by its button and by a key, and hands the focus to the next, the one before, then Add", async () => {
    const { list } = await show({
      options: { initialValue: { where: { and: [...both, { organic: { eq: true } }] } } },
    });
    chip(1).focus();
    await userEvent.keyboard("{Delete}");
    await expect.poll(chips).toEqual(["price is at least 5", "organic is Yes"]);
    await expect.poll(focused).toBe(chip(1));
    removeOf(1).click();
    await expect.poll(focused).toBe(chip(0));
    await userEvent.keyboard("{Backspace}");
    await expect.poll(focused).toBe(add());
    expect([list.where, parts("filter-bar.count")]).toEqual([undefined, []]);
  });
});

describe("FilterBar, what it offers", () => {
  it("has no button to add with where there is no field to filter by", async () => {
    await show({ bar: { fields: [] } });
    expect(parts("filter-bar.add")).toHaveLength(0);
  });

  it("is disabled as a whole: nothing to press in a chip, and no editor left open", async () => {
    const { rendered } = await show({ options: { initialValue: { where: held } } });
    await open(add());
    await rendered.rerender({ bar: { disabled: true } });
    await expect.poll(editor).toBeNull();
    expect([search().disabled, (add() as HTMLButtonElement).disabled]).toEqual([true, true]);
    expect([chip(0).tagName, (removeOf(0) as HTMLButtonElement).disabled]).toEqual(["SPAN", true]);
  });
});
