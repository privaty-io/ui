import {
  deserializeQuery,
  serializeQuery,
  validateQuery,
  type AnyQueryInput,
  type AnyValidatedQuery,
  type QueryIssue,
  type QueryMetadata,
} from "@privaty/query";
import { warn } from "../internal/warn.js";
import { listOf, textOf, whereOf } from "./list.js";
import { fragmentOf, planPresets } from "./presets.js";
import { read, type Plan } from "./reading.js";
import { searchable } from "./search.js";
import type { AnyQueryStateOptions } from "./types.js";

/** What is worked out of the options once: who contributes what, and what the view starts with. */
export interface Setup extends Plan {
  definition: QueryMetadata;
  paginated: boolean;
  /** The rows of a page where a value says none. */
  pageSize: number;
  pageSizeOptions: readonly number[] | undefined;
  /** What the view shows before anybody has done anything. */
  starting: AnyValidatedQuery;
  startingText: string;
  /** The key of the starting filter's reading: what `filtered` is measured against. */
  startingKey: string;
}

function checked(definition: QueryMetadata, value: AnyQueryInput): AnyValidatedQuery | undefined {
  const result = validateQuery(definition, value);
  return result.valid ? result.query : undefined;
}

function pageSizeOf(options: AnyQueryStateOptions): number {
  const { limits } = options.definition;
  const given = options.pageSize ?? limits.defaultLimit;
  if (Number.isInteger(given) && given >= 1 && given <= limits.maxLimit) return given;
  warn("createQueryState", `pageSize is a whole number from 1 to the definition's maxLimit.`);
  return limits.defaultLimit;
}

/**
 * A value as a view of these options holds it: a paged view always has a limit, and a view
 * that is not paged has no offset.
 */
export function fitted(
  setup: Pick<Setup, "definition" | "paginated" | "pageSize">,
  value: AnyValidatedQuery,
): AnyValidatedQuery {
  const { offset, ...rest } = value;
  if (setup.paginated) {
    if (value.limit !== undefined) return value;
    return checked(setup.definition, { ...value, limit: setup.pageSize }) ?? value;
  }
  return offset === undefined ? value : (checked(setup.definition, rest) ?? value);
}

// The initial value, with the fragment of every preset in its initial state that the filter
// does not hold already.
function startingValue(
  options: AnyQueryStateOptions,
  setup: Omit<Setup, "starting" | "startingText" | "startingKey">,
) {
  const { definition } = setup;
  const initial = checked(definition, options.initialValue ?? {});
  if (initial === undefined) warn("createQueryState", "the definition refuses initialValue.");
  const nodes = [...listOf(initial?.where)];
  const held = new Set(nodes.map((node) => textOf(node)));
  for (const preset of setup.presets) {
    const fragment = fragmentOf(preset, preset.initial);
    if (fragment !== undefined && !held.has(fragment.text)) nodes.push(fragment.node);
  }
  const value: AnyQueryInput = { ...initial };
  const where = whereOf(nodes);
  if (where !== undefined) value.where = where;
  const whole = checked(definition, value);
  if (whole === undefined) {
    warn("createQueryState", "the definition refuses the starting value with its presets.");
  }
  return fitted(setup, whole ?? initial ?? emptyOf(definition));
}

// The empty query is valid for every definition: what refuses it is no definition.
function emptyOf(definition: QueryMetadata): AnyValidatedQuery {
  const empty = checked(definition, {});
  if (empty === undefined)
    throw new Error("createQueryState: `definition` is no query definition.");
  return empty;
}

/** Reads the options of a state. Says what is wrong with them, in development. */
export function setupOf(options: AnyQueryStateOptions): Setup {
  const definition: QueryMetadata = options.definition;
  const presets = planPresets(definition, options.presets ?? []);
  const most = definition.limits.maxLimit;
  const base = {
    definition,
    paginated: options.paginated ?? true,
    pageSize: pageSizeOf(options),
    pageSizeOptions: options.pageSizeOptions?.filter((size) => size <= most),
    presets,
    fragments: new Set(presets.flatMap((plan) => plan.fragments.map(([, { text }]) => text))),
    searchFields: searchable(definition, options.searchFields ?? []),
  };
  const starting = startingValue(options, base);
  return {
    ...base,
    starting,
    startingText: serializeQuery(starting),
    startingKey: read(starting.where, base).key,
  };
}

export interface Resolved {
  value: AnyValidatedQuery;
  issues: readonly QueryIssue[];
}

/** What a view holds for a text from its address: the starting value for none. */
export function resolve(setup: Setup, text: string | null | undefined): Resolved {
  if (text === null || text === undefined || text === "") {
    return { value: setup.starting, issues: [] };
  }
  const result = deserializeQuery(setup.definition, text);
  return result.valid
    ? { value: fitted(setup, result.query), issues: [] }
    : { value: setup.starting, issues: result.issues };
}
