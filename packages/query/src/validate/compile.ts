import * as v from "valibot";
import type { QueryLimits } from "../limits.js";
import type { FieldMetadata, QueryMetadata } from "../metadata.js";
import type { FieldKind, OperatorShape } from "../operators.js";

export interface CompiledField {
  readonly kind: FieldKind;
  /** Granted operators by wire name. A map has no inherited entries to find by mistake. */
  readonly operators: ReadonlyMap<string, OperatorShape>;
  readonly allowed: readonly unknown[] | undefined;
  readonly sortable: boolean;
  /** The field's own schema, where the source is a definition that has one. */
  readonly passes: ((value: unknown) => boolean) | undefined;
}

export interface Compiled {
  readonly fields: ReadonlyMap<string, CompiledField>;
  readonly limits: Readonly<Required<QueryLimits>>;
}

function isSchema(value: unknown): value is v.GenericSchema {
  return (
    typeof value === "object" &&
    value !== null &&
    "~run" in value &&
    typeof value["~run"] === "function"
  );
}

function check(field: FieldMetadata): ((value: unknown) => boolean) | undefined {
  const schema: unknown = "schema" in field ? field.schema : undefined;
  if (!isSchema(schema)) return undefined;
  return (value) => {
    try {
      return v.safeParse(schema, value).success;
    } catch {
      return false;
    }
  };
}

function compileField(field: FieldMetadata): CompiledField {
  return {
    kind: field.kind,
    operators: new Map(field.operators.map(({ name, shape }) => [name, shape])),
    allowed: field.allowedValues,
    sortable: field.sortable,
    passes: check(field),
  };
}

// A definition never changes once it is made, so what is worked out of one is kept with it.
const compiled = new WeakMap<QueryMetadata, Compiled>();

/** A definition or metadata as lookups, for the validator. */
export function compile(source: QueryMetadata): Compiled {
  const known = compiled.get(source);
  if (known !== undefined) return known;
  const fields = new Map(
    Object.entries(source.fields).map(([name, field]) => [name, compileField(field)]),
  );
  const made = { fields, limits: source.limits };
  compiled.set(source, made);
  return made;
}
