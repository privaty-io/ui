import type * as v from "valibot";
import { describe, expect, expectTypeOf, it } from "vitest";
import { arrayQuery } from "./array/index.js";
import type { QueryDefinition } from "./definition.js";
import { field } from "./fields.js";
import type { QueryValidation } from "./issues.js";
import { describeQuery, type QueryMetadata } from "./metadata.js";
import { contains, eq, gt, scalar } from "./operators.js";
import type {
  AnyQueryInput,
  AnyValidatedQuery,
  AnyWhereInput,
  OrderTerm,
  QueryInput,
  ValidatedQuery,
  WhereInput,
} from "./query.js";
import { productQuery } from "./testing.fixture.js";
import { validateQuery } from "./validate/query.js";

type F = typeof productQuery.fields;

// What the type checker refuses is written with `@ts-expect-error`: `pnpm check` fails when a
// line so marked compiles.
describe("the type of a field", () => {
  it("has the kind's values, narrowed by a closed set", () => {
    expectTypeOf(field({ kind: "date" }).allowedValues).toEqualTypeOf<
      readonly string[] | undefined
    >();
    const closed = field({ kind: "string", allowedValues: ["cheese", "wine"] });
    expectTypeOf(closed.allowedValues).toEqualTypeOf<readonly ("cheese" | "wine")[] | undefined>();
    expect(closed.kind).toBe("string");
  });

  it("refuses an operator its kind cannot grant, and a schema of another kind", () => {
    const schema = {} as v.GenericSchema<string, string>;
    const refused = (): unknown[] => [
      // @ts-expect-error a number field cannot grant `contains`
      field({ kind: "number", operators: [eq, contains] }),
      // @ts-expect-error a truth value has no order
      field({ kind: "boolean", operators: [gt] }),
      // @ts-expect-error the schema of a number field takes numbers
      field({ kind: "number", schema }),
      // @ts-expect-error an allowed value of another kind
      field({ kind: "number", allowedValues: ["1"] }),
    ];
    expect(typeof refused).toBe("function");
    expectTypeOf(field({ kind: "string", operators: scalar }).operators).toEqualTypeOf(scalar);
  });
});

describe("the type of a query value", () => {
  it("admits the definition's fields, the operators each grants and operands of its values", () => {
    const query: QueryInput<F> = {
      where: {
        name: { contains: "br", in: ["brie"] },
        price: { gte: 10, isNull: true },
        category: { eq: "cheese", in: ["wine", "bread"] },
        and: [{ organic: { eq: true } }, { not: { addedOn: { lt: "2026-01-01" } } }],
      },
      orderBy: [{ field: "price", direction: "desc" }, { field: "name" }],
      limit: 10,
    };
    expect(validateQuery(productQuery, query).valid).toBe(true);
    expectTypeOf<NonNullable<WhereInput<F>["category"]>["eq"]>().toEqualTypeOf<
      "cheese" | "wine" | "bread" | undefined
    >();
    expectTypeOf<OrderTerm<F>["field"]>().toEqualTypeOf<"name" | "price" | "addedOn" | "organic">();
  });

  it("refuses a field that is not there, an operator not granted and an operand of another type", () => {
    const refused: QueryInput<F>[] = [
      // @ts-expect-error no such field
      { where: { stock: { eq: 1 } } },
      // @ts-expect-error a number field grants no `contains`
      { where: { price: { contains: "5" } } },
      // @ts-expect-error a text where a number is asked
      { where: { price: { gte: "10" } } },
      // @ts-expect-error a value outside the closed set
      { where: { category: { eq: "meat" } } },
      // @ts-expect-error a flag takes `true` alone
      { where: { price: { isNull: false } } },
      // @ts-expect-error `category` cannot be sorted by
      { orderBy: [{ field: "category" }] },
      // @ts-expect-error the string default grants no comparison
      { where: { name: { gt: "a" } } },
    ];
    expect(refused.length).toBe(7);
  });
});

describe("what works with any definition", () => {
  it("takes every definition as metadata", () => {
    expectTypeOf(productQuery).toExtend<QueryMetadata>();
    expectTypeOf<QueryDefinition<F>>().toExtend<QueryMetadata>();
    expect(describeQuery(productQuery).version).toBe(1);
  });

  it("takes every typed query and filter as the erased one, and gives it back", () => {
    expectTypeOf<QueryInput<F>>().toExtend<AnyQueryInput>();
    expectTypeOf<ValidatedQuery<F>>().toExtend<AnyQueryInput>();
    expectTypeOf<ValidatedQuery<F>>().toExtend<AnyValidatedQuery>();
    expectTypeOf<WhereInput<F>>().toExtend<AnyWhereInput>();
    expectTypeOf<AnyQueryInput>().toExtend<QueryInput<F>>();
    expectTypeOf<AnyWhereInput>().toExtend<WhereInput<F>>();
    expect(true).toBe(true);
  });

  it("marks what validation passed, and a converter takes nothing else", () => {
    const checked = validateQuery(productQuery, {});
    expectTypeOf(checked).toEqualTypeOf<QueryValidation<F>>();
    expectTypeOf(validateQuery(describeQuery(productQuery), {})).toEqualTypeOf<QueryValidation>();
    const products = arrayQuery(productQuery);
    const plain: QueryInput<F> = {};
    // @ts-expect-error a query that was never validated
    expect(() => products.matches(plain)).not.toThrow();
    expectTypeOf(products.apply<{ id: number }>).returns.toEqualTypeOf<{
      rows: { id: number }[];
      total: number;
    }>();
  });
});

describe("a converter made from metadata", () => {
  it("takes a query that was validated with the definition, or with the metadata", () => {
    const fromFacts = arrayQuery(describeQuery(productQuery));
    const typed = validateQuery(productQuery, {});
    const erased = validateQuery(describeQuery(productQuery), {});
    expect(typed.valid && fromFacts.apply([], typed.query).total).toBe(0);
    expect(erased.valid && fromFacts.apply([], erased.query).total).toBe(0);
    const plain: AnyQueryInput = {};
    // @ts-expect-error a query that was never validated
    expect(() => fromFacts.matches(plain)).not.toThrow();
  });
});
