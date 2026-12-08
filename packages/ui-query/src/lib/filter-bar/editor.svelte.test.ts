import type { QueryInput, WhereInput } from "@privaty/query";
import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { cleanup } from "vitest-browser-svelte";
import type { ProductFields } from "../state/products.fixture.js";
import { part, parts } from "../testing/page.fixture.js";
import {
  add,
  chip,
  chips,
  choose,
  chosen,
  editor,
  focused,
  open,
  press,
  show,
  valueInput,
} from "./bar-page.fixture.js";

// The editor of one condition: what it starts with, what applying writes and where the focus
// is afterwards.

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const held: WhereInput<ProductFields> = {
  and: [{ price: { gte: 5 } }, { category: { eq: "wine" } }],
};
const title = (panel: HTMLElement): string => part("popover.title", panel).textContent.trim();

describe("FilterBar, adding a condition", () => {
  it("starts with the first field and its first operator, in the value, and applies with Enter", async () => {
    const { list, reasons } = await show();
    const panel = await open(add());
    expect([title(panel), panel.getAttribute("role")]).toEqual(["Add filter", "dialog"]);
    expect([chosen("editor-field"), chosen("editor-operator")]).toEqual(["name", "contains"]);
    expect([add().getAttribute("aria-haspopup"), add().getAttribute("aria-expanded")]).toEqual([
      "dialog",
      "true",
    ]);
    await expect.poll(focused).toBe(valueInput());
    await userEvent.keyboard("bri{Enter}");
    await expect.poll(editor).toBeNull();
    expect([chips(), list.where, reasons()]).toEqual([
      ["name contains bri"],
      { name: { contains: "bri" } },
      ["condition"],
    ]);
    await expect.poll(focused).toBe(add());
  });

  it("says that a value is missing, writes nothing and keeps the focus in the value", async () => {
    const { list, reasons } = await show();
    const panel = await open(add());
    await press("Apply");
    await expect.poll(() => part("field.error", panel).textContent.trim()).toBe("Enter a value");
    expect([valueInput().getAttribute("aria-invalid"), editor(), list.where, reasons()]).toEqual([
      "true",
      panel,
      undefined,
      [],
    ]);
    await expect.poll(focused).toBe(valueInput());
  });
});

describe("FilterBar, a condition beside what is there, and leaving the editor", () => {
  it("adds a second condition on a field after the first, and leaves the order and the page size", async () => {
    const start: QueryInput<ProductFields> = {
      where: { price: { gte: 5 } },
      orderBy: [{ field: "name", direction: "asc" }],
    };
    const { list, reasons } = await show({ options: { initialValue: start, pageSize: 10 } });
    await open(add());
    await choose("editor-field", "price");
    await choose("editor-operator", "is at most");
    await userEvent.fill(valueInput(), "100");
    await userEvent.keyboard("{Enter}");
    await expect.poll(chips).toEqual(["price is at least 5", "price is at most 100"]);
    expect(list.where).toEqual({ and: [{ price: { gte: 5 } }, { price: { lte: 100 } }] });
    expect([list.orderBy, list.pageSize, reasons()]).toEqual([start.orderBy, 10, ["condition"]]);
  });

  const ways: [name: string, leave: () => Promise<void>][] = [
    ["Cancel", () => press("Cancel")],
    ["Escape", () => userEvent.keyboard("{Escape}")],
    ["a press outside", () => userEvent.click(document.body, { position: { x: 5, y: 600 } })],
  ];

  it.for(ways)(
    "closes for %s without writing, and starts anew the next time",
    async ([, leave]) => {
      const { reasons } = await show();
      await open(add());
      await userEvent.fill(valueInput(), "zzz");
      await leave();
      await expect.poll(editor).toBeNull();
      await open(add());
      expect([valueInput().value, chips(), reasons()]).toEqual(["", [], []]);
    },
  );
});

describe("FilterBar, editing a chip", () => {
  it("opens on the chip's condition and puts what is applied in its place", async () => {
    const { list, reasons } = await show({ options: { initialValue: { where: held } } });
    const panel = await open(chip(0));
    expect([title(panel), chip(0).getAttribute("aria-expanded")]).toEqual(["Edit filter", "true"]);
    expect([chosen("editor-field"), chosen("editor-operator"), valueInput().value]).toEqual([
      "price",
      "is at least",
      "5",
    ]);
    await expect.poll(focused).toBe(part("select.trigger", part("filter-bar.editor-field")));
    await choose("editor-operator", "is less than");
    await press("Apply");
    await expect.poll(editor).toBeNull();
    expect(chips()).toEqual(["price is less than 5", "category is wine"]);
    expect([list.where, reasons()]).toEqual([
      { and: [{ price: { lt: 5 } }, { category: { eq: "wine" } }] },
      ["condition"],
    ]);
    await expect.poll(focused).toBe(chip(0));
  });

  it("offers the field of a chip the bar was told to leave out, and the fields it was told of", async () => {
    await show({
      options: { initialValue: { where: held } },
      bar: { fields: ["category", "name"] },
    });
    await open(chip(0));
    await userEvent.click(part("select.trigger", part("filter-bar.editor-field")));
    const offered = [...document.querySelectorAll('[role="option"]')].map((option) =>
      option.textContent.trim(),
    );
    expect(offered).toEqual(["category", "name", "price"]);
  });
});

interface Operand {
  field: string;
  operator: string;
  enter: () => Promise<void>;
  chip: string;
  where: unknown;
}

const segment = (name: string): HTMLElement => {
  const found = parts("segmented-control.segment").find((one) => one.textContent.trim() === name);
  if (!found) throw new Error(`no segment ${name}`);
  return found;
};

// A flag is the whole condition: there is nothing to enter, and no control to enter it in.
function noValue(): Promise<void> {
  expect(parts("filter-bar.editor-value")).toHaveLength(0);
  return Promise.resolve();
}

async function several(): Promise<void> {
  await userEvent.click(part("multi-select.trigger"));
  for (const name of ["cheese", "bread"]) {
    const option = [...document.querySelectorAll<HTMLElement>('[role="option"]')].find(
      (one) => one.textContent.trim() === name,
    );
    option?.click();
  }
  await userEvent.keyboard("{Escape}");
}

const operands: Operand[] = [
  {
    field: "price",
    operator: "is empty",
    enter: noValue,
    chip: "price is empty",
    where: { price: { isNull: true } },
  },
  {
    field: "organic",
    operator: "is",
    enter: () => userEvent.click(segment("Yes")),
    chip: "organic is Yes",
    where: { organic: { eq: true } },
  },
  {
    field: "category",
    operator: "is not",
    enter: () => choose("editor-value", "bread"),
    chip: "category is not bread",
    where: { category: { ne: "bread" } },
  },
  {
    field: "category",
    operator: "is one of",
    enter: several,
    chip: "category is one of cheese, bread",
    where: { category: { in: ["cheese", "bread"] } },
  },
];

describe("FilterBar, the control of an operand", () => {
  it.for(operands)("of $field $operator writes $chip", async (operand) => {
    const { list } = await show();
    await open(add());
    await choose("editor-field", operand.field);
    await choose("editor-operator", operand.operator);
    await operand.enter();
    await press("Apply");
    await expect.poll(chips).toEqual([operand.chip]);
    expect(list.where).toEqual(operand.where);
  });
});
