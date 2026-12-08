import type { QueryDefinition } from "./definition.js";
import { issue, type QueryValidation } from "./issues.js";
import type { QueryMetadata } from "./metadata.js";
import type { AnyQueryInput, Fields } from "./query.js";
import { validateQuery } from "./validate/query.js";
import { isRecord, membersOf, within } from "./values.js";

// JSON in the canonical form of RFC 8785: members sorted by name, no whitespace, and numbers
// and strings as the language itself writes them.
function canonical(value: unknown): string | undefined {
  if (Array.isArray(value)) {
    const entries: unknown[] = value;
    return `[${entries.map((entry) => canonical(entry) ?? "null").join(",")}]`;
  }
  if (!isRecord(value)) return JSON.stringify(value);
  const members = membersOf(value)
    .toSorted(([first], [second]) => (first < second ? -1 : 1))
    .flatMap(([name, member]) => {
      const text = canonical(member);
      return text === undefined ? [] : [`${JSON.stringify(name)}:${text}`];
    });
  return `{${members.join(",")}}`;
}

/**
 * A query as text, for a URL, a cache key or storage. Equal queries give equal text, and the
 * empty query gives the empty string, so that a parameter can be dropped. Encoding for a URL
 * is the platform's.
 */
export function serializeQuery(query: AnyQueryInput | undefined): string {
  const text = query === undefined ? undefined : canonical(query);
  return text === undefined || text === "{}" ? "" : text;
}

function parsed(text: string): { value: unknown } | undefined {
  try {
    const value: unknown = JSON.parse(text);
    return { value };
  } catch {
    return undefined;
  }
}

/**
 * Reads a query from text and validates it, always: text from a URL is the least trusted input
 * there is. A missing or empty text is the valid empty query.
 */
export function deserializeQuery<F extends Fields>(
  definition: QueryDefinition<F>,
  text: string | null | undefined,
): QueryValidation<F>;
export function deserializeQuery(
  metadata: QueryMetadata,
  text: string | null | undefined,
): QueryValidation;
export function deserializeQuery(
  source: QueryMetadata,
  text: string | null | undefined,
): QueryValidation {
  if (text === null || text === undefined || text === "") return validateQuery(source, {});
  if (typeof text !== "string" || !within(text, source.limits.maxTextLength)) {
    const why = "The text is longer than the definition allows.";
    return { valid: false, issues: [issue("text-too-long", [], why)] };
  }
  const read = parsed(text);
  if (read === undefined) {
    return { valid: false, issues: [issue("malformed-text", [], "The text is not JSON.")] };
  }
  return validateQuery(source, read.value);
}
