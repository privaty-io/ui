import * as v from "valibot";
import { describe, expect, expectTypeOf, it } from "vitest";
import type {
  AnyArrayQuery,
  ArrayAccessors,
  ArrayQuery,
  ArrayQueryOptions,
} from "./array/index.js";
import {
  type AnyQueryInput,
  type AnyValidatedQuery,
  type AnyWhereInput,
  type Condition,
  type ConditionInput,
  contains,
  defineQuery,
  eq,
  field,
  type FieldDefinition,
  type FieldKind,
  type FieldMetadata,
  type FieldOptions,
  type Fields,
  type KindValue,
  type Operator,
  type OperatorName,
  type OperatorShape,
  type OrderTerm,
  type QueryDefinition,
  type QueryInput,
  type QueryIssue,
  type QueryIssueCode,
  type QueryLimits,
  type QueryMetadata,
  type QueryValidation,
  scalar,
  type SortDirection,
  type ValidatedQuery,
  type WhereInput,
} from "./index.js";
import { casesOf, validationSuites } from "./testing.fixture.js";

// Every type of the catalogue, by the name the entry gives it.
export type Catalogue = [
  [AnyQueryInput, AnyValidatedQuery, AnyWhereInput, Condition, ConditionInput<FieldDefinition>],
  [FieldKind, FieldMetadata, FieldOptions<"string">, Fields, KindValue<"date">, Operator],
  [OperatorName, OperatorShape, OrderTerm, QueryDefinition, QueryInput, QueryIssue],
  [QueryLimits, QueryMetadata, QueryValidation, SortDirection, ValidatedQuery, WhereInput],
  [AnyArrayQuery, ArrayAccessors<Fields, unknown>, ArrayQuery<Fields>, ArrayQueryOptions],
];

const codes: Record<QueryIssueCode, true> = {
  "not-an-object": true,
  "not-a-list": true,
  "unknown-member": true,
  "missing-member": true,
  "unknown-field": true,
  "operator-not-granted": true,
  "invalid-value": true,
  empty: true,
  "too-deep": true,
  "too-many-conditions": true,
  "list-too-long": true,
  "string-too-long": true,
  "not-sortable": true,
  "duplicate-order-field": true,
  "invalid-direction": true,
  "invalid-limit": true,
  "invalid-offset": true,
  "text-too-long": true,
  "malformed-text": true,
};

describe("the types of the entry", () => {
  it("has exactly the issue codes the fixtures give", () => {
    const given = casesOf(validationSuites).flatMap(([, , { code }]) =>
      code === undefined ? [] : [code],
    );
    expect(Object.keys(codes).toSorted()).toEqual([...new Set(given)].toSorted());
  });

  it("types the values of the kinds", () => {
    expectTypeOf<KindValue<"string">>().toEqualTypeOf<string>();
    expectTypeOf<KindValue<"number">>().toEqualTypeOf<number>();
    expectTypeOf<KindValue<"boolean">>().toEqualTypeOf<boolean>();
    expectTypeOf<KindValue<"date">>().toEqualTypeOf<string>();
    expectTypeOf<OperatorShape>().toEqualTypeOf<"value" | "list" | "text" | "flag">();
    expect(eq.name).toBe("eq");
  });
});

describe("the type of an operand", () => {
  const sized = defineQuery({
    size: field({ kind: "string", allowedValues: ["s", "m"], operators: [...scalar, contains] }),
    grade: field({ kind: "string", schema: v.picklist(["a", "b"]) }),
    stock: field({ kind: "number", schema: v.pipe(v.number(), v.integer()) }),
  });
  type Where = WhereInput<typeof sized.fields>;

  it("follows a field's allowed values and its schema", () => {
    expectTypeOf<NonNullable<Where["size"]>["eq"]>().toEqualTypeOf<"s" | "m" | undefined>();
    expectTypeOf<NonNullable<Where["size"]>["in"]>().toEqualTypeOf<
      readonly ("s" | "m")[] | undefined
    >();
    expectTypeOf<NonNullable<Where["grade"]>["eq"]>().toEqualTypeOf<"a" | "b" | undefined>();
    expectTypeOf<NonNullable<Where["stock"]>["eq"]>().toEqualTypeOf<number | undefined>();
    expect(Object.keys(sized.fields)).toEqual(["size", "grade", "stock"]);
  });

  it("is a text for a fragment, whatever the field allows", () => {
    expectTypeOf<NonNullable<Where["size"]>["contains"]>().toEqualTypeOf<string | undefined>();
    expectTypeOf<NonNullable<Where["grade"]>["startsWith"]>().toEqualTypeOf<string | undefined>();
    const query: QueryInput<typeof sized.fields> = { where: { size: { contains: "xl" } } };
    expect(query.where?.size?.contains).toBe("xl");
  });
});
