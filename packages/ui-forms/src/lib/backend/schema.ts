import type { StandardSchemaV1 } from "@standard-schema/spec";
import type { FormIssue } from "./types.js";

type Segment = PropertyKey | StandardSchemaV1.PathSegment;

function keyOf(segment: Segment): PropertyKey {
  return typeof segment === "object" ? segment.key : segment;
}

/** A schema's issue as the form has issues: a dotted path, or `null` for the form. */
export function toFormIssue(issue: StandardSchemaV1.Issue): FormIssue {
  const path = (issue.path ?? []).map((segment) => String(keyOf(segment))).join(".");
  return { path: path === "" ? null : path, message: issue.message };
}

/** Runs a schema over the values and gives its issues. The schema's output is not used. */
export async function check(
  schema: StandardSchemaV1<unknown, unknown>,
  values: unknown,
): Promise<readonly FormIssue[]> {
  const result = await schema["~standard"].validate(values);
  return (result.issues ?? []).map((issue) => toFormIssue(issue));
}
