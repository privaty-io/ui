import type { QueryLimits } from "./limits.js";
import type { FieldKind, OperatorName, OperatorShape } from "./operators.js";

/** What a user interface, a validator and a converter read of one field. Plain data. */
export interface FieldMetadata {
  readonly kind: FieldKind;
  /** In display order: list them in this order, preselect the first. */
  readonly operators: readonly { readonly name: OperatorName; readonly shape: OperatorShape }[];
  readonly sortable: boolean;
  readonly allowedValues?: readonly (string | number | boolean)[];
}

/**
 * The plain facts of a definition. Every definition is one, with no conversion, and what works
 * with any definition takes this.
 */
export interface QueryMetadata {
  readonly version: 1;
  readonly fields: Readonly<Record<string, FieldMetadata>>;
  readonly limits: Readonly<Required<QueryLimits>>;
}

function describeField(field: FieldMetadata): FieldMetadata {
  const facts = {
    kind: field.kind,
    operators: field.operators.map(({ name, shape }) => ({ name, shape })),
    sortable: field.sortable,
  };
  return field.allowedValues === undefined
    ? facts
    : { ...facts, allowedValues: [...field.allowedValues] };
}

/**
 * A definition's facts as data that survives JSON: what a server sends to a front end that does
 * not share its code. Schemas are left out.
 */
export function describeQuery(definition: QueryMetadata): QueryMetadata {
  const fields = Object.entries(definition.fields).map(([name, field]): [string, FieldMetadata] => [
    name,
    describeField(field),
  ]);
  return { version: 1, fields: Object.fromEntries(fields), limits: { ...definition.limits } };
}
