import { describe, expect, it } from "vitest";
import { assign, ownerOf } from "./issues.js";
import { isEmpty, kindOf, leavesOf, mergeOver, readAt, sameValue, writeAt } from "./values.js";

describe("values by path", () => {
  it("reads through objects and lists, and gives nothing for what is not there", () => {
    const order = { customer: { name: "Ada" }, lines: [{ sku: "a" }, { sku: "b" }] };
    expect(readAt(order, "customer.name")).toBe("Ada");
    expect(readAt(order, "lines.1.sku")).toBe("b");
    expect(readAt(order, "lines.4.sku")).toBeUndefined();
    expect(readAt(order, "customer.name.first")).toBeUndefined();
    expect(readAt(null, "customer")).toBeUndefined();
  });

  it("writes, and makes the objects and the lists on the way", () => {
    const order: Record<string, unknown> = {};
    writeAt(order, "customer.name", "Ada");
    writeAt(order, "lines.0.sku", "a");
    writeAt(order, "lines.1.sku", "b");
    expect(order).toEqual({ customer: { name: "Ada" }, lines: [{ sku: "a" }, { sku: "b" }] });
    expect(Array.isArray(order.lines)).toBe(true);
  });

  it("refuses the paths that reach what every object shares", () => {
    const order: Record<string, unknown> = {};
    writeAt(order, "__proto__.polluted", true);
    writeAt(order, "constructor.prototype.polluted", true);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(readAt(order, "__proto__")).toBeUndefined();
    expect(mergeOver({}, JSON.parse('{"__proto__":{"polluted":true}}'))).toEqual({});
  });
});

describe("values that are compared and laid over each other", () => {
  it("takes every way of holding nothing for one value, and lists by their entries", () => {
    expect([undefined, null, "", false, []].every((value) => isEmpty(value))).toBe(true);
    expect([0, "a", true, [""]].some((value) => isEmpty(value))).toBe(false);
    expect(sameValue("", null)).toBe(true);
    expect(sameValue([], null)).toBe(true);
    expect(sameValue(0, null)).toBe(false);
    expect(sameValue(["a", "b"], ["a", "b"])).toBe(true);
    expect(sameValue(["a", "b"], ["b", "a"])).toBe(false);
  });

  it("lays values over others key by key, and a list as a whole", () => {
    const base = { customer: { name: "Ada", city: "London" }, tags: ["a", "b"] };
    const over = { customer: { name: "Grace", city: undefined }, tags: ["c"] };
    expect(mergeOver(base, over)).toEqual({
      customer: { name: "Grace", city: "London" },
      tags: ["c"],
    });
    expect(leavesOf(over)).toEqual([
      ["customer.name", "Grace"],
      ["tags", ["c"]],
    ]);
  });

  it("tells the kind of a value nothing is wired to", () => {
    expect([
      kindOf("a"),
      kindOf(1),
      kindOf(true),
      kindOf(["a"]),
      kindOf([1]),
      kindOf(null),
    ]).toEqual(["string", "number", "boolean", "string-list", "number-list", "string"]);
  });
});

describe("whose an issue is", () => {
  const mounted = new Set(["tags", "customer.name", "lines.0.sku"]);

  it("is the field at its path, or the one whose path it lies under", () => {
    expect(ownerOf("customer.name", mounted)).toBe("customer.name");
    expect(ownerOf("tags.2", mounted)).toBe("tags");
    expect(ownerOf("lines.0.sku.code", mounted)).toBe("lines.0.sku");
    expect(ownerOf("lines.1.sku", mounted)).toBeNull();
    expect(ownerOf("customer", mounted)).toBeNull();
    expect(ownerOf(null, mounted)).toBeNull();
  });

  it("leaves the form what no field in the page takes", () => {
    const issues = [
      { path: "tags.2", message: "Too long" },
      { path: null, message: "Closed" },
      { path: "tags", message: "Too many" },
      { path: "plan", message: "Not on offer" },
    ];
    const { fields, form } = assign(issues, mounted);
    expect(fields.get("tags")?.map((issue) => issue.message)).toEqual(["Too long", "Too many"]);
    expect(form.map((issue) => issue.message)).toEqual(["Closed", "Not on offer"]);
  });
});
