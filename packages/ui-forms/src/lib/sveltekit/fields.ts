import type { FormIssue, FormValueKind } from "../backend/types.js";

// The fields of a remote form, reached by dotted path. They are a proxy that makes a field of
// whatever is asked of it, so nothing here can tell a field that is there from one that is not.

function isHolder(value: unknown): value is object {
  return (typeof value === "object" && value !== null) || typeof value === "function";
}

function member(holder: unknown, key: string): unknown {
  return isHolder(holder) ? Reflect.get(holder, key) : undefined;
}

function call(holder: unknown, key: string, ...given: unknown[]): unknown {
  const method = member(holder, key);
  if (typeof method !== "function") return undefined;
  const answer: unknown = Reflect.apply(method, holder, given);
  return answer;
}

function fieldAt(fields: unknown, path: string): unknown {
  let field = fields;
  for (const segment of path.split(".")) field = member(field, segment);
  return field;
}

// The kind of input whose name the framework reads a value of this kind back from.
const inputs = {
  string: "text",
  number: "number",
  boolean: "checkbox",
  "string-list": "select multiple",
  "number-list": "select multiple",
} as const;

/**
 * The name the framework reads the field at `path` from. It holds the type of the value and
 * the id of the form, so a name written by hand is refused by the framework.
 */
export function nameOf(fields: unknown, path: string, kind: FormValueKind): string {
  const name = member(call(fieldAt(fields, path), "as", inputs[kind]), "name");
  if (typeof name !== "string") throw new TypeError(`Form: the remote form names no "${path}".`);
  // The framework names no list of numbers itself, and reads one by this name.
  return kind === "number-list" ? `n:${name}` : name;
}

/** Keeps the framework's own copy of a value in step with a control that fires no event. */
export function setField(fields: unknown, path: string, value: unknown): void {
  // A list is copied: the framework's state is not to be edited through the controller's.
  const given: unknown = Array.isArray(value) ? value.map((entry: unknown) => entry) : value;
  call(fieldAt(fields, path), "set", given ?? undefined);
}

function toIssue(found: unknown): FormIssue | null {
  const [message, path] = [member(found, "message"), member(found, "path")];
  if (typeof message !== "string") return null;
  const dotted = Array.isArray(path) ? path.map(String).join(".") : "";
  return { path: dotted === "" ? null : dotted, message };
}

/** Every issue the framework holds for the form, the browser's and the server's alike. */
export function issuesOf(fields: unknown): FormIssue[] {
  const all = call(fields, "allIssues");
  if (!Array.isArray(all)) return [];
  return all.map((found: unknown) => toIssue(found)).filter((issue) => issue !== null);
}
