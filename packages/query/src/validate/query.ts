import type { QueryDefinition } from "../definition.js";
import { issue, type QueryIssue, type QueryValidation } from "../issues.js";
import type { QueryMetadata } from "../metadata.js";
import type { Fields, ValidatedQuery } from "../query.js";
import { isRecord, membersOf } from "../values.js";
import { type Compiled, compile } from "./compile.js";
import { checkOrder } from "./order.js";
import { checkWhere } from "./where.js";

function whole(value: unknown, least: number, most: number): boolean {
  return typeof value === "number" && Number.isInteger(value) && value >= least && value <= most;
}

function checkMember(compiled: Compiled, name: string, value: unknown): QueryIssue[] {
  const { limits } = compiled;
  if (name === "where") return checkWhere(compiled, value);
  if (name === "orderBy") return checkOrder(compiled, value);
  if (name === "limit") {
    const why = "The limit is a whole number from 1 to the definition's largest.";
    return whole(value, 1, limits.maxLimit) ? [] : [issue("invalid-limit", ["limit"], why)];
  }
  if (name === "offset") {
    const why = "The offset is a whole number from 0 to the definition's largest.";
    return whole(value, 0, limits.maxOffset) ? [] : [issue("invalid-offset", ["offset"], why)];
  }
  return [issue("unknown-member", [name], "A query has no such member.")];
}

function collect(compiled: Compiled, input: unknown): QueryIssue[] {
  if (!isRecord(input)) return [issue("not-an-object", [], "A query is an object.")];
  return membersOf(input).flatMap(([name, value]) => checkMember(compiled, name, value));
}

/**
 * Checks a whole query against a definition, or against metadata, by the rules of the wire
 * format. It never throws, whatever it is given, and gives the input back unchanged.
 *
 * Given metadata it cannot run a field's own `schema`: the server's validation is then what
 * catches a value only a schema would refuse.
 */
export function validateQuery<F extends Fields>(
  definition: QueryDefinition<F>,
  input: unknown,
): QueryValidation<F>;
export function validateQuery(metadata: QueryMetadata, input: unknown): QueryValidation;
export function validateQuery(source: QueryMetadata, input: unknown): QueryValidation {
  const compiled = compile(source);
  let issues: QueryIssue[] = [];
  try {
    issues = collect(compiled, input);
  } catch {
    // An object that throws as it is read (a getter, a proxy) is no JSON data.
    issues = [issue("not-an-object", [], "The query could not be read.")];
  }
  if (issues.length > 0) return { valid: false, issues };
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- this is where the mark is given: the input has passed every rule
  return { valid: true, query: input as ValidatedQuery };
}
