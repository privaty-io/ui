import type { FormIssue } from "../backend/types.js";

export interface AssignedIssues {
  /** By the path of the mounted field each belongs to. */
  fields: ReadonlyMap<string, readonly FormIssue[]>;
  /** Those that belong to no mounted field, and those without a path. */
  form: readonly FormIssue[];
}

/**
 * The mounted field an issue belongs to: the one at its path, or failing that the one whose path
 * is the longest start of it, so that `tags.2` goes to the field wired to `tags`.
 */
export function ownerOf(path: string | null, mounted: ReadonlySet<string>): string | null {
  if (path === null) return null;
  let candidate = path;
  while (candidate !== "") {
    if (mounted.has(candidate)) return candidate;
    candidate = candidate.slice(0, Math.max(candidate.lastIndexOf("."), 0));
  }
  return null;
}

export function assign(issues: readonly FormIssue[], mounted: ReadonlySet<string>): AssignedIssues {
  const fields = new Map<string, FormIssue[]>();
  const form: FormIssue[] = [];
  for (const issue of issues) {
    const owner = ownerOf(issue.path, mounted);
    if (owner === null) form.push(issue);
    else fields.set(owner, [...(fields.get(owner) ?? []), issue]);
  }
  return { fields, form };
}
