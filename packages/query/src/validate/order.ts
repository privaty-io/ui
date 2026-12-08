import { issue, type QueryIssue, type QueryPath } from "../issues.js";
import { isRecord, membersOf } from "../values.js";
import type { Compiled } from "./compile.js";

function checkTerm(compiled: Compiled, term: unknown, path: QueryPath, seen: Set<string>) {
  if (!isRecord(term)) return [issue("not-an-object", path, "An order term is an object.")];
  const issues: QueryIssue[] = [];
  const members = new Map(membersOf(term));
  for (const name of members.keys()) {
    if (name !== "field" && name !== "direction") {
      issues.push(issue("unknown-member", [...path, name], "An order term has no such member."));
    }
  }
  const name = members.get("field");
  const place = [...path, "field"];
  if (name === undefined) {
    issues.push(issue("missing-member", place, "An order term names a field."));
  } else {
    const field = typeof name === "string" ? compiled.fields.get(name) : undefined;
    if (field === undefined || typeof name !== "string") {
      issues.push(issue("unknown-field", place, "The definition has no such field."));
    } else if (!field.sortable) {
      issues.push(issue("not-sortable", place, "Rows cannot be ordered by this field."));
    } else if (seen.has(name)) {
      issues.push(issue("duplicate-order-field", place, "The field orders the rows twice."));
    } else seen.add(name);
  }
  const direction = members.get("direction");
  if (direction !== undefined && direction !== "asc" && direction !== "desc") {
    const why = 'A direction is "asc" or "desc".';
    issues.push(issue("invalid-direction", [...path, "direction"], why));
  }
  return issues;
}

export function checkOrder(compiled: Compiled, orderBy: unknown): QueryIssue[] {
  const path: QueryPath = ["orderBy"];
  if (!Array.isArray(orderBy)) return [issue("not-a-list", path, "The order is a list of terms.")];
  if (orderBy.length === 0) return [issue("empty", path, "The order holds no term.")];
  const terms: unknown[] = orderBy;
  const seen = new Set<string>();
  // A list has no more terms than there are fields to name once, so each is looked at as far as
  // that many and no further.
  return terms
    .slice(0, compiled.fields.size + 1)
    .flatMap((term, index) => checkTerm(compiled, term, [...path, index], seen));
}
