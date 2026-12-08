import type { ColumnEntry } from "../column/entry.js";
import type { TableEditorValues } from "./types.js";

// What an editor starts from, worked out from the columns. Nothing here touches the page.

/** The part of the form a column's control edits. */
export interface EditorField {
  /** The form path the control is wired to. */
  readonly name: string;
  /** The path of the range's end, in a range column. */
  readonly endName: string | undefined;
}

/** A value of the table's own: the key of a grouped entry, which no control edits. */
export interface EditorKey {
  readonly name: string;
  readonly value: string | number;
}

export interface EditorPlan {
  /** The field of each column that takes part, by the column's `field`. */
  readonly fields: ReadonlyMap<string, EditorField>;
  /** What the editor starts from, as the form holds it. */
  readonly values: TableEditorValues;
  readonly keys: readonly EditorKey[];
}

const place = /^\d+$/u;
const refused = new Set(["__proto__", "prototype", "constructor"]);

function isHolder(value: unknown): value is object {
  return typeof value === "object" && value !== null;
}

/** Writes `value` at a dotted path, making the lists and objects on the way. */
export function writeAt(root: object, path: string, value: unknown): void {
  const segments = path.split(".");
  if (segments.some((segment) => refused.has(segment))) return;
  let holder = root;
  for (const [at, segment] of segments.slice(0, -1).entries()) {
    if (!isHolder(Reflect.get(holder, segment))) {
      Reflect.set(holder, segment, place.test(segments.at(at + 1) ?? "") ? [] : {});
    }
    const next: unknown = Reflect.get(holder, segment);
    if (!isHolder(next)) return;
    holder = next;
  }
  Reflect.set(holder, segments.at(-1) ?? "", value);
}

function endOf(range: unknown, end: "start" | "end"): unknown {
  return isHolder(range) ? Reflect.get(range, end) : undefined;
}

/**
 * The fields and the starting values of an editor: for a new row from each column's
 * `createValue`, for a row from its `editValue`, or else from what the column shows of it.
 * A column without an `editor` takes no part.
 */
export function planOf<Row>(columns: readonly ColumnEntry<Row>[], row?: { row: Row }): EditorPlan {
  const fields = new Map<string, EditorField>();
  const values: TableEditorValues = {};
  const keys: EditorKey[] = [];
  // The entries of a list are numbered from 0 in the order of their columns, with no gaps.
  const counted = new Map<string, number>();
  for (const column of columns) {
    if (column.editor === undefined) continue;
    const held = row === undefined ? column.createValue : column.editValue(row.row);
    const group = column.editorGroup;
    if (group !== undefined) {
      const at = counted.get(group.field) ?? 0;
      counted.set(group.field, at + 1);
      const entry = `${group.field}.${String(at)}`;
      const name = `${entry}.${group.valueName ?? "value"}`;
      const key = { name: `${entry}.${group.keyName ?? "key"}`, value: group.key };
      keys.push(key);
      writeAt(values, key.name, key.value);
      writeAt(values, name, held);
      fields.set(column.field, { name, endName: undefined });
    } else if (column.editEndField === undefined) {
      const name = column.editField ?? column.field;
      writeAt(values, name, held);
      fields.set(column.field, { name, endName: undefined });
    } else {
      const name = column.editField ?? column.field;
      writeAt(values, name, endOf(held, "start"));
      writeAt(values, column.editEndField, endOf(held, "end"));
      fields.set(column.field, { name, endName: column.editEndField });
    }
  }
  return { fields, values, keys };
}
