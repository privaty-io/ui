import type { ArrayQueryOptions } from "@privaty/query/array";
import { filterBarLabels, type FilterBarLabels } from "../config.js";
import { applyQuery } from "./apply.js";
import { handlersOf, paginationProps, tableProps, type Handlers } from "./bindings.js";
import { SearchTyping } from "./typing.svelte.js";
import type {
  AnyQueryState,
  AnyQueryStateOptions,
  QueryPaginationProps,
  QueryResult,
  QueryResultFacts,
  QuerySearchProps,
  QueryTableProps,
} from "./types.js";
import { QueryValue } from "./value.svelte.js";

/**
 * The state behind `createQueryState`: the value, and what it hands a table, a pagination
 * control, a search field and rows held in the browser.
 */
export class QueryStateCore extends QueryValue implements AnyQueryState {
  readonly handlers: Handlers = handlersOf(this);
  readonly #typing: SearchTyping;

  /** `labels` reads the labels of the config around the state: the package's own without one. */
  constructor(
    options: AnyQueryStateOptions,
    labels: () => FilterBarLabels = () => filterBarLabels,
  ) {
    super(options);
    this.#typing = new SearchTyping(this, options.searchDebounce ?? 300, labels);
  }

  table(result?: QueryResultFacts): QueryTableProps {
    return tableProps(this, result);
  }

  pagination(result?: QueryResultFacts): QueryPaginationProps {
    return paginationProps(this, result);
  }

  search(): QuerySearchProps {
    return this.#typing.props;
  }

  apply<Row>(
    rows: readonly Row[],
    accessors?: Record<string, (row: Row) => unknown>,
    options?: ArrayQueryOptions,
  ): QueryResult<Row> {
    return applyQuery(this, rows, accessors, options);
  }

  /** Lets go of what waits: a search that was typed and not written yet. */
  dispose(): void {
    this.#typing.dispose();
  }
}
