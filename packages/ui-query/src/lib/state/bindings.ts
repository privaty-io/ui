import { BROWSER } from "esm-env";
import { warn } from "../internal/warn.js";
import type { QueryStateCore } from "./query-state.svelte.js";
import type {
  QueryPaginationProps,
  QueryResultFacts,
  QuerySortTerm,
  QueryTableProps,
} from "./types.js";

// What a state hands a table and a pagination control: plain values with their callbacks, which
// is what a spread can carry. A spread asks for the object again for every prop it reads, so
// what stays the same from one read to the next is made once.

export interface Handlers {
  sort: QueryTableProps["onsortchange"];
  tablePage: QueryTableProps["onpagechange"];
  page: QueryPaginationProps["onpagechange"];
  pageSize: (pageSize: number) => void;
}

/** The callbacks of one state, made once. */
export function handlersOf(state: QueryStateCore): Handlers {
  return {
    sort: (sort) => {
      // A callback cannot refuse a press: the header shows an order the rows do not have.
      const refused = sort.find((term) => !state.canSort(term.field));
      if (refused === undefined) {
        state.order(
          sort.map(({ field, direction }) => ({ field, direction })),
          "sort",
        );
        return;
      }
      warn(
        "QueryState",
        `rows cannot be ordered by "${refused.field}", and the press is ignored. Mark a column sortable only where canSort() says so.`,
      );
    },
    // A table reports the page it corrected itself here as well.
    tablePage: (page, detail) => {
      state.turn(page, detail?.reason === "correction" ? "correction" : "page");
    },
    page: (page) => {
      state.turn(page, "page");
    },
    pageSize: (pageSize) => {
      state.resize(pageSize, "page-size");
    },
  };
}

// The order as a table reads it, the same list for as long as the order is the same one.
const sorts = new WeakMap<object, readonly QuerySortTerm[]>();

function sortOf(state: QueryStateCore): readonly QuerySortTerm[] {
  const order = state.orderBy;
  const known = sorts.get(order);
  if (known !== undefined) return known;
  const sort = order.map(({ field, direction }) => ({ field, direction: direction ?? "asc" }));
  sorts.set(order, sort);
  return sort;
}

export function tableProps(state: QueryStateCore, result?: QueryResultFacts): QueryTableProps {
  return {
    processing: "external",
    sort: sortOf(state),
    onsortchange: state.handlers.sort,
    paginated: state.paginated,
    page: state.page,
    onpagechange: state.handlers.tablePage,
    pageSize: state.pageSize,
    onpagesizechange: state.handlers.pageSize,
    pageSizeOptions: state.setup.pageSizeOptions,
    total: result?.total,
    loading: result?.loading,
    filtered: state.filtered,
  };
}

const correcting = new WeakSet<QueryStateCore>();

function lastPage(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / pageSize));
}

// A list without a table has nobody to notice that its page is beyond the last one. The state
// goes to the last page once the render that brought the total is over: never during it, and
// never on a server.
function correctLater(state: QueryStateCore, total: number): void {
  const beyond = state.paginated && state.page > lastPage(total, state.pageSize);
  if (!BROWSER || !beyond || correcting.has(state)) return;
  correcting.add(state);
  queueMicrotask(() => {
    correcting.delete(state);
    const last = lastPage(total, state.pageSize);
    if (state.page > last) state.turn(last, "correction");
  });
}

export function paginationProps(
  state: QueryStateCore,
  result?: QueryResultFacts,
): QueryPaginationProps {
  if (result?.total !== undefined) correctLater(state, result.total);
  return {
    page: state.page,
    onpagechange: state.handlers.page,
    pageSize: state.pageSize,
    onpagesizechange: state.handlers.pageSize,
    pageSizeOptions: state.setup.pageSizeOptions,
    total: result?.total,
    disabled: result?.loading,
  };
}
