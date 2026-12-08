import { afterEach, describe, expect, it, vi } from "vitest";
import { page as browser, userEvent } from "vitest/browser";
import { cleanup } from "vitest-browser-svelte";
import { kind } from "../state/products.fixture.js";
import { part, parts } from "../testing/page.fixture.js";
import {
  add,
  chips,
  choose,
  chosen,
  editor,
  focused,
  open,
  press,
  show,
  valueInput,
  written,
} from "./bar-page.fixture.js";

// What Enter does in the editor, what the bar is told about its fields and its labels, and
// the editor on a screen as narrow as a phone's.

afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
  await browser.viewport(1000, 700);
});

interface Typed {
  field: string;
  operator: string;
  keys: string;
  /** What stands in the bar before the last Enter. */
  before: string[];
  chip: string;
}

const typed: Typed[] = [
  { field: "name", operator: "starts with", keys: "Br", before: [], chip: "name starts with Br" },
  { field: "price", operator: "is at least", keys: "7", before: [], chip: "price is at least 7" },
  {
    field: "addedOn",
    operator: "is before",
    keys: "01032026",
    before: [],
    chip: "addedOn is before 01/03/2026",
  },
  // The first Enter makes a tag of what was typed, and the second, in an empty input, applies.
  {
    field: "name",
    operator: "is one of",
    keys: "Brie{Enter}",
    before: [],
    chip: "name is one of Brie",
  },
];

const placements = (root: ParentNode): (string | undefined)[] =>
  [...root.querySelectorAll<HTMLElement>("[data-label-placement]")].map(
    (field) => field.dataset.labelPlacement,
  );
const sheets = (): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>('[data-presentation="sheet"]:popover-open'),
];

describe("FilterBar, Enter in the editor", () => {
  it.for(typed)("applies from the value of $field $operator, and submits no form", async (row) => {
    const onsubmit = vi.fn<() => void>();
    await show({ onsubmit, config: { locale: "en-GB" } });
    await open(add());
    await choose("editor-field", row.field);
    await choose("editor-operator", row.operator);
    const target =
      part("filter-bar.editor-value").querySelector<HTMLElement>("[data-segment]") ?? valueInput();
    await userEvent.click(target);
    await userEvent.keyboard(row.keys);
    expect([editor() === null, chips()]).toEqual([false, row.before]);
    await userEvent.keyboard("{Enter}");
    await expect.poll(chips).toEqual([row.chip]);
    expect([editor(), onsubmit.mock.calls]).toEqual([null, []]);
  });

  it("is the chooser's own key in a chooser, and Escape closes the chooser before the editor", async () => {
    const onsubmit = vi.fn<() => void>();
    const { reasons } = await show({ onsubmit });
    const panel = await open(add());
    await choose("editor-field", "category");
    const trigger = part("select.trigger", part("filter-bar.editor-value"));
    trigger.focus();
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => trigger.getAttribute("aria-expanded")).toBe("true");
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => trigger.getAttribute("aria-expanded")).toBe("false");
    expect(editor()).toBe(panel);
    await userEvent.keyboard("{Escape}");
    await expect.poll(editor).toBeNull();
    expect([reasons(), onsubmit.mock.calls]).toEqual([[], []]);
  });

  it("writes the search at once from the search field, and submits no form", async () => {
    const onsubmit = vi.fn<() => void>();
    const { list } = await show({ onsubmit });
    await userEvent.click(part("search-input.input", part("filter-bar.search")));
    await userEvent.keyboard("bri{Enter}");
    expect([list.searchText, onsubmit.mock.calls]).toEqual(["bri", []]);
  });
});

describe("FilterBar, what it is told of its fields and labels", () => {
  it("names a field and a value as it is told, in the editor and in the chip", async () => {
    await show({
      bar: {
        fields: ["category", "price"],
        fieldLabels: { category: "Kind" },
        formatValue: (field, value) =>
          field === "category" ? String(value).toUpperCase() : undefined,
      },
    });
    const panel = await open(add());
    expect([chosen("editor-field"), chosen("editor-operator")]).toEqual(["Kind", "is"]);
    const value = part("filter-bar.editor-value", panel);
    expect(part("field.label", value).textContent.trim()).toBe("Kind");
    await choose("editor-value", "WINE");
    await press("Apply");
    await expect.poll(chips).toEqual(["Kind is WINE"]);
  });

  it("has floating labels and no markers in the editor, and labels where it is told to put them", async () => {
    const { rendered } = await show({ options: { presets: [kind] } });
    let panel = await open(add());
    expect(placements(panel)).toEqual(["floating", "floating", "floating"]);
    expect(parts("field.marker", panel)).toHaveLength(0);
    await userEvent.keyboard("{Escape}");
    await expect.poll(editor).toBeNull();
    await rendered.rerender({ bar: { editorLabelPlacement: "top" } });
    panel = await open(add());
    expect(placements(panel)).toEqual(["top", "top", "top"]);
    const value = part("filter-bar.editor-value", panel);
    expect(part("field.label", value).textContent.trim()).toBe("Value");
    // The bar's own controls are not the editor's.
    expect(placements(part("filter-bar")).slice(0, 2)).toEqual(["hidden", "start"]);
  });
});

describe("FilterBar on metadata", () => {
  it("works from metadata that came as data as it does from a definition", async () => {
    await show({ sent: true });
    await open(add());
    await choose("editor-field", "category");
    await choose("editor-operator", "is one of");
    expect(parts("multi-select.trigger")).toHaveLength(1);
    await choose("editor-operator", "is");
    await choose("editor-value", "wine");
    await press("Apply");
    await expect.poll(chips).toEqual(["category is wine"]);
    expect(written()).toMatchObject({ where: { category: { eq: "wine" } } });
  });
});

describe("FilterBar on a screen as narrow as a phone's", () => {
  it("opens the editor as a sheet that starts in no text field, and a select inside it as a sheet above", async () => {
    await browser.viewport(400, 700);
    await show();
    const panel = await open(add());
    expect(panel.dataset.presentation).toBe("sheet");
    expect(focused()).not.toBe(valueInput());
    expect(panel.contains(focused())).toBe(true);
    await userEvent.click(part("select.trigger", part("filter-bar.editor-field")));
    await expect.poll(() => sheets().length).toBe(2);
    const above = sheets().find((sheet) => sheet !== panel);
    expect(above?.querySelector('[role="listbox"]')).toBeInstanceOf(HTMLElement);
  });
});
