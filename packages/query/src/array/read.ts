import type { FieldKind } from "../operators.js";
import { isValueOf } from "../values.js";

/** What a field holds in one row: a value of its kind, or null. */
export type Held = string | number | boolean | null;

export type Reader<Row> = (row: Row) => Held;

function held(value: unknown): Held {
  const plain =
    typeof value === "string" || typeof value === "number" || typeof value === "boolean";
  return plain ? value : null;
}

function named(row: unknown, name: string): unknown {
  return typeof row === "object" && row !== null ? Reflect.get(row, name) : undefined;
}

/**
 * Reads one field from a row: through its accessor, or as the row's property of that name.
 * `null` and `undefined` are null. Anything else has to be of the field's kind, and a value
 * that is not (a `Date` is the usual one) throws, naming the field: read as null it would hide
 * the mistake as a filter that finds nothing.
 */
export function readerOf<Row>(
  name: string,
  kind: FieldKind,
  accessor: ((row: Row) => unknown) | undefined,
): Reader<Row> {
  return (row) => {
    const value = accessor === undefined ? named(row, name) : accessor(row);
    if (value === null || value === undefined) return null;
    if (!isValueOf(kind, value)) {
      throw new Error(`arrayQuery: a row's value for "${name}" is no ${kind} value.`);
    }
    return held(value);
  };
}

/** The order of two values of one kind. Strings by code unit, as the language compares them. */
export function order(first: Held, second: unknown): number {
  if (typeof first === "number" && typeof second === "number") return Math.sign(first - second);
  if (typeof first === "boolean" && typeof second === "boolean") {
    return Number(first) - Number(second);
  }
  if (typeof first === "string" && typeof second === "string") {
    if (first === second) return 0;
    return first < second ? -1 : 1;
  }
  throw new Error("arrayQuery: an operand is of another kind than its field.");
}
