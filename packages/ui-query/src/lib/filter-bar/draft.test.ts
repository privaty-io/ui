import { defineQuery, field } from "@privaty/query";
import { describe, expect, it } from "vitest";
import { filterBarLabels } from "../config.js";
import { made, type Made } from "../state/products.fixture.js";
import type { AnyQueryStateOptions } from "../state/types.js";
import { Draft } from "./draft.svelte.js";

// The condition an editor is writing, against a real state: what it starts with, what stays
// as the field and the operator change, and what applying writes.

function editing(index: number | null = null, options: Partial<AnyQueryStateOptions> = {}) {
  const page: Made = made(options);
  const draft = new Draft({
    queryState: () => page.state,
    index: () => index,
    fields: () => ["name", "price", "category", "addedOn", "organic"],
    labels: () => filterBarLabels,
    locale: () => "en",
  });
  const where = (): unknown => page.state.where;
  return { draft, where, changes: page.changes };
}

const held = { where: { and: [{ price: { gte: 5 } }, { category: { eq: "wine" } }] } };

describe("the draft of a new condition", () => {
  it("starts with the first field offered and the first operator it grants", () => {
    const { draft } = editing();
    expect([draft.field, draft.operator, draft.control, draft.value]).toEqual([
      "name",
      "contains",
      "text",
      "",
    ]);
  });

  it("is added after the conditions there are, as one change", () => {
    const { draft, where, changes } = editing(null, { initialValue: held });
    draft.write("bri");
    expect(draft.apply()).toBe(true);
    expect(where()).toEqual({ and: [...held.where.and, { name: { contains: "bri" } }] });
    expect(changes.map(([reason]) => reason)).toEqual(["condition"]);
  });

  it("writes a flag as it is, and the tags of a number field as numbers", () => {
    const flag = editing();
    flag.draft.setField("price");
    flag.draft.setOperator("isNull");
    expect([flag.draft.control, flag.draft.apply(), flag.where()]).toEqual([
      "none",
      true,
      { price: { isNull: true } },
    ]);
    const list = editing();
    list.draft.setField("price");
    list.draft.setOperator("in");
    list.draft.write(["7", "1.5"]);
    expect([list.draft.apply(), list.where()]).toEqual([true, { price: { in: [7, 1.5] } }]);
  });
});

describe("the draft of a condition that stands in the filter", () => {
  it("starts with what the chip holds, and replaces it in its place", () => {
    const { draft, where, changes } = editing(0, { initialValue: held });
    expect([draft.field, draft.operator, draft.value]).toEqual(["price", "gte", 5]);
    draft.setOperator("lt");
    draft.write(9);
    expect(draft.apply()).toBe(true);
    expect(where()).toEqual({ and: [{ price: { lt: 9 } }, { category: { eq: "wine" } }] });
    expect(changes).toHaveLength(1);
  });
});

describe("a draft whose field or operator changes", () => {
  it("keeps the operator where the new field grants it, and takes its first where not", () => {
    const { draft } = editing();
    draft.setOperator("eq");
    draft.setField("price");
    const kept = draft.operator;
    draft.setOperator("gte");
    draft.setField("organic");
    expect([kept, draft.operator]).toEqual(["eq", "eq"]);
  });

  it("keeps the value while the control is the same kind, and empties it otherwise", () => {
    const { draft } = editing();
    draft.write("bri");
    draft.setOperator("startsWith");
    const same = draft.value;
    draft.setOperator("in");
    const list = draft.value;
    draft.setField("price");
    expect([same, list, draft.control, draft.value]).toEqual(["bri", [], "tags", []]);
  });

  it("lets go of a message as anything is changed", () => {
    const { draft } = editing();
    draft.apply();
    const said = draft.message;
    draft.write("b");
    expect([said, draft.message]).toEqual(["Enter a value", null]);
  });
});

describe("a draft that is refused", () => {
  it("writes nothing for a value left empty, and says so itself", () => {
    const { draft, where, changes } = editing();
    draft.write("   ");
    expect([draft.apply(), draft.message, where(), changes]).toEqual([
      false,
      "Enter a value",
      undefined,
      [],
    ]);
  });

  it("writes nothing for what the engine refuses, and says what the labels say of the issue", () => {
    const definition = defineQuery({ name: field({ kind: "string" }) }, { maxStringLength: 3 });
    const { draft, where, changes } = editing(null, { definition });
    draft.write("Brie");
    expect([draft.apply(), draft.message, where(), changes]).toEqual([
      false,
      "Not a valid value",
      undefined,
      [],
    ]);
  });
});
