import { issue, type QueryIssue, type QueryPath } from "../issues.js";
import type { OperatorShape } from "../operators.js";
import { isPattern, isValueOf, within } from "../values.js";
import type { Compiled, CompiledField } from "./compile.js";

/** One operand at its place in a query, with what it is checked against. */
export interface Operand {
  readonly compiled: Compiled;
  readonly field: CompiledField;
  readonly operator: string;
  readonly shape: OperatorShape;
  readonly value: unknown;
  readonly path: QueryPath;
}

function tooLong(path: QueryPath): QueryIssue {
  return issue("string-too-long", path, "The text is longer than the definition allows.");
}

function invalid(path: QueryPath, why: string): QueryIssue {
  return issue("invalid-value", path, why);
}

function checkValue(given: Operand, value: unknown, path: QueryPath): QueryIssue[] {
  const { compiled, field } = given;
  if (typeof value === "string" && !within(value, compiled.limits.maxStringLength)) {
    return [tooLong(path)];
  }
  if (!isValueOf(field.kind, value)) {
    return [invalid(path, `The operand is no ${field.kind} value.`)];
  }
  if (field.allowed !== undefined && !field.allowed.includes(value)) {
    return [invalid(path, "The operand is not among the field's allowed values.")];
  }
  if (field.passes?.(value) === false) {
    return [invalid(path, "The operand does not pass the field's own check.")];
  }
  return [];
}

function checkList(given: Operand): QueryIssue[] {
  const { value, path, compiled } = given;
  if (!Array.isArray(value)) {
    return [issue("not-a-list", path, `"${given.operator}" takes a list.`)];
  }
  if (value.length === 0) return [issue("empty", path, "The list holds no value.")];
  if (value.length > compiled.limits.maxListLength) {
    return [issue("list-too-long", path, "The list is longer than the definition allows.")];
  }
  const entries: unknown[] = value;
  return entries.flatMap((entry, index) => checkValue(given, entry, [...path, index]));
}

function checkText(given: Operand): QueryIssue[] {
  const { value, path, operator, compiled } = given;
  if (typeof value !== "string") return [invalid(path, `"${operator}" takes a text.`)];
  if (!within(value, compiled.limits.maxStringLength)) return [tooLong(path)];
  const isLike = operator === "like" || operator === "ilike";
  if (isLike && !isPattern(value)) {
    return [invalid(path, "The pattern ends in a backslash that escapes nothing.")];
  }
  return [];
}

/** The issues of one operand, for the shape of its operator. */
export function checkOperand(given: Operand): QueryIssue[] {
  if (given.shape === "value") return checkValue(given, given.value, given.path);
  if (given.shape === "list") return checkList(given);
  if (given.shape === "text") return checkText(given);
  return given.value === true
    ? []
    : [invalid(given.path, `"${given.operator}" takes the value true.`)];
}
