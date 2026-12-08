import { describe, expect, it } from "vitest";
import { type Condition, fromConditions, toConditions, validateCondition } from "./conditions.js";
import { allOf, anyOf } from "./fragments.js";
import { describeQuery, type QueryMetadata } from "./metadata.js";
import { pageOf, withOrderBy, withPage, withWhere } from "./parts.js";
import type { AnyQueryInput } from "./query.js";
import { productQuery } from "./testing.fixture.js";
import { validateQuery } from "./validate/query.js";

const atLeast: Condition = { field: "price", operator: "gte", value: 10 };
const atMost: Condition = { field: "price", operator: "lte", value: 100 };
const named: Condition = { field: "name", operator: "contains", value: "br" };
// A part that is not there, as a caller has it: in a variable.
const absent: { where?: AnyQueryInput["where"]; orderBy?: AnyQueryInput["orderBy"] } = {};
const paths = (condition: Condition, source: QueryMetadata = productQuery): string[] =>
  validateCondition(source, condition).map(({ code, path }) => `${code} ${path.join(".")}`);

describe("fromConditions and toConditions", () => {
  it.for([
    [[], undefined],
    [[atLeast], { price: { gte: 10 } }],
    [
      [atLeast, atMost, named],
      { and: [{ price: { gte: 10 } }, { price: { lte: 100 } }, { name: { contains: "br" } }] },
    ],
  ] as const)("writes %o as a filter in which each holds, and reads it back", ([list, where]) => {
    expect(fromConditions(list)).toEqual(where);
    expect(toConditions(fromConditions(list))).toEqual(list);
  });

  it("reads nested and groups in the order they are written, an operator at a time", () => {
    const where = {
      name: { contains: "br", eq: "brie" },
      and: [{ and: [{ price: { gte: 10, lte: 100 } }] }, { category: { in: ["cheese"] } }],
    };
    expect(toConditions(where)?.map(({ field, operator }) => `${field} ${operator}`)).toEqual([
      "name contains",
      "name eq",
      "price gte",
      "price lte",
      "category in",
    ]);
  });

  it.for([
    [{ or: [{ price: { gte: 10 } }] }],
    [{ not: { price: { gte: 10 } } }],
    [{ and: [{ price: { gte: 10 } }, { and: [{ not: { name: { eq: "a" } } }] }] }],
  ] as const)("says null of %o, which is no flat list", ([where]) => {
    expect(toConditions(where)).toBeNull();
  });

  it("reads no filter as no conditions", () => {
    expect(toConditions(absent.where)).toEqual([]);
  });
});

describe("validateCondition", () => {
  it.for([
    [atLeast, []],
    [{ field: "stock", operator: "eq", value: 1 }, ["unknown-field stock"]],
    [{ field: "price", operator: "contains", value: "5" }, ["operator-not-granted price.contains"]],
    [{ field: "price", operator: "gte", value: "10" }, ["invalid-value price.gte"]],
    [
      { field: "category", operator: "in", value: ["cheese", "meat"] },
      ["invalid-value category.in.1"],
    ],
    [{ field: "category", operator: "in", value: [] }, ["empty category.in"]],
    [{ field: "category", operator: "in", value: "cheese" }, ["not-a-list category.in"]],
    [{ field: "price", operator: "isNull", value: false }, ["invalid-value price.isNull"]],
    [{ field: "name", operator: "eq", value: "a".repeat(1001) }, ["string-too-long name.eq"]],
    [
      { field: "price", operator: "in", value: Array.from({ length: 101 }, () => 1) },
      ["list-too-long price.in"],
    ],
    [{ field: "constructor", operator: "eq", value: 1 }, ["unknown-field constructor"]],
  ] as const)("says of %o what validateQuery would", ([condition, expected]) => {
    expect(paths(condition)).toEqual(expected);
    const whole = validateQuery(productQuery, { where: fromConditions([condition]) });
    expect(whole.valid ? [] : whole.issues.map(({ code }) => code)).toEqual(
      expected.map((entry) => entry.split(" ").at(0)),
    );
  });

  it("works from metadata that has been through JSON, and never throws", () => {
    const metadata = JSON.parse(JSON.stringify(describeQuery(productQuery))) as QueryMetadata;
    expect(paths(atLeast, metadata)).toEqual([]);
    expect(validateCondition(productQuery, null as never).map(({ code }) => code)).toEqual([
      "not-an-object",
    ]);
  });
});

describe("allOf and anyOf", () => {
  const [a, b, c] = [{ name: { eq: "a" } }, { name: { eq: "b" } }, { price: { gte: 1 } }];

  it("drop what is undefined, and give one entry back as it is", () => {
    const nothing = [allOf(), allOf(absent.where), anyOf(absent.where, absent.where)];
    expect(nothing.filter((node) => node !== undefined)).toEqual([]);
    expect(allOf(absent.where, a)).toBe(a);
    expect(anyOf(a, absent.where)).toBe(a);
  });

  it("combine several, and splice an entry that is only a list of the same kind", () => {
    expect(allOf(a, b)).toEqual({ and: [a, b] });
    expect(anyOf(a, b)).toEqual({ or: [a, b] });
    expect(allOf(allOf(a, b), c)).toEqual({ and: [a, b, c] });
    expect(anyOf(anyOf(a, b), c)).toEqual({ or: [a, b, c] });
    expect(allOf(anyOf(a, b), c)).toEqual({ and: [{ or: [a, b] }, c] });
    expect(allOf({ and: [a], name: { eq: "x" } }, c)).toEqual({
      and: [{ and: [a], name: { eq: "x" } }, c],
    });
  });

  it("never merge two entries into one node", () => {
    expect(allOf({ price: { gte: 1 } }, { price: { lte: 9 } })).toEqual({
      and: [{ price: { gte: 1 } }, { price: { lte: 9 } }],
    });
  });
});

const query: AnyQueryInput = {
  where: { name: { eq: "a" } },
  orderBy: [{ field: "price" }],
  limit: 20,
  offset: 40,
};

describe("the parts of a query", () => {
  const before = JSON.stringify(query);

  it("replace their own part, keep the others, and go back to the first page", () => {
    expect(withWhere(query, { price: { gte: 1 } })).toEqual({
      where: { price: { gte: 1 } },
      orderBy: [{ field: "price" }],
      limit: 20,
    });
    expect(withOrderBy(query, [{ field: "name", direction: "desc" }])).toEqual({
      where: { name: { eq: "a" } },
      orderBy: [{ field: "name", direction: "desc" }],
      limit: 20,
    });
    expect(JSON.stringify(query)).toBe(before);
  });

  it("take a part away that is set to nothing, and give the empty query as an object", () => {
    expect(withWhere(query, absent.where)).toEqual({ orderBy: [{ field: "price" }], limit: 20 });
    expect(Object.keys(withOrderBy(query, []))).toEqual(["where", "limit"]);
    const emptied = [
      withWhere({ where: query.where }, absent.where),
      withOrderBy({}, absent.orderBy),
    ];
    expect(emptied).toEqual([{}, {}]);
    expect(Object.keys(withPage({}, { page: 1, pageSize: 50 }))).toEqual(["limit"]);
  });
});

describe("the page of a query", () => {
  it.for([
    [1, 10],
    [3, 25],
    [7, 1],
    [100, 100],
  ] as const)("set page %i of %i a page and read it back", ([page, pageSize]) => {
    const paged = withPage(query, { page, pageSize });
    expect([paged.limit, paged.offset]).toEqual([
      pageSize,
      page === 1 ? undefined : (page - 1) * pageSize,
    ]);
    expect(paged.where).toBe(query.where);
    expect(pageOf(paged, productQuery)).toEqual({ page, pageSize });
  });

  it("read the page of a query without a limit by the definition's default", () => {
    expect(pageOf({}, productQuery)).toEqual({ page: 1, pageSize: 50 });
    expect(pageOf({ offset: 120 }, describeQuery(productQuery))).toEqual({ page: 3, pageSize: 50 });
    expect(pageOf({ limit: 20, offset: 30 }, productQuery)).toEqual({ page: 2, pageSize: 20 });
  });
});
