import type { FormIssue } from "../../backend/types.js";
import type { ContractAnswer } from "./world.js";

// The issues the contract tests have the rules find and the server refuse with.

export const short: FormIssue = { path: "name", message: "Too short" };
export const taken: FormIssue = { path: "name", message: "Taken" };
/** At a place in a list, and at no field at all. */
export const unknown: FormIssue = { path: "lines.1.sku", message: "No such article" };
export const closed: FormIssue = { path: null, message: "Closed" };

/** The same issues in an order of their own: a backend may hand them out in any. */
export function sorted(issues: readonly FormIssue[]): FormIssue[] {
  return issues.toSorted((first, second) => first.message.localeCompare(second.message));
}

/** A server that refuses a submission with these, and finds nothing when it only validates. */
export function refuse(
  ...issues: FormIssue[]
): (values: unknown, validateOnly: boolean) => ContractAnswer {
  return (_values, validateOnly) => (validateOnly ? {} : { issues });
}
