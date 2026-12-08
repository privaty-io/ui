import { describe, expect, it } from "vitest";
import { defineQuery } from "../definition.js";
import { field } from "../fields.js";
import { describeQuery } from "../metadata.js";
import { pattern, stringOperators } from "../operators.js";
import type { AnyQueryInput, ValidatedQuery } from "../query.js";
import { validateQuery } from "../validate/query.js";
import { arrayQuery, type ArrayQueryOptions } from "./index.js";

interface Wine {
  id: number;
  label: string | null;
  region: string | null;
  cents: number | null;
  bottled?: string | Date;
}

const wines = defineQuery({
  label: field({ kind: "string", operators: [...stringOperators, ...pattern] }),
  region: field({ kind: "string", operators: [...stringOperators, ...pattern] }),
  price: field({ kind: "number" }),
  bottled: field({ kind: "date" }),
});
type F = typeof wines.fields;

const cellar: readonly Wine[] = Object.freeze([
  { id: 1, label: "Merlot", region: "Bordeaux", cents: 2000 },
  { id: 2, label: "merlot", region: "bordeaux", cents: 1200 },
  { id: 3, label: "MERLOT", region: "Rioja", cents: null },
  { id: 4, label: "Syrah", region: null, cents: 1200 },
  { id: 5, label: null, region: "Rioja", cents: 900 },
]);

function valid(query: AnyQueryInput): ValidatedQuery<F> {
  const checked = validateQuery(wines, query);
  if (!checked.valid) throw new Error(JSON.stringify(checked.issues));
  return checked.query;
}

const price = (row: Wine): unknown => (row.cents === null ? null : row.cents / 100);
const ids = (rows: readonly Wine[]): number[] => rows.map(({ id }) => id);

describe("arrayQuery", () => {
  it("reads a field through its accessor, and without one from the row's property", () => {
    const { rows, total } = arrayQuery<F, Wine>(wines, { price }).apply(
      cellar,
      valid({ where: { price: { gte: 12 }, label: { startsWith: "M" } } }),
    );
    expect([ids(rows), total]).toEqual([[1], 1]);
  });

  it.for([
    [
      "an accessor for a field that is not there",
      () => arrayQuery(wines, { stock: price } as never),
      /names no field: "stock"/u,
    ],
    [
      "an operator it cannot execute",
      () => {
        const facts = describeQuery(wines);
        const label = {
          kind: "string",
          sortable: true,
          operators: [{ name: "near", shape: "value" }],
        };
        return arrayQuery({ ...facts, fields: { ...facts.fields, label } } as never);
      },
      /"label" grants "near"/u,
    ],
  ] as const)("throws as it is made for %s", ([, make, message]) => {
    expect(make).toThrow(message);
  });

  it("throws for a value of another kind than its field, naming the field", () => {
    const made = arrayQuery<F, Wine>(wines);
    const bottled = [{ ...cellar[0], bottled: new Date(0) }] as Wine[];
    expect(() => made.apply(bottled, valid({ where: { bottled: { gte: "2020-01-01" } } }))).toThrow(
      /"bottled" is no date value/u,
    );
    expect(() => made.apply(cellar, valid({ orderBy: [{ field: "price" }] }))).not.toThrow();
    const texts = [{ ...cellar[0], price: "20" }] as unknown as Wine[];
    expect(() => made.apply(texts, valid({ orderBy: [{ field: "price" }] }))).not.toThrow();
    expect(() =>
      made.apply([...texts, ...texts], valid({ orderBy: [{ field: "price" }] })),
    ).toThrow(/"price" is no number value/u);
  });
});

describe("a query that was never validated, handed over through a cast", () => {
  const made = arrayQuery<F, Wine>(wines);
  const parsed = (text: string): ValidatedQuery<F> => JSON.parse(text) as ValidatedQuery<F>;

  it.for([
    ['{"where":{"constructor":{"eq":1}}}', /no field "constructor"/u],
    ['{"where":{"toString":{"eq":1}}}', /no field "toString"/u],
    ['{"where":{"__proto__":{"eq":1}}}', /no field "__proto__"/u],
    ['{"where":{"label":{"constructor":"a"}}}', /"constructor" is no operator/u],
    ['{"where":{"label":{"toString":"a"}}}', /"toString" is no operator/u],
    ['{"where":{"label":{"__proto__":"a"}}}', /"__proto__" is no operator/u],
    ['{"where":{"and":{"label":{"eq":"a"}}}}', /no list/u],
    ['{"where":{"not":{"not":{"not":{"not":{"not":{"label":{"eq":"a"}}}}}}}}', /too deep/u],
  ] as const)("throws for %s, and reads nothing through a prototype", ([text, message]) => {
    expect(() => made.matches(parsed(text))).toThrow(message);
  });

  it.for(["constructor", "toString", "__proto__", "stock"])(
    'throws for an order by "%s"',
    (name) => {
      expect(() => made.compare(parsed(JSON.stringify({ orderBy: [{ field: name }] })))).toThrow(
        /no field/u,
      );
    },
  );
});

const found = (options: ArrayQueryOptions<F> | undefined, where: AnyQueryInput["where"]) =>
  ids(arrayQuery<F, Wine>(wines, {}, options).apply(cellar, valid({ where })).rows);
const exact: ArrayQueryOptions<F> | undefined = undefined;

describe("ignoring case", () => {
  it("is exact unless asked", () => {
    expect(found(exact, { label: { contains: "erl" } })).toEqual([1, 2]);
    expect(found({ caseInsensitive: false }, { label: { startsWith: "M" } })).toEqual([1, 3]);
  });

  it("holds for the three fragment operators, and for no other", () => {
    const all = { caseInsensitive: true };
    expect(found(all, { label: { contains: "ERL" } })).toEqual([1, 2, 3]);
    expect(found(all, { label: { startsWith: "mer" } })).toEqual([1, 2, 3]);
    expect(found(all, { label: { endsWith: "LOT" } })).toEqual([1, 2, 3]);
    expect(found(all, { label: { eq: "merlot" } })).toEqual([2]);
    expect(found(all, { label: { in: ["MERLOT"] } })).toEqual([3]);
    expect(found(all, { label: { like: "m%" } })).toEqual([2]);
    expect(found(all, { label: { ilike: "m%" } })).toEqual([1, 2, 3]);
    expect(found(exact, { label: { ilike: "M%" } })).toEqual([1, 2, 3]);
  });

  it("holds for the fields that are listed, and for no other", () => {
    const one = { caseInsensitive: ["label"] } as const;
    expect(found(one, { label: { contains: "MER" } })).toEqual([1, 2, 3]);
    expect(found(one, { region: { contains: "BORD" } })).toEqual([]);
    expect(found({ caseInsensitive: ["region"] }, { region: { contains: "BORD" } })).toEqual([
      1, 2,
    ]);
  });
});

describe("the order of rows", () => {
  const made = arrayQuery<F, Wine>(wines, { price });
  const sorted = (query: AnyQueryInput): number[] => ids(made.apply(cellar, valid(query)).rows);

  it("keeps rows that compare equal in the order they came in", () => {
    expect(sorted({ orderBy: [{ field: "price" }] })).toEqual([5, 2, 4, 1, 3]);
    expect(sorted({ orderBy: [{ field: "price", direction: "desc" }] })).toEqual([3, 1, 2, 4, 5]);
    expect(sorted({})).toEqual([1, 2, 3, 4, 5]);
  });

  it("puts null after every value, and first the other way round", () => {
    expect(sorted({ orderBy: [{ field: "region" }, { field: "price" }] }).at(-1)).toBe(4);
    expect(sorted({ orderBy: [{ field: "region", direction: "desc" }] }).at(0)).toBe(4);
  });

  it("sorts strings by code unit, and by a locale's collation when one is given", () => {
    const query = valid({ orderBy: [{ field: "label" }] });
    expect(ids(made.apply(cellar, query).rows)).toEqual([3, 1, 4, 2, 5]);
    const english = arrayQuery<F, Wine>(wines, {}, { locale: "en" });
    expect(ids(english.apply(cellar, query).rows).at(3)).toBe(4);
  });

  it("leaves the rows it was given as they are, and counts before it pages", () => {
    const before = JSON.stringify(cellar);
    const page = made.apply(cellar, valid({ orderBy: [{ field: "price" }], limit: 2, offset: 1 }));
    expect([ids(page.rows), page.total]).toEqual([[2, 4], 5]);
    expect(JSON.stringify(cellar)).toBe(before);
    expect(page.rows).not.toBe(cellar);
  });

  it("gives a predicate and a comparator that work by themselves", () => {
    const query = valid({
      where: { price: { lte: 12 } },
      orderBy: [{ field: "label", direction: "desc" }],
    });
    const kept = cellar.filter(made.matches(query)).toSorted(made.compare(query));
    expect(ids(kept)).toEqual([5, 2, 4]);
  });
});

describe("a pattern with many runs against a long value", () => {
  it("is answered in time that grows with the two lengths, and no faster", () => {
    const made = arrayQuery<F, Wine>(wines);
    const long = { ...cellar[0], label: "a".repeat(20_000) } as Wine;
    const query = valid({ where: { label: { like: `${"%a".repeat(20)}%b` } } });
    const started = performance.now();
    expect(made.matches(query)(long)).toBe(false);
    expect(made.matches(valid({ where: { label: { like: `${"%a".repeat(20)}%` } } }))(long)).toBe(
      true,
    );
    expect(performance.now() - started).toBeLessThan(2000);
  });
});
