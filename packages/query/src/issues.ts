import type { Fields, ValidatedQuery } from "./query.js";

/** The codes of the wire format's issue table. They are stable; messages are not. */
export type QueryIssueCode =
  | "not-an-object"
  | "not-a-list"
  | "unknown-member"
  | "missing-member"
  | "unknown-field"
  | "operator-not-granted"
  | "invalid-value"
  | "empty"
  | "too-deep"
  | "too-many-conditions"
  | "list-too-long"
  | "string-too-long"
  | "not-sortable"
  | "duplicate-order-field"
  | "invalid-direction"
  | "invalid-limit"
  | "invalid-offset"
  | "text-too-long"
  | "malformed-text";

export type QueryPath = (string | number)[];

export interface QueryIssue {
  code: QueryIssueCode;
  /** Member names and list indexes from the root of the query to the offending member. */
  path: QueryPath;
  /** English, for developers. Never contains an operand. */
  message: string;
}

export type QueryValidation<F extends Fields = Fields> =
  | { valid: true; query: ValidatedQuery<F> }
  | { valid: false; issues: readonly QueryIssue[] };

export function issue(code: QueryIssueCode, path: QueryPath, message: string): QueryIssue {
  return { code, path, message };
}
