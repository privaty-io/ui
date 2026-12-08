import type {
  AnyWhereInput,
  Condition,
  Fields,
  OrderTerm,
  QueryDefinition,
  QueryInput,
  QueryIssue,
  QueryMetadata,
  ValidatedQuery,
  WhereInput,
} from "@privaty/query";
import type { ArrayQueryOptions } from "@privaty/query/array";
import type { IconSource } from "@privaty/ui";

/** A toggle that stands for a declared part of the filter. */
export interface QueryTogglePreset<F extends Fields = Fields> {
  type?: "toggle";
  /** Identifies the preset. */
  key: string;
  label: string;
  icon?: IconSource;
  /** Part of the filter while the preset is on. */
  on?: WhereInput<F>;
  /** Part of the filter while the preset is off. */
  off?: WhereInput<F>;
  /** The state a view starts in. Default `false`. */
  initial?: boolean;
}

/** A choice of one among several parts of the filter. */
export interface QuerySelectPreset<F extends Fields = Fields> {
  type: "select";
  key: string;
  label: string;
  /** Exactly one option has no `where`: it is what shows while the filter holds none of them. */
  options: readonly {
    value: string;
    label?: string;
    /** Part of the filter while this option is chosen. None: no restriction. */
    where?: WhereInput<F>;
  }[];
  /** The option a view starts with. Default: the first. */
  initial?: string;
}

export type QueryPreset<F extends Fields = Fields> = QueryTogglePreset<F> | QuerySelectPreset<F>;

/** One chip of the filter. */
export type QueryStateEntry =
  | { kind: "condition"; condition: Condition }
  /** A part of the filter that is no plain condition: an `or` or a `not` group. */
  | { kind: "custom"; where: AnyWhereInput };

/** Who changed the value. */
export type QueryChangeReason =
  | "condition"
  | "search"
  | "preset"
  | "clear"
  | "sort"
  | "page"
  | "page-size"
  | "correction"
  | "set"
  | "reset"
  | "url";

export interface QueryStateOptions<F extends Fields = Fields> {
  /** What can be filtered and sorted: a definition, or metadata received as data. */
  definition: QueryDefinition<F> | QueryMetadata;
  /** The filter, order and page the view starts with. Default: none. */
  initialValue?: QueryInput<F>;
  /** Whether the view is paged. Default `true`. */
  paginated?: boolean;
  /** Rows per page the view starts with. Default: the definition's `defaultLimit`. */
  pageSize?: number;
  /** Page sizes a pagination control offers. */
  pageSizeOptions?: readonly number[];
  /** Toggles and choices that stand for a declared part of the filter. */
  presets?: readonly QueryPreset<F>[];
  /** Adds the quick search, over these fields. Each has to grant `contains`. */
  searchFields?: readonly string[];
  /** Milliseconds without typing before a search field writes the search. Default `300`. */
  searchDebounce?: number;
  /** Keeps the view in the address bar: a filtered view can be shared and survives a reload. */
  url?: QueryUrlBinding;
  /** After every change of the value. */
  onchange?: (value: ValidatedQuery<F>, detail: { reason: QueryChangeReason }) => void;
}

/**
 * What one list view asks for: the filter, the order and the page, as one value that is always
 * valid against the view's definition. Every property is reactive.
 */
export interface QueryState<F extends Fields = Fields> {
  /** The whole value. What the page sends to its API. */
  readonly value: ValidatedQuery<F>;
  /** The value's canonical text. Equal values give equal text. */
  readonly text: string;
  readonly definition: QueryDefinition<F> | QueryMetadata;

  /** The filter. Assigning returns to the first page. */
  where: WhereInput<F> | undefined;
  /** The order; `[]` for none. Assigning returns to the first page. */
  orderBy: readonly OrderTerm<F>[];
  /** The current page, counted from 1. */
  page: number;
  /** Rows per page. Assigning keeps the first row shown on the page. */
  pageSize: number;
  readonly paginated: boolean;

  /** The filter as a bar shows it: chips, in order. */
  readonly entries: readonly QueryStateEntry[];
  /** The text of the quick search. Assignable; written at once. */
  searchText: string;
  /** The fields the quick search looks in. None: there is no quick search. */
  readonly searchFields: readonly string[];
  readonly presets: readonly QueryPreset<F>[];
  /** The state of each preset, read from the filter. */
  readonly presetState: Readonly<Record<string, boolean | string>>;
  /** True while the filter differs from the one the view started with. */
  readonly filtered: boolean;

  /** Adds a chip. With issues, nothing is written. */
  addCondition(condition: Condition): readonly QueryIssue[];
  /** Puts a condition in the place of the chip at `index`. With issues, nothing is written. */
  replaceCondition(index: number, condition: Condition): readonly QueryIssue[];
  removeEntry(index: number): void;
  setPreset(key: string, state: boolean | string): void;
  /** Returns the filter to the one the view started with. Order and page size are kept. */
  clear(): void;
  /** Replaces the whole value. With issues, nothing is written. */
  set(value: QueryInput<F>): readonly QueryIssue[];
  /** Returns to the value the view started with. */
  reset(): void;

  /** What was wrong with the text in the address bar. Empty when it was valid, or absent. */
  readonly urlIssues: readonly QueryIssue[];
  /** Whether the definition lets rows be ordered by this field. */
  canSort(field: string): boolean;

  /** The props that make a table show and change the order and the page. Spread them. */
  table(result?: QueryResultFacts): QueryTableProps;
  /** The props of core's `Pagination`, for a list that is no table. */
  pagination(result?: QueryResultFacts): QueryPaginationProps;
  /** The props of core's `SearchInput`, for a search field anywhere on the page. */
  search(): QuerySearchProps;
  /** The rows that match, in the state's order, on its page: for rows held in the browser. */
  apply<Row>(
    rows: readonly Row[],
    accessors?: Record<string, (row: Row) => unknown>,
    options?: ArrayQueryOptions,
  ): QueryResult<Row>;
}

/**
 * How a state reaches the address bar. Two functions, so that the package needs no router: the
 * name of the parameter, whether a change replaces the history entry or adds one, and how the
 * navigation is made are the binding's. `queryParam` of `@privaty/ui-query/sveltekit` is one.
 */
export interface QueryUrlBinding {
  /** The text in the address bar for this view, or nothing. Reactive. */
  read(): string | null | undefined;
  /**
   * Called after a change of the value. An empty string means "remove it". `replace` asks for
   * the current history entry to be replaced whatever the binding's own setting: it is set for
   * a page correction, which is no step the user took.
   */
  write(text: string, options?: { replace?: boolean }): void;
}

/** What the page knows about the rows it fetched. */
export interface QueryResultFacts {
  total?: number;
  loading?: boolean;
}

export interface QueryResult<Row> {
  rows: Row[];
  /** How many matched, before paging. */
  total: number;
}

export interface QuerySortTerm {
  field: string;
  direction: "asc" | "desc";
}

/** What a table is handed. It fits the props of `Table` in `@privaty/ui-tables`. */
export interface QueryTableProps {
  /** The rows a table gets are ordered and sliced already: by the API, or by `apply`. */
  processing: "external";
  sort: readonly QuerySortTerm[];
  onsortchange: (sort: readonly QuerySortTerm[]) => void;
  paginated: boolean;
  page: number;
  onpagechange: (page: number, detail?: { reason?: string }) => void;
  pageSize: number;
  onpagesizechange: (pageSize: number) => void;
  pageSizeOptions?: readonly number[];
  total?: number;
  loading?: boolean;
  filtered: boolean;
}

export interface QueryPaginationProps {
  page: number;
  onpagechange: (page: number) => void;
  pageSize: number;
  onpagesizechange: (pageSize: number) => void;
  pageSizeOptions?: readonly number[];
  total?: number;
  /** While the rows load. */
  disabled?: boolean;
}

export interface QuerySearchProps {
  value: string;
  /** Typing: the search is written once it has stopped for a moment. */
  onvaluechange: (value: string) => void;
  /** `Enter` and the clear button: the search is written at once. */
  onvaluecommit: (value: string) => void;
  label: string;
  placeholder: string;
  /** Keeps `Enter` from submitting a form the field happens to stand in. */
  onkeydown: (event: KeyboardEvent) => void;
}

// For what works with a state of any definition: a filter bar, a helper of a page. A state of
// one definition is not assignable to the state of another, and `any` is the one erasure it
// can be bound to in both directions.
/* oxlint-disable typescript/no-explicit-any */
/** A query state of any definition. */
export type AnyQueryState = QueryState<any>;
/** The options of a query state of any definition. */
export type AnyQueryStateOptions = QueryStateOptions<any>;
/** A preset of any definition. */
export type AnyQueryPreset = QueryPreset<any>;
/* oxlint-enable typescript/no-explicit-any */

/** Metadata that came as data, and is no definition. */
export type PlainQueryMetadata = QueryMetadata & { readonly schema?: never };
