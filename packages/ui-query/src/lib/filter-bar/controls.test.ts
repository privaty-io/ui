import type { OperatorName } from "@privaty/query";
import { describe, expect, it } from "vitest";
import { productMetadata, productQuery } from "../state/products.fixture.js";
import {
  blank,
  controlOf,
  empty,
  fieldOf,
  kept,
  numberIn,
  offered,
  operandOf,
  shown,
  type ControlKind,
} from "./controls.js";

// Which control an operand gets and what it holds, worked out of the engine's metadata alone.

const facts = (name: string) => fieldOf(productQuery, name);

describe("the fields an editor offers", () => {
  it("are those that can be filtered by, in the order of the definition", () => {
    expect(offered(productQuery)).toEqual([
      "name",
      "price",
      "category",
      "addedOn",
      "organic",
      "archived",
    ]);
  });

  it("are the ones asked for, in that order, without a name the definition does not have", () => {
    expect(offered(productQuery, ["price", "nothing", "name"])).toEqual(["price", "name"]);
  });

  it("leave out a field that grants no operator, in metadata that came as data as well", () => {
    const fields = {
      ...productMetadata.fields,
      price: { kind: "number" as const, operators: [], sortable: true },
    };
    expect(offered({ ...productMetadata, fields })).not.toContain("price");
  });
});

describe("the control for an operand", () => {
  const rows: [field: string, operator: OperatorName, control: ControlKind][] = [
    ["price", "isNull", "none"],
    ["name", "contains", "text"],
    ["category", "eq", "choice"],
    ["name", "eq", "text"],
    ["price", "gte", "number"],
    ["organic", "eq", "boolean"],
    ["addedOn", "lt", "date"],
    ["category", "in", "choices"],
    ["name", "in", "tags"],
  ];

  it.for(rows)("of %s %s is %s", ([field, operator, control]) => {
    expect(controlOf(facts(field), operator)).toBe(control);
    expect(controlOf(fieldOf(productMetadata, field), operator)).toBe(control);
  });

  it("is none for an operator the field does not grant, and for no field", () => {
    expect([controlOf(facts("organic"), "contains"), controlOf(undefined, "eq")]).toEqual([
      "none",
      "none",
    ]);
  });
});

describe("what a control holds", () => {
  it("is blank until something is entered, and never for a flag", () => {
    const kinds: ControlKind[] = ["text", "number", "boolean", "date", "choice", "choices", "tags"];
    expect(kinds.map((kind) => blank(kind, empty(kind)))).toEqual(kinds.map(() => true));
    expect([empty("none"), blank("none", empty("none"))]).toEqual([true, false]);
  });

  it("is blank for spaces alone, and not for a zero or a no", () => {
    expect([blank("text", "  "), blank("number", 0), blank("boolean", false)]).toEqual([
      true,
      false,
      false,
    ]);
  });

  it("shows an operand of the filter, without what the control cannot hold", () => {
    expect([
      shown("text", facts("name"), "bri", "en"),
      shown("number", facts("price"), "7", "en"),
      shown("choice", facts("category"), "wine", "en"),
      shown("choice", facts("category"), "tea", "en"),
      shown("choices", facts("category"), ["wine", "tea", "bread"], "en"),
      shown("tags", facts("price"), [1.5, 20], "da"),
    ]).toEqual(["bri", null, "wine", null, ["wine", "bread"], ["1,5", "20"]]);
  });

  it("stays as the control stays the same kind, and is emptied as it becomes another", () => {
    expect([
      kept("text", "text", "bri", facts("name"), "en"),
      kept("text", "tags", "bri", facts("name"), "en"),
      kept("choice", "choice", "wine", facts("organic"), "en"),
      kept("number", "none", 3, facts("price"), "en"),
    ]).toEqual(["bri", [], null, true]);
  });
});

describe("the operand a draft stands for", () => {
  it("is what the control holds, and for tags what each stands for in its field", () => {
    expect([
      operandOf("number", facts("price"), 7, "en"),
      operandOf("tags", facts("name"), ["Brie", "7"], "en"),
      operandOf("tags", facts("price"), ["1,5", "20"], "da"),
      operandOf("tags", facts("organic"), ["true", "false", "maybe"], "en"),
    ]).toEqual([7, ["Brie", "7"], [1.5, 20], [true, false, "maybe"]]);
  });

  it("leaves a tag that is no number as text, for the engine to refuse", () => {
    expect(operandOf("tags", facts("price"), ["7", "seven"], "en")).toEqual([7, "seven"]);
    expect([numberIn("1.5", "en"), numberIn("1,5", "da"), numberIn("x", "en")]).toEqual([
      1.5,
      1.5,
      null,
    ]);
  });
});
