import type {
  AnyValidatedQuery,
  Fields,
  QueryDefinition,
  QueryIssue,
  ValidatedQuery,
} from "@privaty/query";
import { getUiConfig } from "@privaty/ui";
import { queryLabels } from "../config.js";
import { QueryStateCore } from "./query-state.svelte.js";
import { resolve, setupOf } from "./starting.js";
import type {
  AnyQueryState,
  AnyQueryStateOptions,
  PlainQueryMetadata,
  QueryState,
  QueryStateOptions,
} from "./types.js";

// Two signatures each: a definition gives a state typed by its fields, and metadata that came
// as data gives the state of any definition. The second refuses a definition, so that a
// mistake in the options of a typed state is not let through as "any".
type Typed<F extends Fields> = QueryStateOptions<NoInfer<F>> & { definition: QueryDefinition<F> };
type Plain = AnyQueryStateOptions & { definition: PlainQueryMetadata };

/**
 * The state of one list view. Call it in a component's script, never in a module: the state
 * belongs to one page, and on a server to one request.
 */
export function createQueryState<F extends Fields>(options: Typed<F>): QueryState<F>;
export function createQueryState(options: Plain): AnyQueryState;
export function createQueryState(options: AnyQueryStateOptions): AnyQueryState {
  // The labels a state hands out are those of the config in effect here: its hand-outs are
  // called in markup, where a config cannot be read.
  const config = getUiConfig();
  const state = new QueryStateCore(options, () => queryLabels(config).filterBar);
  $effect(() => () => {
    state.dispose();
  });
  return state;
}

/**
 * The value a view of these options starts with, or holds for a text from its address. It
 * needs no component, so a load function can fetch what the page is about to show.
 */
export function resolveQueryValue<F extends Fields>(
  options: Typed<F>,
  text?: string | null,
): { value: ValidatedQuery<F>; issues: readonly QueryIssue[] };
export function resolveQueryValue(
  options: Plain,
  text?: string | null,
): { value: AnyValidatedQuery; issues: readonly QueryIssue[] };
export function resolveQueryValue(
  options: AnyQueryStateOptions,
  text?: string | null,
): { value: AnyValidatedQuery; issues: readonly QueryIssue[] } {
  return resolve(setupOf(options), text);
}
