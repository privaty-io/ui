import type { AnyWhereInput, QueryMetadata } from "@privaty/query";
import { warn } from "../internal/warn.js";

// The quick search in a filter: one `or` list with `contains` on each search field, all with
// one text. An `or` list for a single field as well: a condition is never one, so a search and
// a "contains" chip on the same field stay two things.

/** The search fields a definition can search in. One that cannot is left out, and said. */
export function searchable(definition: QueryMetadata, fields: readonly string[]): string[] {
  return [...new Set(fields)].filter((name) => {
    const field = Object.hasOwn(definition.fields, name) ? definition.fields[name] : undefined;
    const granted = field?.operators.some((operator) => operator.name === "contains") ?? false;
    if (!granted) {
      warn("createQueryState", `the search field "${name}" does not grant "contains".`);
    }
    return granted;
  });
}

/** The node of a search for a text. */
export function searchNode(fields: readonly string[], text: string): AnyWhereInput {
  return { or: fields.map((name) => ({ [name]: { contains: text } })) };
}

function onlyMember(value: unknown): [string, unknown] | undefined {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return undefined;
  const entries = Object.entries(value).filter(([, member]) => member !== undefined);
  return entries.length === 1 ? entries.at(0) : undefined;
}

// The field and the text of `{ field: { contains: text } }`.
function containsOf(node: unknown): [string, string] | undefined {
  const [field, condition] = onlyMember(node) ?? [];
  const [operator, text] = onlyMember(condition) ?? [];
  return field !== undefined && operator === "contains" && typeof text === "string"
    ? [field, text]
    : undefined;
}

/** The text a node searches for, when it is the search over exactly these fields. */
export function searchTextOf(node: AnyWhereInput, fields: readonly string[]): string | undefined {
  const [group, list] = onlyMember(node) ?? [];
  if (group !== "or" || !Array.isArray(list) || fields.length === 0) return undefined;
  const found = list.map((entry: unknown) => containsOf(entry));
  const names = new Set(found.map((entry) => entry?.at(0)));
  const texts = new Set(found.map((entry) => entry?.at(1)));
  const [text] = texts;
  const exact = found.length === fields.length && fields.every((name) => names.has(name));
  return exact && texts.size === 1 ? text : undefined;
}
