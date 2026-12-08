import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { defineQuery } from "./definition.js";
import { field } from "./fields.js";
import { describeQuery } from "./metadata.js";
import * as operators from "./operators.js";
import { productQuery } from "./testing.fixture.js";

const names = (set: readonly { name: string }[]): string => set.map(({ name }) => name).join(" ");

describe("the operators", () => {
  it("are the fifteen of the wire format's table, in its order, with their shapes", () => {
    expect([...operators.operatorTable.keys()]).toEqual(operators.operatorNames);
    expect(operators.operatorNames.length).toBe(15);
    expect(operators.wireFormatVersion).toBe(1);
    const constants = [operators.eq, operators.isIn, operators.contains, operators.isNull];
    expect(constants.map(({ name, shape }) => `${name} ${shape}`)).toEqual([
      "eq value",
      "in list",
      "contains text",
      "isNull flag",
    ]);
    expect(Object.keys(operators.like)).toEqual(["name", "shape"]);
  });

  it.for([
    ["equality", operators.equality, "eq ne"],
    ["comparison", operators.comparison, "gt gte lt lte"],
    ["membership", operators.membership, "in notIn"],
    ["text", operators.text, "contains startsWith endsWith"],
    ["pattern", operators.pattern, "like ilike"],
    ["nullable", operators.nullable, "isNull isNotNull"],
    ["scalar", operators.scalar, "eq ne in notIn"],
    ["stringOperators", operators.stringOperators, "contains startsWith endsWith eq ne in notIn"],
    ["numberOperators", operators.numberOperators, "eq ne gt gte lt lte in notIn"],
    ["dateOperators", operators.dateOperators, "eq ne gt gte lt lte"],
    ["booleanOperators", operators.booleanOperators, "eq ne"],
  ] as const)("%s holds its operators in their order", ([, set, expected]) => {
    expect(names(set)).toBe(expected);
    expect(Object.isFrozen(set)).toBe(true);
  });
});

const refused = [
  [
    "an operator its kind cannot grant",
    { kind: "number", operators: [operators.contains] },
    /cannot grant "contains"/u,
  ],
  [
    "a comparison on a truth value",
    { kind: "boolean", operators: [operators.gt] },
    /cannot grant "gt"/u,
  ],
  [
    "an operator twice",
    { kind: "string", operators: [operators.eq, operators.eq] },
    /granted twice/u,
  ],
  [
    "something that is no operator",
    { kind: "string", operators: [{ name: "near", shape: "value" }] },
    /no operator/u,
  ],
  [
    "an operator with another shape",
    { kind: "string", operators: [{ name: "eq", shape: "list" }] },
    /shape "value"/u,
  ],
  ["something that is no kind", { kind: "time" }, /no kind/u],
  ["no allowed value", { kind: "string", allowedValues: [] }, /must hold a value/u],
  ["an allowed value twice", { kind: "string", allowedValues: ["a", "a"] }, /twice/u],
  ["an allowed value of another kind", { kind: "number", allowedValues: [1, "2"] }, /entry 1/u],
  [
    "an allowed date that does not exist",
    { kind: "date", allowedValues: ["2026-02-30"] },
    /entry 0/u,
  ],
] as const;

describe("field", () => {
  it.for([
    ["string", operators.stringOperators],
    ["number", operators.numberOperators],
    ["date", operators.dateOperators],
    ["boolean", operators.booleanOperators],
  ] as const)("grants the default set of a %s field that lists none", ([kind, set]) => {
    const made = field({ kind });
    expect(made.operators).toEqual(set);
    expect([made.sortable, made.allowedValues, made.schema]).toEqual([true, undefined, undefined]);
  });

  it("keeps what it was given, and may grant nothing", () => {
    const made = field({ kind: "number", operators: [], sortable: false, allowedValues: [1, 2] });
    expect([made.operators, made.sortable, made.allowedValues]).toEqual([[], false, [1, 2]]);
  });

  it.for(refused)("throws for %s", ([, options, message]) => {
    expect(() => field(options as never)).toThrow(message);
  });

  it("throws for an allowed value its own schema refuses", () => {
    const schema = v.pipe(v.number(), v.minValue(1));
    expect(() => field({ kind: "number", schema, allowedValues: [1, 0] })).toThrow(/entry 1/u);
  });
});

describe("defineQuery", () => {
  const name = field({ kind: "string" });

  it.for(["and", "or", "not", "1st", "_id", "first-name", "na me", "", "a".repeat(65)])(
    'throws for a field named "%s"',
    (bad) => {
      expect(() => defineQuery({ [bad]: name })).toThrow(/is no field name/u);
    },
  );

  it("takes a name of letters, digits and underscores up to 64 characters", () => {
    const fields = { a: name, first_name2: name, [`a${"b".repeat(63)}`]: name, constructor: name };
    expect(Object.keys(defineQuery(fields).fields).length).toBe(4);
  });

  it.for([
    [{ maxLimit: 0 }, /maxLimit/u],
    [{ maxDepth: 1.5 }, /maxDepth/u],
    [{ maxOffset: -1 }, /maxOffset/u],
    [{ maxConditions: Number.NaN }, /maxConditions/u],
    [{ defaultLimit: 20, maxLimit: 10 }, /defaultLimit/u],
  ] as const)("throws for the limits %o", ([limits, message]) => {
    expect(() => defineQuery({ name }, limits)).toThrow(message);
  });

  it("fills in the eight limits, and takes an offset of nothing as the largest", () => {
    expect(defineQuery({ name }, { maxLimit: 20, defaultLimit: 20, maxOffset: 0 }).limits).toEqual({
      maxDepth: 4,
      maxConditions: 50,
      maxListLength: 100,
      maxStringLength: 1000,
      maxLimit: 20,
      defaultLimit: 20,
      maxOffset: 0,
      maxTextLength: 8192,
    });
  });
});

describe("a definition", () => {
  const name = field({ kind: "string" });

  it("names the field that is at fault, a hand-made one too", () => {
    const made = { ...name, operators: [operators.gt, operators.gt] };
    expect(() => defineQuery({ title: made })).toThrow(/field "title".*granted twice/u);
  });

  it("is immutable, with everything in it", () => {
    const fields = Object.values(productQuery.fields);
    const parts: unknown[] = [
      productQuery,
      productQuery.fields,
      productQuery.limits,
      ...fields,
      ...fields.map((made) => made.operators),
      ...fields.flatMap((made): readonly unknown[] => made.operators),
      ...fields.map((made) => made.allowedValues ?? made),
    ];
    expect(parts.filter((part) => !Object.isFrozen(part))).toEqual([]);
    expect(productQuery.version).toBe(1);
  });
});

describe("describeQuery", () => {
  it("gives the facts of a definition as data that survives JSON unchanged", () => {
    const facts = describeQuery(productQuery);
    expect(JSON.parse(JSON.stringify(facts))).toEqual(facts);
    expect(Object.keys(facts.fields)).toEqual(Object.keys(productQuery.fields));
    expect(facts.fields.category).toEqual({
      kind: "string",
      operators: [
        { name: "eq", shape: "value" },
        { name: "ne", shape: "value" },
        { name: "in", shape: "list" },
        { name: "notIn", shape: "list" },
      ],
      sortable: false,
      allowedValues: ["cheese", "wine", "bread"],
    });
    expect("allowedValues" in (facts.fields.name ?? {})).toBe(false);
    expect([facts.version, facts.limits]).toEqual([1, productQuery.limits]);
    expect(JSON.stringify(facts)).not.toMatch(/schema/u);
  });
});
