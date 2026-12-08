import { isRecord, membersOf } from "../values.js";
import { nullTests, tests } from "./operators.js";
import type { Reader } from "./read.js";

/** True, false, or unknown: what a part of a filter says of a row. */
export type Truth = boolean | null;
export type Rule<Row> = (row: Row) => Truth;

export interface BoundField<Row> {
  readonly read: Reader<Row>;
  /** Whether the three fragment operators ignore case for this field. */
  readonly insensitive: boolean;
}

export interface Bound<Row> {
  readonly fields: ReadonlyMap<string, BoundField<Row>>;
  readonly maxDepth: number;
}

function all<Row>(rules: readonly Rule<Row>[]): Rule<Row> {
  return (row) => {
    let result: Truth = true;
    for (const rule of rules) {
      const said = rule(row);
      if (said === false) return false;
      if (said === null) result = null;
    }
    return result;
  };
}

function any<Row>(rules: readonly Rule<Row>[]): Rule<Row> {
  return (row) => {
    let result: Truth = false;
    for (const rule of rules) {
      const said = rule(row);
      if (said === true) return true;
      if (said === null) result = null;
    }
    return result;
  };
}

function operatorRule<Row>(field: BoundField<Row>, name: string, operand: unknown): Rule<Row> {
  const asked = nullTests.get(name);
  if (asked !== undefined) return (row) => asked(field.read(row));
  const test = tests.get(name)?.(operand, field.insensitive);
  if (test === undefined) throw new Error(`arrayQuery: "${name}" is no operator.`);
  return (row) => {
    const held = field.read(row);
    return held === null ? null : test(held);
  };
}

function conditionRule<Row>(field: BoundField<Row>, condition: unknown): Rule<Row> {
  if (!isRecord(condition)) throw new Error("arrayQuery: a condition is no object.");
  return all(membersOf(condition).map(([name, operand]) => operatorRule(field, name, operand)));
}

function listOf(value: unknown): unknown[] {
  if (!Array.isArray(value)) throw new TypeError("arrayQuery: a group is no list.");
  const nodes: unknown[] = value;
  return nodes;
}

/**
 * The rule of one node of a filter. The query is said to be validated, and that is a claim of
 * the types alone: a field or an operator that is not among this converter's own throws.
 */
export function nodeRule<Row>(bound: Bound<Row>, node: unknown, depth = 0): Rule<Row> {
  if (!isRecord(node)) throw new Error("arrayQuery: a node of the filter is no object.");
  if (depth > bound.maxDepth) throw new Error("arrayQuery: the filter is nested too deep.");
  const inner = (value: unknown): Rule<Row> => nodeRule(bound, value, depth + 1);
  const rules = membersOf(node).map(([name, value]): Rule<Row> => {
    if (name === "and") return all(listOf(value).map((entry) => inner(entry)));
    if (name === "or") return any(listOf(value).map((entry) => inner(entry)));
    if (name === "not") {
      const rule = inner(value);
      return (row) => {
        const said = rule(row);
        return said === null ? null : !said;
      };
    }
    const field = bound.fields.get(name);
    if (field === undefined) throw new Error(`arrayQuery: no field "${name}" is bound.`);
    return conditionRule(field, value);
  });
  return all(rules);
}
