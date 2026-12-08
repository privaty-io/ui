import type { FieldDefinition } from "./fields.js";
import type { AnyOperator } from "./operators.js";

export type Fields = Record<string, FieldDefinition>;

export type SortDirection = "asc" | "desc";

type SortableFieldName<F extends Fields> = {
  [Name in keyof F]: F[Name]["sortable"] extends false ? never : Name;
}[keyof F] &
  string;

type ValueOf<Field extends FieldDefinition> = NonNullable<Field["allowedValues"]>[number];

type OperandOf<Field extends FieldDefinition, Granted extends AnyOperator> = {
  value: ValueOf<Field>;
  list: readonly ValueOf<Field>[];
  text: string;
  flag: true;
}[Granted["shape"]];

/** The operators one field grants, each with the operand its shape calls for. */
export type ConditionInput<Field extends FieldDefinition> = {
  [Granted in Field["operators"][number] as Granted["name"]]?: OperandOf<Field, Granted>;
};

/** One node of the filter: groups, and one condition per field. */
export type WhereInput<F extends Fields = Fields> = {
  and?: readonly WhereInput<F>[];
  or?: readonly WhereInput<F>[];
  not?: WhereInput<F>;
} & { [Name in keyof F]?: ConditionInput<F[Name]> };

/** One term of the order. `field` admits only the definition's sortable fields. */
export interface OrderTerm<F extends Fields = Fields> {
  field: SortableFieldName<F>;
  direction?: SortDirection;
}

export interface QueryInput<F extends Fields = Fields> {
  where?: WhereInput<F>;
  orderBy?: readonly OrderTerm<F>[];
  limit?: number;
  offset?: number;
}

declare const validated: unique symbol;

/**
 * A query that has passed validation against its definition. The mark is for the type checker
 * alone: at runtime it is an ordinary object and proves nothing, so a converter defends itself
 * and a server validates what it was sent.
 */
export type ValidatedQuery<F extends Fields = Fields> = QueryInput<F> & {
  readonly [validated]: true;
};

// For what works with any definition. `any` is the one erasure a typed value can be bound to
// in both directions.
/* oxlint-disable typescript/no-explicit-any */
/** A query value of any definition. */
export type AnyQueryInput = QueryInput<any>;
/** A filter of any definition. */
export type AnyWhereInput = WhereInput<any>;
/** A validated query of any definition: what a converter made from metadata takes. */
export type AnyValidatedQuery = ValidatedQuery<any>;
/* oxlint-enable typescript/no-explicit-any */
