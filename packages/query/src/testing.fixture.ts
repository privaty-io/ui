import { readFileSync } from "node:fs";
import { defineQuery, type QueryDefinition } from "./definition.js";
import { field, type FieldDefinition } from "./fields.js";
import type { QueryMetadata } from "./metadata.js";
import * as operators from "./operators.js";

export interface ValidationCase {
  name: string;
  query?: unknown;
  text?: string;
  valid: boolean;
  code?: string;
  path?: (string | number)[];
}

export interface SemanticsCase {
  name: string;
  query: { orderBy?: unknown };
  ids: number[];
}

export interface Suite<Case> {
  name: string;
  definition: QueryMetadata;
  rows: { id: number }[];
  cases: Case[];
}

function read<Case>(file: string): Suite<Case>[] {
  const text = readFileSync(new URL(`../fixtures/${file}.json`, import.meta.url), "utf8");
  return (JSON.parse(text) as { suites: Suite<Case>[] }).suites;
}

export const validationSuites = read<ValidationCase>("validation");
export const semanticsSuites = read<SemanticsCase>("semantics");

/** Every case of a kind of fixture, with the suite it stands in. */
export function casesOf<Case extends { name: string }>(
  suites: Suite<Case>[],
): [string, Suite<Case>, Case][] {
  return suites.flatMap((suite) =>
    suite.cases.map((given): [string, Suite<Case>, Case] => [
      `${suite.name}: ${given.name}`,
      suite,
      given,
    ]),
  );
}

const byName = new Map(
  [
    operators.eq,
    operators.ne,
    operators.gt,
    operators.gte,
    operators.lt,
    operators.lte,
    operators.isIn,
    operators.notIn,
    operators.contains,
    operators.startsWith,
    operators.endsWith,
    operators.like,
    operators.ilike,
    operators.isNull,
    operators.isNotNull,
  ].map((operator): [string, operators.AnyOperator] => [operator.name, operator]),
);

const made = new Map<QueryMetadata, QueryDefinition>();

/** A definition with the facts of some metadata, as a project would have written it. */
export function definitionOf(metadata: QueryMetadata): QueryDefinition {
  const known = made.get(metadata);
  if (known !== undefined) return known;
  const fields = Object.entries(metadata.fields).map(([name, facts]): [string, FieldDefinition] => [
    name,
    field({
      kind: facts.kind,
      operators: facts.operators.map(({ name: granted }) => byName.get(granted)) as never,
      allowedValues: facts.allowedValues,
      sortable: facts.sortable,
    }),
  ]);
  const definition: QueryDefinition = defineQuery(Object.fromEntries(fields), metadata.limits);
  made.set(metadata, definition);
  return definition;
}

/** The cheese counter of the specs, for tests that want a definition with its types. */
export const productQuery = defineQuery({
  name: field({ kind: "string" }),
  price: field({
    kind: "number",
    operators: [...operators.numberOperators, ...operators.nullable],
  }),
  category: field({
    kind: "string",
    allowedValues: ["cheese", "wine", "bread"],
    operators: operators.scalar,
    sortable: false,
  }),
  addedOn: field({ kind: "date" }),
  organic: field({ kind: "boolean" }),
});
