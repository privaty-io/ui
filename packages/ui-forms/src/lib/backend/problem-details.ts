import type { FormErrorMapper, FormIssue } from "./types.js";

type Dictionary = Record<string, unknown>;

function isDictionary(value: unknown): value is Dictionary {
  return typeof value === "object" && value !== null;
}

// A property of an error can be a getter that throws. It counts as absent.
function read(holder: unknown, key: string): unknown {
  if (!isDictionary(holder)) return undefined;
  try {
    return holder[key];
  } catch {
    return undefined;
  }
}

function message(entry: unknown): string | null {
  const text = read(entry, "message");
  return typeof text === "string" && text !== "" ? text : null;
}

/** The list of errors of a problem-details document, when `candidate` is one that has any. */
function errorsOf(candidate: unknown): readonly unknown[] | null {
  const errors = read(candidate, "errors");
  if (!Array.isArray(errors)) return null;
  const list: readonly unknown[] = errors;
  return list.some((entry) => message(entry) !== null) ? list : null;
}

const elsewhere = new Set(["query", "path", "header", "cookie"]);

/** `body.items[0].name` as `items.0.name`. `null`: the value was no field of the form. */
function pathOf(location: unknown): string | null {
  if (typeof location !== "string" || location === "") return null;
  const segments = location.replaceAll(/\[(\d+)\]/gu, ".$1").split(".");
  const [first] = segments;
  if (first !== undefined && elsewhere.has(first)) return null;
  const inBody = first === "body" ? segments.slice(1) : segments;
  const path = inBody.filter((segment) => segment !== "").join(".");
  return path === "" ? null : path;
}

function candidates(error: unknown): unknown[] {
  const places = ["body", "data", "error", "cause"].map((key) => read(error, key));
  return [error, ...places, read(read(error, "response"), "data")];
}

/**
 * Reads an error response in the problem-details format (RFC 9457) with a list of `errors`, each
 * `{ message, location }`, as issues. It looks at the thrown value, then at its `body`, `data`,
 * `error` and `cause`, then at `response.data`, and takes the first that has such a list. The
 * status plays no part, and `detail` and `title` are never shown.
 *
 * Wrap it for another format: `mapError: (error) => mine(error) ?? mapProblemDetails(error)`.
 */
export const mapProblemDetails: FormErrorMapper = (error) => {
  for (const candidate of candidates(error)) {
    const errors = errorsOf(candidate);
    if (errors === null) continue;
    const issues: FormIssue[] = [];
    for (const entry of errors) {
      const text = message(entry);
      if (text !== null) issues.push({ path: pathOf(read(entry, "location")), message: text });
    }
    return issues;
  }
  return null;
};
