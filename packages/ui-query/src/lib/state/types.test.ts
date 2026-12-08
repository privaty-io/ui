import type { AnyValidatedQuery, ValidatedQuery, WhereInput } from "@privaty/query";
import { describe, expect, expectTypeOf, it } from "vitest";
import { createQueryState, resolveQueryValue } from "./create.js";
import { organic, productMetadata, productQuery, type ProductFields } from "./products.fixture.js";
import type { AnyQueryState, QueryState, QueryStateOptions } from "./types.js";

// Options kept in a module of their own, as a load function and a page share them.
const productList = {
  definition: productQuery,
  initialValue: { where: { category: { eq: "cheese" } }, orderBy: [{ field: "name" }] },
  presets: [organic],
  searchFields: ["name"],
  pageSize: 10,
} satisfies QueryStateOptions<ProductFields>;

const definition = productQuery;
const typed = (): QueryState<ProductFields> => createQueryState(productList);
const plain = (): AnyQueryState =>
  createQueryState({ definition: productMetadata, searchFields: ["name"] });
const filtered = (state: AnyQueryState): boolean => state.filtered;

describe("the types of a query state", () => {
  it("is typed by the fields of its definition", () => {
    expectTypeOf(typed)
      .returns.toHaveProperty("value")
      .toEqualTypeOf<ValidatedQuery<ProductFields>>();
    expectTypeOf<QueryState<ProductFields>["where"]>().toEqualTypeOf<
      WhereInput<ProductFields> | undefined
    >();
    expectTypeOf(() => resolveQueryValue(productList, null).value).returns.toEqualTypeOf<
      ValidatedQuery<ProductFields>
    >();
    expect(typed().value.limit).toBe(10);
  });

  it("refuses options that do not fit the definition, and does not fall back to any", () => {
    const text = { where: { price: { lt: "9" } } };
    const order = { orderBy: [{ field: "category" }] } as const;
    const top = { key: "top", label: "Top", on: { shelf: { eq: 1 } } };
    // @ts-expect-error -- `price` takes a number
    const first = (): unknown => createQueryState({ definition, initialValue: text });
    // @ts-expect-error -- `category` cannot be ordered by
    const second = (): unknown => resolveQueryValue({ definition, initialValue: order });
    // @ts-expect-error -- there is no field `shelf`
    const third = (): unknown => createQueryState({ definition, presets: [top] });
    expect([first, second, third]).toHaveLength(3);
  });

  it("is the state of any definition where it is made from metadata", () => {
    expectTypeOf(plain).returns.toHaveProperty("value").toEqualTypeOf<AnyValidatedQuery>();
    expectTypeOf(
      () => resolveQueryValue({ definition: productMetadata }).value,
    ).returns.toEqualTypeOf<AnyValidatedQuery>();
    expect(plain().value).toEqual({ limit: 25 });
  });

  it("is taken by what works with a state of any definition", () => {
    expectTypeOf<QueryState<ProductFields>>().toExtend<AnyQueryState>();
    expect(filtered(createQueryState(productList))).toBe(false);
  });
});
