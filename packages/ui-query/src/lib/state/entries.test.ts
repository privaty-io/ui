import type { AnyWhereInput, Condition } from "@privaty/query";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  archived,
  kind,
  made,
  organic,
  productMetadata,
  said,
  warnings,
} from "./products.fixture.js";

afterEach(() => {
  vi.restoreAllMocks();
});

const cheap: Condition = { field: "price", operator: "lt", value: 9 };
const dear: Condition = { field: "price", operator: "gte", value: 5 };
const chip = (condition: Condition): unknown => ({ kind: "condition", condition });
const group: AnyWhereInput = {
  or: [{ category: { eq: "wine" } }, { not: { organic: { eq: true } } }],
};
const search = (text: string): AnyWhereInput => ({ or: [{ name: { contains: text } }] });

describe("the filter as entries", () => {
  it("adds a condition after those there are, each a node of its own", () => {
    const { state, changes } = made();
    expect(state.addCondition(cheap)).toEqual([]);
    expect(state.addCondition(dear)).toEqual([]);
    expect(state.entries).toEqual([chip(cheap), chip(dear)]);
    expect(state.where).toEqual({ and: [{ price: { lt: 9 } }, { price: { gte: 5 } }] });
    expect(changes.map(([reason]) => reason)).toEqual(["condition", "condition"]);
  });

  it("replaces and removes the entry at a place, and leaves the others where they are", () => {
    const { state } = made({ initialValue: { where: { and: [{ price: { lt: 9 } }, group] } } });
    const named: Condition = { field: "name", operator: "startsWith", value: "Br" };
    expect(state.replaceCondition(0, named)).toEqual([]);
    expect(state.entries).toEqual([chip(named), { kind: "custom", where: group }]);
    state.addCondition(dear);
    state.removeEntry(0);
    expect(state.where).toEqual({ and: [group, { price: { gte: 5 } }] });
    state.removeEntry(0);
    expect(state.where).toEqual({ price: { gte: 5 } });
  });

  it("writes nothing for a condition the definition refuses, and gives the issues", () => {
    const { state, changes } = made({ initialValue: { where: { price: { lt: 9 } } } });
    const refused: Condition[] = [
      { field: "shelf", operator: "eq", value: 1 },
      { field: "price", operator: "contains", value: "9" },
      { field: "price", operator: "lt", value: "nine" },
    ];
    expect(refused.map((condition) => state.addCondition(condition).at(0)?.code)).toEqual([
      "unknown-field",
      "operator-not-granted",
      "invalid-value",
    ]);
    expect(state.replaceCondition(0, { ...cheap, value: [] }).at(0)?.code).toBe("invalid-value");
    expect([state.entries, changes]).toEqual([[chip(cheap)], []]);
  });
});

describe("an entry that cannot be written", () => {
  it("says so of a place there is no entry at", () => {
    const spy = warnings();
    const { state, changes } = made({ initialValue: { where: { price: { lt: 9 } } } });
    state.removeEntry(1);
    expect(state.replaceCondition(-1, dear)).toEqual([]);
    expect([changes, spy.mock.calls.length]).toEqual([[], 2]);
  });

  it("refuses a condition too many, by the definition's limit", () => {
    const { limits } = productMetadata;
    const definition = { ...productMetadata, limits: { ...limits, maxConditions: 2 } };
    const { state } = made({ definition });
    state.addCondition(cheap);
    state.addCondition(dear);
    expect(state.addCondition(cheap).at(0)?.code).toBe("too-many-conditions");
    expect(state.entries).toHaveLength(2);
  });
});

describe("a filter from elsewhere", () => {
  it("is read into conditions, the search, presets and what is none of them", () => {
    const { state } = made({ presets: [organic], searchFields: ["name"] });
    state.where = {
      and: [{ organic: { eq: true } }, search("brie"), { price: { lt: 9 } }, group, search("brie")],
    };
    expect([state.searchText, state.presetState]).toEqual(["brie", { organic: true }]);
    expect(state.entries).toEqual([
      chip(cheap),
      { kind: "custom", where: group },
      { kind: "custom", where: search("brie") },
    ]);
  });

  it("takes no group for the search that holds anything but the search", () => {
    const { state } = made({ searchFields: ["name"] });
    const twice = { or: [{ name: { contains: "brie" } }, { name: { contains: "brie" } }] };
    const more = { or: [{ name: { contains: "brie" } }, { category: { eq: "wine" } }] };
    state.where = { and: [twice, more] };
    expect([state.searchText, state.entries.map((entry) => entry.kind)]).toEqual([
      "",
      ["custom", "custom"],
    ]);
  });

  it("has an entry for each condition of a node that holds several", () => {
    const { state } = made({
      initialValue: { where: { name: { contains: "b" }, price: { lt: 9, gte: 5 } } },
    });
    expect(state.entries).toEqual([
      chip({ field: "name", operator: "contains", value: "b" }),
      chip(cheap),
      chip(dear),
    ]);
    state.removeEntry(1);
    expect(state.where).toEqual({ and: [{ name: { contains: "b" } }, { price: { gte: 5 } }] });
  });

  it("keeps a group it cannot show through a write, as the one entry too", () => {
    const list = { and: [group, { price: { lt: 9 } }] };
    const { state } = made({ initialValue: { where: { and: [list, { price: { gte: 5 } }] } } });
    expect(state.entries).toEqual([{ kind: "custom", where: list }, chip(dear)]);
    state.removeEntry(1);
    expect(state.where).toEqual({ and: [list] });
    expect(state.entries).toEqual([{ kind: "custom", where: list }]);
    state.addCondition(dear);
    expect(state.where).toEqual({ and: [list, { price: { gte: 5 } }] });
  });
});

describe("the quick search", () => {
  it("is written as a list of alternatives, for one field as for several", () => {
    const one = made({ searchFields: ["name"] });
    one.state.searchText = "  brie ";
    expect([one.state.where, one.state.searchText]).toEqual([search("brie"), "brie"]);
    const two = made({
      searchFields: ["name", "category"],
      definition: one.state.setup.definition,
    });
    expect(two.state.searchFields).toEqual(["name"]);
  });

  it("takes the place of the search there is, and leaves the filter where it is emptied", () => {
    const { state, changes } = made({ searchFields: ["name"] });
    state.addCondition(cheap);
    state.searchText = "brie";
    state.addCondition(dear);
    state.searchText = "camembert";
    expect(state.where).toEqual({
      and: [{ price: { lt: 9 } }, search("camembert"), { price: { gte: 5 } }],
    });
    state.searchText = " ";
    expect([state.searchText, state.entries]).toEqual(["", [chip(cheap), chip(dear)]]);
    expect(changes.map(([reason]) => reason)).toEqual([
      "condition",
      "set",
      "condition",
      "set",
      "set",
    ]);
  });
});

describe("the quick search beside the chips", () => {
  it("is no chip, and a condition that looks for a text in a search field is one", () => {
    const { state } = made({ searchFields: ["name"] });
    const named: Condition = { field: "name", operator: "contains", value: "brie" };
    state.addCondition(named);
    expect([state.searchText, state.entries]).toEqual(["", [chip(named)]]);
    state.searchText = "brie";
    expect([state.searchText, state.entries]).toEqual(["brie", [chip(named)]]);
    expect(state.where).toEqual({ and: [{ name: { contains: "brie" } }, search("brie")] });
  });

  it("leaves out a field that cannot be searched in, and says so; with none, there is no search", () => {
    const spy = warnings();
    const { state, changes } = made({ searchFields: ["name", "price", "shelf"] });
    expect(state.searchFields).toEqual(["name"]);
    expect(spy.mock.calls).toHaveLength(2);
    spy.mockClear();
    const none = made();
    none.state.searchText = "brie";
    expect([none.changes, changes]).toEqual([[], []]);
    said(spy, /there are no search fields/u);
  });
});

describe("filtered, and clear", () => {
  it("is measured against the filter the view started with", () => {
    const { state } = made({
      initialValue: { where: { price: { lt: 9 }, name: { contains: "b" } } },
    });
    expect(state.filtered).toBe(false);
    state.addCondition(dear);
    expect(state.filtered).toBe(true);
    state.removeEntry(2);
    expect([state.filtered, state.entries.length]).toEqual([false, 2]);
  });

  it("goes by what the filter holds, in whatever order", () => {
    const { state } = made({ presets: [archived, { ...kind, initial: "wine" }] });
    const started = state.where;
    state.setPreset("archived", true);
    state.setPreset("archived", false);
    expect(state.where).toEqual({
      and: [{ category: { eq: "wine" } }, { archived: { eq: false } }],
    });
    expect([state.filtered, state.where === started]).toEqual([false, false]);
  });
});

describe("clear", () => {
  it("returns the filter in one change, and keeps the order and the page size", () => {
    const { state, changes } = made({
      initialValue: { where: { price: { lt: 9 } } },
      presets: [organic],
      searchFields: ["name"],
      pageSize: 10,
    });
    state.orderBy = [{ field: "name" }];
    state.pageSize = 50;
    state.addCondition(dear);
    state.searchText = "brie";
    state.setPreset("organic", true);
    state.page = 2;
    const before = changes.length;
    state.clear();
    expect(state.value).toEqual({
      where: { price: { lt: 9 } },
      orderBy: [{ field: "name" }],
      limit: 50,
    });
    expect([state.filtered, state.searchText, state.presetState.organic]).toEqual([
      false,
      "",
      false,
    ]);
    expect(changes.slice(before).map(([reason]) => reason)).toEqual(["clear"]);
    state.page = 2;
    state.clear();
    expect(state.page).toBe(2);
  });
});
