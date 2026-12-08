import { issue, type QueryIssue } from "./issues.js";
import type { QueryMetadata } from "./metadata.js";
import type { OperatorName } from "./operators.js";
import type { AnyWhereInput } from "./query.js";
import { compile } from "./validate/compile.js";
import { checkOperand } from "./validate/operand.js";
import { isRecord, membersOf } from "./values.js";

/** One field, operator and operand: what a filter bar shows as a chip. */
export interface Condition {
  field: string;
  operator: OperatorName;
  /** The operand: a value, a list, a string, or `true` for a flag operator. */
  value: unknown;
}

function isOperator(name: string): name is OperatorName {
  return name !== "and" && name !== "or" && name !== "not";
}

function read(node: unknown, into: Condition[]): boolean {
  if (!isRecord(node)) return false;
  for (const [name, value] of membersOf(node)) {
    if (name === "or" || name === "not") return false;
    if (name === "and") {
      if (!Array.isArray(value)) return false;
      const nodes: unknown[] = value;
      if (!nodes.every((inner) => read(inner, into))) return false;
    } else {
      if (!isRecord(value)) return false;
      for (const [operator, operand] of membersOf(value)) {
        if (isOperator(operator)) into.push({ field: name, operator, value: operand });
      }
    }
  }
  return true;
}

/**
 * A filter as a flat list of conditions that all hold, in the order they are written. `null`
 * for one that uses `or` or `not` anywhere: it cannot be shown as such a list. Does not
 * validate.
 */
export function toConditions(where: AnyWhereInput | undefined): Condition[] | null {
  if (where === undefined) return [];
  const conditions: Condition[] = [];
  return read(where, conditions) ? conditions : null;
}

/**
 * A filter in which every condition must hold. Each gets a node of its own, so two conditions
 * on one field never overwrite one another. Does not validate.
 */
export function fromConditions(conditions: readonly Condition[]): AnyWhereInput | undefined {
  const nodes = conditions.map(({ field, operator, value }) => ({
    [field]: { [operator]: value },
  }));
  const [first] = nodes;
  return nodes.length > 1 ? { and: nodes } : first;
}

function collect(source: QueryMetadata, condition: Condition): QueryIssue[] {
  const compiled = compile(source);
  const field = compiled.fields.get(condition.field);
  if (field === undefined) {
    return [issue("unknown-field", [condition.field], "The definition has no such field.")];
  }
  const { operator } = condition;
  const shape = field.operators.get(operator);
  const path = [condition.field, operator];
  if (shape === undefined) {
    return [issue("operator-not-granted", path, "The field does not grant this operator.")];
  }
  return checkOperand({ compiled, field, operator, shape, value: condition.value, path });
}

/**
 * The issues of one condition, by the rules `validateQuery` would apply to it; none when it is
 * valid. Paths start at the field. Never throws.
 */
export function validateCondition(
  source: QueryMetadata,
  condition: Condition,
): readonly QueryIssue[] {
  try {
    return collect(source, condition);
  } catch {
    return [issue("not-an-object", [], "The condition could not be read.")];
  }
}
