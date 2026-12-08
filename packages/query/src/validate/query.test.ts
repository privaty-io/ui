import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { defineQuery } from "../definition.js";
import { field } from "../fields.js";
import { describeQuery, type QueryMetadata } from "../metadata.js";
import { productQuery } from "../testing.fixture.js";
import { validateQuery } from "./query.js";

function codes(input: unknown, source: QueryMetadata = productQuery): string[] {
  const result = validateQuery(source, input);
  return result.valid ? [] : result.issues.map(({ code }) => code);
}

describe("validateQuery on what is no JSON", () => {
  const cyclic: Record<string, unknown> = {};
  cyclic.and = [cyclic];
  const throwing = {
    get where(): never {
      throw new Error("no");
    },
  };

  it.for([
    ["undefined", undefined, ["not-an-object"]],
    ["a function", (): number => 1, ["not-an-object"]],
    ["a symbol", Symbol("query"), ["not-an-object"]],
    ["a filter that holds itself", { where: cyclic }, ["too-deep"]],
    ["an object that throws as it is read", throwing, ["not-an-object"]],
    ["a number that is not finite", { where: { price: { gte: Infinity } } }, ["invalid-value"]],
    ["a number that is none", { where: { price: { eq: Number.NaN } } }, ["invalid-value"]],
    ["a date object", { where: { addedOn: { eq: new Date(0) } } }, ["invalid-value"]],
    ["a limit that is not finite", { limit: Infinity }, ["invalid-limit"]],
  ] as const)("answers for %s and never throws", ([, input, expected]) => {
    expect(codes(input)).toEqual(expected);
  });

  it("takes a member that is undefined as one that is not there", () => {
    const query = { where: undefined, orderBy: undefined, limit: 10, offset: undefined };
    expect(codes(query)).toEqual([]);
    expect(codes({ where: { name: { contains: undefined } } })).toEqual(["empty"]);
  });

  it("refuses a filter nested ten thousand deep without running out of stack", () => {
    let node: Record<string, unknown> = { name: { eq: "brie" } };
    for (let depth = 0; depth < 10_000; depth += 1) node = { not: node };
    expect(codes({ where: node })).toEqual(["too-deep"]);
  });

  it("looks at no more of a wide filter than its size, and says once that it holds too much", () => {
    const and = Array.from({ length: 2000 }, () => ({ name: { eq: "brie" } }));
    expect(codes({ where: { and } })).toEqual(["too-many-conditions"]);
  });
});

const keyOf = (item: unknown): unknown =>
  typeof item === "object" && item !== null && "key" in item ? item.key : item;

const coded = defineQuery({
  code: field({ kind: "string", schema: v.pipe(v.string(), v.regex(/^[A-Z]{3}$/u)) }),
  stock: field({ kind: "number", schema: v.pipe(v.number(), v.integer()) }),
});

describe("validateQuery with a definition and with metadata", () => {
  it("runs a field's own schema on values and on every entry of a list", () => {
    expect(codes({ where: { code: { eq: "ABC" }, stock: { in: [1, 2] } } }, coded)).toEqual([]);
    const result = validateQuery(coded, {
      where: { code: { eq: "abc" }, stock: { in: [1, 2.5] } },
    });
    expect(
      result.valid ? [] : result.issues.map(({ code, path }) => [code, path.join(".")]),
    ).toEqual(
      expect.arrayContaining([
        ["invalid-value", "where.code.eq"],
        ["invalid-value", "where.stock.in.1"],
      ]),
    );
  });

  it("does not run it on a fragment, which is no value of the field", () => {
    expect(codes({ where: { code: { contains: "ab" } } }, coded)).toEqual([]);
  });

  it("cannot run it from metadata, and holds every other rule", () => {
    const metadata = describeQuery(coded);
    expect(validateQuery(metadata, { where: { code: { eq: "abc" } } }).valid).toBe(true);
    const refused = validateQuery(metadata, { where: { code: { eq: 5 } } });
    expect(refused.valid ? [] : refused.issues.map(({ code }) => code)).toEqual(["invalid-value"]);
  });
});

describe("a field's schema that does more than check", () => {
  it("is taken as a check and no more, whether it converts or throws", () => {
    const odd = defineQuery({
      name: field({
        kind: "string",
        schema: v.pipe(
          v.string(),
          v.transform((text) => text.trim()),
          v.check((text) => {
            if (text === "boom") throw new Error("no");
            return text.length > 0;
          }),
        ),
      }),
    });
    const input = { where: { name: { eq: " brie " } } };
    const result = validateQuery(odd, input);
    expect(result.valid && result.query).toBe(input);
    expect(input.where.name.eq).toBe(" brie ");
    expect(codes({ where: { name: { eq: "boom" } } }, odd)).toEqual(["invalid-value"]);
  });
});

describe("the schema of a definition", () => {
  it("parses with valibot, and gives the query it was handed", () => {
    const query = { where: { price: { gte: 10 } }, limit: 5 };
    expect(v.parse(productQuery.schema, query)).toBe(query);
    expect(() => v.parse(productQuery.schema, { limit: 0 })).toThrow(/limit/u);
  });

  it("says where a query is at fault", () => {
    const result = v.safeParse(productQuery.schema, { where: { or: [{ price: { gte: "10" } }] } });
    expect(result.issues?.map((issue) => v.getDotPath(issue))).toEqual(["where.or.0.price.gte"]);
  });

  it("is a Standard Schema", async () => {
    const standard = productQuery.schema["~standard"];
    expect([standard.version, standard.vendor]).toEqual([1, "valibot"]);
    const query = { orderBy: [{ field: "price" }] };
    await expect(Promise.resolve(standard.validate(query))).resolves.toEqual({
      typed: true,
      value: query,
    });
    const refused = await standard.validate({ orderBy: [{ field: "category" }] });
    expect(refused.issues?.map(({ path }) => path?.map((item) => keyOf(item)))).toEqual([
      ["orderBy", 0, "field"],
    ]);
  });
});
