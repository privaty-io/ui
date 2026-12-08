# Query state

Status: Built (2026-12-08) · Tier 1.0 · Phase 1–3 · v0: new. v0 kept a query value
in the page, bound it to `Table` and `FilterBar`, and kept chips, search
text and preset state privately inside the filter bar

## Purpose

One object per list view that holds what the view currently asks for: the
filter, the order and the page, as one value of the
[query engine](../query/README.md), always valid against the view's
definition.

It is created in the page's script and handed out in pieces, in the same
spirit as the forms package's controller:

| To                                        | It gives                                                                                                        |
| ----------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| A [`FilterBar`](components/filter-bar.md) | Itself, as the bar's `queryState` prop                                                                          |
| A table                                   | Its sort, page and total props, as one spread ([Driving a table](#driving-a-table))                             |
| Core's `Pagination` or `SearchInput`      | Their props, as one spread each                                                                                 |
| The page                                  | The validated value to send to its API, and its text form                                                       |
| Rows held in the browser                  | The rows that match, sorted and paged ([Applying the query in the browser](#applying-the-query-in-the-browser)) |
| The address bar                           | The value's text, through a two-function binding ([The address bar](#the-address-bar))                          |

The state never fetches. It says what to ask for; the page asks.

## API

### Creating

```ts
function createQueryState<F extends Fields>(
  options: QueryStateOptions<F> & { definition: QueryDefinition<F> },
): QueryState<F>;
/** From metadata that came as data: the state of any definition. */
function createQueryState(
  options: AnyQueryStateOptions & { definition: QueryMetadata },
): AnyQueryState;

interface QueryStateOptions<F extends Fields = Fields> {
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
  /** Adds the quick search, over these fields. */
  searchFields?: readonly string[];
  /** Milliseconds without typing before the search is written. Default `300`. */
  searchDebounce?: number;
  /** Keeps the value in the address bar. */
  url?: QueryUrlBinding;
  /** After every change of the value. */
  onchange?: (value: ValidatedQuery<F>, detail: { reason: QueryChangeReason }) => void;
}
```

- Called in a component's script, never at module level: the state is per
  page and per request.
- **Two signatures.** A definition gives a state typed by its fields.
  Metadata that came as data gives `AnyQueryState`, the state of any
  definition, which is also the type a component takes that works with
  whatever state it is handed (the filter bar's `queryState`): a
  `QueryState<F>` is not assignable to `QueryState<Fields>`, since its
  parts can be assigned. The second signature refuses a definition, so a
  mistake in the options of a typed state is an error and is not let
  through as "any". `resolveQueryValue` has the same two.
- **Config is captured here.** The labels the state hands out (the search
  field's label and placeholder) are read from the
  [config](../core/foundations/config.md) in effect where
  `createQueryState` is called, and follow it when it changes. The state
  is a plain object and its hand-outs are called in markup, where config
  could not be read.
- `Fields`, `QueryDefinition`, `QueryMetadata`, `QueryInput`,
  `ValidatedQuery`, `WhereInput`, `OrderTerm`, `Condition`, `QueryIssue`
  and `ArrayQueryOptions` are the engine's types
  ([definition](../query/definition.md),
  [user-interface integration](../query/ui-integration.md),
  [converters](../query/converters.md#the-array-converter)).
- The options other than `url` and `onchange` are plain data. Keep them in
  a module of their own when a load function needs the same starting
  value ([Starting value](#starting-value)).

### The state

```ts
interface QueryState<F extends Fields = Fields> {
  /** The whole value, valid against the definition. What the page sends to its API. */
  readonly value: ValidatedQuery<F>;
  /** The value's canonical text form. Equal values give equal text. */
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
  /** The option. */
  readonly paginated: boolean;

  /** The filter as the bar shows it: chips, in order. */
  readonly entries: readonly QueryStateEntry[];
  /** The quick search text. Assignable; written at once. */
  searchText: string;
  /** The fields the quick search looks in, without any that cannot be searched. None: no search. */
  readonly searchFields: readonly string[];
  readonly presets: readonly QueryPreset<F>[];
  /** The state of each preset, read from the filter. */
  readonly presetState: Readonly<Record<string, boolean | string>>;
  /** True while the filter differs from the starting filter. */
  readonly filtered: boolean;

  addCondition(condition: Condition): readonly QueryIssue[];
  replaceCondition(index: number, condition: Condition): readonly QueryIssue[];
  removeEntry(index: number): void;
  setPreset(key: string, state: boolean | string): void;
  /** Returns the filter to the starting filter. Order and page size are kept. */
  clear(): void;
  /** Replaces the whole value. Returns issues, and changes nothing, when it is not valid. */
  set(value: QueryInput<F>): readonly QueryIssue[];
  /** Returns to the starting value. */
  reset(): void;

  /** Whether the definition lets rows be ordered by this field. */
  canSort(field: string): boolean;

  table(result?: QueryResultFacts): QueryTableProps;
  pagination(result?: QueryResultFacts): QueryPaginationProps;
  search(): QuerySearchProps;
  apply<Row>(
    rows: readonly Row[],
    accessors?: Record<string, (row: Row) => unknown>,
    options?: ArrayQueryOptions,
  ): QueryResult<Row>;

  /** Why the text in the address bar was not used. Empty when it was, or when there was none. */
  readonly urlIssues: readonly QueryIssue[];
}

type QueryStateEntry =
  | { kind: "condition"; condition: Condition }
  /** A part of the filter that is not a plain condition: an `or` or `not` group. */
  | { kind: "custom"; where: AnyWhereInput };

type QueryChangeReason =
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

/** What the page knows about the rows it fetched. */
interface QueryResultFacts {
  total?: number;
  loading?: boolean;
}

interface QueryResult<Row> {
  rows: Row[];
  total: number;
}
```

Every property is reactive.

### Presets

```ts
/** A toggle contributing a declared fragment to the filter. */
interface QueryTogglePreset<F extends Fields = Fields> {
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

/** A choice of one among several fragments. */
interface QuerySelectPreset<F extends Fields = Fields> {
  type: "select";
  key: string;
  label: string;
  options: readonly {
    value: string;
    label?: string;
    /** Part of the filter while this option is chosen. None: no restriction. */
    where?: WhereInput<F>;
  }[];
  /** The option a view starts with. Default: the first. */
  initial?: string;
}

type QueryPreset<F extends Fields = Fields> = QueryTogglePreset<F> | QuerySelectPreset<F>;
```

### Functions

```ts
/** The value a view starts with, for these options and this URL text. Pure. */
function resolveQueryValue<F extends Fields>(
  options: QueryStateOptions<F>,
  text?: string | null,
): { value: ValidatedQuery<F>; issues: readonly QueryIssue[] };
```

### The address-bar binding

```ts
interface QueryUrlBinding {
  /** The text currently in the address bar for this view, or nothing. Reactive. */
  read(): string | null | undefined;
  /**
   * Called after a change of the value. An empty string means "remove it".
   * `replace` asks for the current history entry to be replaced whatever
   * the binding's own setting: it is set for a page correction, which is
   * not a step the user took.
   */
  write(text: string, options?: { replace?: boolean }): void;
}
```

## Behavior

### The value is always valid

- Everything that changes the value goes through the engine: its
  `with…` helpers build the new value and its `validateQuery` checks it
  against the definition.
- A change that would make the value invalid is not made. The methods
  that take outside input (`addCondition`, `replaceCondition`, `set`)
  return the issues; assigning an invalid `where` or `orderBy` changes
  nothing and warns in development.
- So `value` can be sent to an API as it is, and `text` put in a URL.
  That is a convenience, not a guarantee the API may rely on: it validates
  what it receives ([the API side](README.md#the-api-side)).

### Starting value

What a view shows before the user has done anything, in this order:

1. `initialValue`, or the empty value.
2. Its filter, plus the fragment of every preset in its `initial` state
   that the filter does not already contain.
3. When `paginated`: a `limit` of `pageSize` (else of the definition's
   `defaultLimit`) if the value has none. When not `paginated`: no
   `offset`, and no `limit` unless `initialValue` carries one.

`reset()` returns to this value, and the address bar is measured against
it. Its filter, the _starting filter_, is what `filtered` and `clear()`
are measured against ([Filtered and clear](#filtered-and-clear)).

**Not paginated does not mean unlimited on an API.** A value without a
`limit` is answered with every matching row only where the rows are held
in the browser ([Applying the query in the browser](#applying-the-query-in-the-browser)).
An API that executes the engine's wire format answers it with the
definition's `defaultLimit` rows, and never with more than `maxLimit`. So
a view backed by an API cannot be unpaginated beyond `maxLimit` rows: page
it, or, for a list known to stay small, give `initialValue` a `limit` up
to `maxLimit`.

`resolveQueryValue(options, text)` is the same computation, exported: with
no text it returns the starting value; with text it returns what the state
would hold for that text ([The address bar](#the-address-bar)). It is
pure and has no dependency on a component, so a load function can call it
to fetch the rows the page is about to show:

```ts
// +page.ts or +page.server.ts
export const load = async ({ url }) => {
  const { value } = resolveQueryValue(productList, url.searchParams.get("q"));
  const { data } = await listProducts({ body: value });
  return data; // { rows, total }
};
```

`productList` is the options object, without `url` and `onchange`, shared
between this file and the page.

### Reading and writing the parts

| Part          | Read                                            | Written by                                               | Effect on the page number             |
| ------------- | ----------------------------------------------- | -------------------------------------------------------- | ------------------------------------- |
| The filter    | `where`, `entries`, `searchText`, `presetState` | Chips, the search, presets, `clear()`, assigning `where` | Returns to page 1                     |
| The order     | `orderBy`                                       | A table's headers, assigning `orderBy`                   | Returns to page 1                     |
| The page      | `page`                                          | A pagination control, assigning `page`                   | —                                     |
| The page size | `pageSize`                                      | A pagination control, assigning `pageSize`               | Recalculated to keep the user's place |

- **A changed filter or order returns to the first page.** The engine's
  helpers do this (they drop the offset).
- **A changed page size keeps the user's place.** The page becomes
  `floor((page − 1) × oldSize / newSize) + 1`, so the first row that was
  shown is still on the page. This is the rule of core's
  [`Pagination`](../core/components/pagination.md), which reports that
  same page right after the size; the state has already arrived there, so
  the two agree.
- Assigning a part is the same operation as a control changing it, and
  calls `onchange` with `reason: "set"`.
- **A part that is given what it holds changes nothing.** No change is
  reported, and the page stays where it is: a search that is sent again
  with `Enter`, or `clear()` on a view that is not filtered, does not
  return to the first page.
- `set()` takes a value as a text from the address is taken
  ([The address bar](#the-address-bar)): a paged view gives it the
  starting page size where it names no `limit`, and a view that is not
  paged drops its `offset`.
- **A page that no longer exists.** The state holds no total, so it
  cannot know by itself that `page` lies beyond the last page. It learns
  it in one of two ways, and writes the last page with
  `reason: "correction"`:
  - a table corrects its page and reports it
    ([Driving a table](#driving-a-table));
  - for a list without a table, `pagination(result)` is given a `total`
    that puts `page` beyond the last page. The state corrects it after
    that render, never during it and never on the server.

  A correction is the one change no press caused. With a `url` binding it
  is written with `replace`, so the back button does not return to a page
  that does not exist.

- A view that is not `paginated` has `page` 1 always; assigning `page` or
  `pageSize` warns in development and changes nothing.

### The filter as entries

The filter is a list of entries that must all hold: the top-level `and`
list of `where` (a filter that is a single node is a list of one). Each
entry is one of four things:

| Entry               | In the filter                                                                                                             | In the state                  |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| A condition         | One condition node: a field, an operator, an operand.                                                                     | An entry of kind `condition`. |
| The quick search    | One `or` node: `contains` on each search field, all with the same text. An `or` list also when there is one search field. | `searchText`.                 |
| A preset's fragment | The fragment the preset declares for its current state, if any.                                                           | `presetState`.                |
| Anything else       | An `or` or `not` group that is none of the above.                                                                         | An entry of kind `custom`.    |

**Reading.** The state works all of this out from `where`, every time it
changes:

1. An entry equal to a fragment of a preset sets that preset's state. Two
   nodes are equal when the engine's `serializeQuery({ where: node })`
   gives the same text for both.
2. The first `or` entry whose members are exactly `contains` on each
   search field, with one text, gives the search text. A plain `contains`
   condition is never read as the search, also on a search field: it has
   the shape of a chip and stays one.
3. An entry the engine's `toConditions` can read gives one `condition`
   entry per condition.
4. Any other entry is a `custom` entry.

So a filter that arrives from a URL, from `set()` or from an assignment is
shown exactly as if the user had built it in the bar.

**Writing.** Each action rebuilds the list and writes it with the engine's
`withWhere`: no entry removes `where`, one entry is written as that node,
several as `{ and: [ …entries ] }`. Entries keep their order; a new
condition is added after the existing ones. A single entry that is itself
a bare `and` list (a group the state cannot show, left alone in the
filter) is written as a list of one, or it would be read as the list.

- A node that holds several conditions (`{ name: …, price: … }`, as an
  `initialValue` is often written) is an entry for each of them, and is
  written as a node for each from the first change on.

- The state builds that list itself and does not hand the entries to the
  engine's `allOf`, which splices an entry that is itself an `and` list
  into its result. Such an entry would be flattened on the way out and
  never found again on the way in.
- Two conditions on the same field are two entries.
- `addCondition` and `replaceCondition` validate with the engine's
  `validateCondition` and return its issues; with issues, nothing is
  written.

### Presets

- A preset's state is part of the filter and nowhere else:

  | Preset                             | State                                                                                                                                              |
  | ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
  | Toggle with an `on` fragment       | On when that fragment is present.                                                                                                                  |
  | Toggle with only an `off` fragment | Off when that fragment is present; on otherwise.                                                                                                   |
  | Select                             | The option whose fragment is present; the option without a fragment when none is. A select preset must have exactly one option without a fragment. |

- `setPreset(key, state)` replaces that preset's fragment with the one for
  the new state.
- The starting value carries each preset's initial fragment, so a "show
  archived" toggle that starts off filters archived rows from the first
  request on, with nothing for the page to remember.
- A select preset whose options all have a fragment has nothing to show
  for a filter that carries none of them (a link from elsewhere). That is
  a development warning, and the preset then shows its `initial` option,
  else its first, without that option's fragment being in the filter.
- Development warnings: two presets with equal fragments, which cannot be
  told apart in a filter; and a fragment that is a bare `and` list
  (`{ and: [ … ] }` with nothing else), which could not be told from the
  filter's own top-level list. Such a preset contributes nothing; write
  its conditions as one node with several fields.

### The quick search

- Exists when `searchFields` is given. It filters rows in which any of
  the search fields contains the text.
- It is always written as an `or` list, one `contains` per search field,
  even for a single field. A condition chip is never an `or` list, so a
  "Name contains x" condition added in the editor and a search for "x" in
  the name stay two different entries and are each read back as what they
  were.
- `searchText` is trimmed. Empty text removes the search from the filter.
- Every search field must grant `contains` in the definition. A field
  that does not is left out, with a development warning.
- Assigning `searchText` writes at once. The debounce belongs to typing,
  and is applied by the [search binding](#driving-a-search-field) and by
  the filter bar's own search, which are the same thing.

### Filtered and clear

One definition serves `filtered`, `clear()` and the filter bar's Clear
button.

- The **filter part** of the value is its `where`: conditions, the quick
  search and preset fragments together. The **starting filter** is the
  `where` of the [starting value](#starting-value).
- **`filtered`** is true while the filter part differs from the starting
  filter. Two filters are equal when they hold the same entries, in
  whatever order, and two entries are equal when the engine's
  `serializeQuery({ where: entry })` gives the same text for both.
- **`clear()`** sets the filter part to the starting filter, in one
  change, and returns to page 1. Conditions the user added are removed,
  the search text is emptied, presets return to their initial states.
  A condition that `initialValue` carried is part of the starting filter
  and stays. The order and the page size are not touched.
- So a view whose `initialValue` already filters (only active products)
  is not `filtered` when it opens, `clear()` returns to exactly that view,
  and after `clear()` the state is never `filtered`.
- `reset()` goes further: it returns the whole value to the starting
  value, order and page size included.

### What the state hands out

#### Driving a table

`state.table(result?)` returns the props that make a table show and change
this state's order and page. It is spread onto the table:

```svelte
<Table rows={data.rows} {...list.table({ total: data.total, loading })}>
```

```ts
interface QueryTableProps {
  processing: "external";
  sort: readonly { field: string; direction: "asc" | "desc" }[];
  onsortchange: (sort: readonly { field: string; direction: "asc" | "desc" }[]) => void;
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
```

| Table prop         | From                                                                                                                                                                                                |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `processing`       | Always `"external"`: the rows the table gets are already ordered and sliced, by the API or by [`apply`](#applying-the-query-in-the-browser).                                                        |
| `sort`             | `orderBy`, term for term. The engine's order term and the table's sort term have the same members; a term without a direction is given `"asc"`.                                                     |
| `onsortchange`     | Writes `orderBy` (`reason: "sort"`).                                                                                                                                                                |
| `paginated`        | The option.                                                                                                                                                                                         |
| `page`, `pageSize` | The state's.                                                                                                                                                                                        |
| `onpagechange`     | Writes `page` (`reason: "page"`). A table's page correction arrives here too: when the table reports `reason: "correction"`, the state writes with that reason, and the address bar with `replace`. |
| `onpagesizechange` | Writes `pageSize` (`reason: "page-size"`) and recalculates the page to keep the user's place.                                                                                                       |
| `pageSizeOptions`  | The option, without any above the definition's `maxLimit`.                                                                                                                                          |
| `total`, `loading` | What the page passed in `result`.                                                                                                                                                                   |
| `filtered`         | The state's `filtered`, which chooses the table's empty title.                                                                                                                                      |

- The props are plain values with their callbacks, with no binding: the
  conventions' [pass and listen](../conventions.md#three-ways-to-hold-state)
  mode, which is what a spread can carry.
- **Only sortable fields.** In that mode a callback cannot refuse a
  change. A header press for a field the definition does not let rows be
  ordered by is ignored by the state, with a development warning, and the
  header would then show an order the rows do not have. Mark a column
  sortable only where the definition agrees:
  `<Column field="name" sortable={list.canSort("name")} />`. A column's
  `sortField` is the name `canSort` and the order are asked about.
- The table returns to the first page itself when the order changes, and
  recalculates the page when the page size changes, and reports both; the
  state has already arrived at the same page by the same rules, so the two
  agree.
- This package does not import the table. `QueryTableProps` is stated
  here, and a type test checks it against `Table`'s props
  ([README](README.md#scope)). The sort term is exported by itself, as
  `QuerySortTerm`.
- `sort` is the same list for as long as the order is the same, and the
  callbacks are the same functions for as long as the state lives: a
  table that is handed a new list on every render takes it for a new
  order.
- The table reports the page it returned to after a new order. The state
  is there already, so that report changes nothing and `onchange` is not
  called for it.
- A table can have a `TableController` as well. A prop passed explicitly
  wins over the controller for that prop, so order and page come from this
  state and the controller holds the rest: expansion, the open editor,
  scrolling to a column ([table controller](../tables/controller.md#state)).

#### Driving a pagination control

For a list that is not a table (cards, a feed), `state.pagination(result?)`
returns the props for core's
[`Pagination`](../core/components/pagination.md):

```ts
interface QueryPaginationProps {
  page: number;
  onpagechange: (page: number) => void;
  pageSize: number;
  onpagesizechange: (pageSize: number) => void;
  pageSizeOptions?: readonly number[];
  total?: number;
  disabled?: boolean; // while `result.loading`
}
```

```svelte
<Pagination {...list.pagination({ total: data.total })} />
```

Core's `Pagination` does not change a page that lies beyond the last one,
and here there is no table to do it. So when `result.total` puts the
state's `page` beyond the last page, the state corrects it itself
(`reason: "correction"`), after the render that brought the total
([reading and writing the parts](#reading-and-writing-the-parts)).

#### Driving a search field

`state.search()` returns the props for core's
[`SearchInput`](../core/components/search-input.md), for a search field
that sits somewhere other than in the filter bar (a page header):

```ts
interface QuerySearchProps {
  value: string;
  onvaluechange: (value: string) => void;
  onvaluecommit: (value: string) => void;
  label: string; // labels.filterBar.search
  placeholder: string; // the same text
  onkeydown: (event: KeyboardEvent) => void;
}
```

- `label` and `placeholder` come from the config captured when the state
  was created ([Creating](#creating)).
- It is one object, the same from one call to the next, whose `value`,
  `label` and `placeholder` are read as they are asked for: a spread asks
  for the props again for each one it reads.
- `value` is what the user typed, with the spaces they typed, for as long
  as that is what the filter searches for. The search itself is the text
  without the spaces around it.

- While the user types (`onvaluechange`), the search is written after
  `searchDebounce` milliseconds without a keystroke. `Enter` and the clear
  button (`onvaluecommit`) write at once.
- When the filter changes from outside, the field shows the search text
  found in it, unless the user is typing at that moment.
- `onkeydown` prevents the default of `Enter`, so the field never submits
  a form it happens to be inside
  ([field engine](../core/engines/field.md#form-participation)).
- A page that uses it can switch the filter bar's own search off
  ([`FilterBar`](components/filter-bar.md#props)). Both are views of the
  same `searchText`.
- Without `searchFields` there is nothing to search: development warning,
  and the props describe a field that writes nothing.

#### Applying the query in the browser

For a list small enough to hold in full,
`state.apply(rows, accessors?, options?)` returns the rows that match the
filter, in the state's order, sliced to the current page, and the number
that matched:

```ts
const result = $derived(list.apply(allProducts));
// result.rows, result.total
```

- It uses the engine's [array converter](../query/converters.md#the-array-converter):
  its `matches` for the filter and its `compare` for the order. The state
  then slices by the `offset` and `limit` the value itself carries. It
  does not call the converter's own `apply`, which adds the definition's
  default limit to a value that has none.
- So a view that is not `paginated` gets every matching row: its value
  carries no limit (unless `initialValue` gave it one, which is honoured).
- `accessors` are the converter's: how to read a field from a row where it
  is not `row[fieldName]`.
- `options` are the converter's `ArrayQueryOptions` (`caseInsensitive`,
  `locale`), passed through. **The quick search ignores case by default**:
  when `options.caseInsensitive` is not given, the state passes its
  `searchFields`, so "apple" finds "Apple", as a search box is expected
  to. The converter's setting is per field, so a condition chip on one of
  those fields ignores case as well. Pass `caseInsensitive: false` for
  exact matching, or `true` for every string field.
- It never throws. If the converter throws for a row value it cannot
  compare, the rows are returned unfiltered and unsorted, with a
  development warning carrying the converter's message.
- The result is what a table with `state.table({ total: result.total })`
  shows. The table is still told that sorting and paging happen elsewhere,
  which is true: they happen here.
- Beyond a few thousand rows, ask the API instead.

### The address bar

With a `url` binding, the view's state lives in the address bar: a
filtered view can be shared, survives a reload, and the back button steps
through it.

**Reading**, at creation and whenever the text `read()` returns differs
from what the state would write for its current value (the user went back
or forward, or followed a link to the same page):

| The text is                      | The state holds                                                                                                                                          |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Missing or empty                 | The [starting value](#starting-value).                                                                                                                   |
| A valid query for the definition | That query, as it is. When `paginated` and it has no `limit`, the starting page size is added. Preset fragments are not added: a link says what it says. |
| Anything else                    | The starting value. `urlIssues` holds the engine's issues, and there is a development warning.                                                           |

- The text is read with the engine's `deserializeQuery`, which always
  validates. Text from a URL is the least trusted input there is; nothing
  from it reaches the value, a table or an API call unvalidated.
- An invalid text is ordinary input (an old bookmark after a field was
  removed), not an error to throw. A page that wants to say so reads
  `urlIssues`.
- The comparison is with the current value, not with a memory of what the
  state wrote: with `history: "push"`, going back lands on a text the
  state wrote itself earlier, and that text has to be adopted too.
- The address is read again when its text changes, and never by a clock.
  A write is on its way for a moment, and the address says what it said
  until then: that is no news, and the state does not go back for it.
- A write of the state's own that arrives while a newer one is still on
  its way is not gone back to either. A router that queues its
  navigations lands them one after the other, and the view would flicker
  through its own past. Once a write has arrived it is a place like any
  other, and a step back to it is taken.
- A change that comes from the address bar calls `onchange` with
  `reason: "url"`. A text that says the value the state holds, written
  another way, is no change.

**Writing**, after every change of the value that did not come from the
address bar:

- `write(text)` receives the value's text form, or the empty string when
  the value is the starting value, so the default view has a clean URL.
- **Nothing is written at creation or during rendering**, on the server
  or the client. A URL changes only because the user did something, with
  one exception: a [page correction](#reading-and-writing-the-parts),
  which is written after rendering and with `replace`, so the address
  matches the page shown and the back button does not return to a page
  that does not exist.
- An invalid text in the URL stays there until the user changes the view.

**Server rendering.** The state is created while the page renders, also on
the server, and `read()` there gives the text of the request's URL. The
first render therefore shows the chips, the sorted header and the page the
URL asks for, and matches what the client renders. The rows for that
render are the page's to fetch, with the same value from
[`resolveQueryValue`](#starting-value).

The binding is two functions so that this package needs no router. The
parameter name, whether a change replaces the history entry or adds one,
and how the navigation is made are the binding's.

#### The SvelteKit binding

`@privaty/ui-query/sveltekit` exports the binding for SvelteKit:

```ts
function queryParam(
  name?: string, // default "q"
  options?: { history?: "replace" | "push" }, // default "replace"
): QueryUrlBinding;
```

- `read()` returns that search parameter of the current page URL, on the
  server and in the browser.
- `write(text)` navigates to the same page with the parameter set, or
  removed for the empty string, keeping every other parameter, the scroll
  position and the focus.
- It navigates, and does not merely rewrite the address bar, so that the
  page's load function runs again for the new value. That is the flow of a
  server-rendered list: the URL is the source of truth, the load function
  fetches for it, the page shows the result.
- `history: "replace"` keeps typing in a search from filling the history;
  `"push"` makes every change a step the back button undoes. A write
  flagged `replace` (a page correction) replaces the entry under either
  setting.
- Two views of one page that write in the same moment do not take each
  other's parameter out: while a navigation is on its way, a write builds
  on the address the page is going to, not on the one it has.
- A navigation that a newer one overtakes, or that the user left for
  another page, is no error of the view.
- It holds nothing and reads the page's URL when the state asks, so it
  needs no component of its own. The state it is handed to is made in
  one.

### Loading and the total

The state has neither. Both are facts about a fetch it did not make:

- The page passes them where they are shown: `list.table({ total,
  loading })`, `list.pagination({ total })`.
- `apply` returns its own total.
- Between a change of the state and the arrival of the rows for it, the
  page says `loading`; a table then keeps the previous rows under its
  loading overlay.
- Keeping only the latest response when several requests overlap is the
  page's, or its data layer's.

### Server rendering

- `createQueryState` works on the server. The state is per request.
- Nothing is written during rendering: not the value, not the URL.
- The debounce timer of the search exists only in the browser.

## To verify when building

- Verified 2026-12-08: equality by serialized text identifies preset
  fragments, also when their members are written in another order (a
  test holds it).
- Verified 2026-12-08: working out entries, search text and preset states
  for a filter of 45 conditions takes about 0.3 ms, measured once in
  Node. It is done once for each filter and kept until the filter is
  another.
- That `QueryTableProps` is assignable to the table's props under strict
  settings, with the sort term types as stated, and that the spread works
  in pass-and-listen mode for all three state props.
- That the SvelteKit binding's navigation re-runs the load function,
  keeps focus in a search field while typing, does not scroll, and that
  `read()` on the server sees the request's URL.
- That a state created from a URL on the server and again on the client
  renders the same markup.

## Decisions

- **The state owns the value; controls are views of it.** The first v1
  draft bound one value to a table and a filter bar and split it into
  parts each might write. That needed an ownership table, a rule against
  writes at mount, and hand-built starting values. One owner removes all
  three.
- **The value is always valid.** Whatever is in the state can be sent and
  shared. The alternative, a possibly invalid value with a `valid` flag,
  pushes a check onto every reader.
- **Parts are assignable properties**, like the table controller's:
  `list.page = 1` is the same operation as a control changing it.
- **Preset state lives in the filter**, as in the first v1 draft, and for
  the same reason: it makes URLs and the first server render correct. The
  three functions that draft needed are now properties and a method of the
  state.
- **Presets and search fields are options of the state, not props of the
  filter bar.** The starting value depends on the presets, and a search
  field outside the bar must mean the same search as the one inside it.
- **Hand-outs are plain props to spread**, in the forms controller's
  style. Bindings cannot be spread, so they are values with callbacks.
- **`processing="external"` always.** Whether the API or `apply` did the
  work, the table should not do it again.
- **`filtered` and `clear()` are measured against the starting filter.**
  A view may start filtered on purpose. "Filtered" then means "the user
  changed the filter", which is what the Clear button and a table's empty
  title need; and "clear" means "back to how the view opened", not "show
  everything", which the page did not ask for.
- **The quick search is always an `or` list.** With one search field, a
  search and a "contains" condition on that field would otherwise be the
  same node, and a condition added in the editor would turn into search
  text on the next read. Presets get a warning for the same kind of
  ambiguity; the search avoids it by shape.
- **A page-size change keeps the user's place**, by core `Pagination`'s
  rule, in this state as in a table. Two rules for one control would make
  the page jump back after the control had already moved it.
- **The state corrects a page beyond the last one when it is told the
  total**, for lists without a table, and writes the address with replace.
  It is an exception to "only the user changes the URL", accepted because
  a URL for a page that does not exist is worse.
- **Browser-side search ignores case.** The engine's array converter
  matches exactly unless told otherwise; a search box that cannot find
  "Apple" for "apple" would be read as broken.
- **Entries the state cannot show as a condition stay in the filter and
  are visible.** Dropping them silently, or refusing to show the rest,
  would both misrepresent the filter.
- **The state assembles the top-level list itself.** The engine's `allOf`
  is right for combining fragments where depth does not matter; here each
  entry has to stay one entry so it can be recognized again.
- **The starting value has no URL parameter.** A default view should not
  carry a long parameter, and "is this the default view" is one comparison
  of two texts.
- **A link is taken as it is.** Adding preset fragments to a value from a
  URL would change what a shared link shows.
- **No fetch, no cache, no total.** They belong to the data layer, which
  differs per project.
- **Typed by two signatures** (found when building, 2026-12-08). The
  first draft had one, with the definition a union of a definition and
  metadata. From metadata it inferred `QueryState<Fields>`, whose `where`
  admits no group, and nothing typed by one definition could be handed to
  a prop that takes any state.
- **`filtered` goes by the entries, not by their order** (found when
  building). A preset that is switched off and on again stands at the end
  of the list, and the text of the whole filter is then another, while
  the view is the one that opened.
- **A part given what it holds is no change** (found when building). The
  engine's helpers return to the first page whenever they are called,
  and `Enter` in a search field that already searches for its text would
  have turned the page back.
- **`paginated` and `searchFields` can be read off the state** (found when
  building). The filter bar shows its search by the second, and a
  binding asks the first.
- **A state is made in a component** (found when building, 2026-12-08).
  `createQueryState` reads the config of the place it is called in, for
  the labels its search field is handed, and lets go of a search that
  waits when the component is destroyed. Outside a component Svelte
  refuses both. The package's own Node tests construct the class behind
  it.
- **The correction of a list without a table is asked for as its props
  are read, and made in a microtask** (found when building). The render
  that brought the total is over by then, and a server, which runs none
  of it to the end, writes nothing.
- **`resolveQueryValue` is exported** because a server-rendered list
  fetches before any component exists, and must ask for exactly what the
  component will show.
- **The address is news when its text changes** (found when building,
  2026-12-08). The first reading of this spec compared the address with
  the value on every look, which takes back a write that has not arrived
  yet: SvelteKit navigates for a moment before the page's URL says so.
  The state remembers the text it last read, and what it wrote that the
  address has yet to say.
- **`queryParam` builds on where the page is going** (found when
  building). The playground's `/query` has two views in one address. A
  write built on the page's URL while the other view's navigation was on
  its way went to an address without that view's parameter.
- **What `queryParam` does is a function that is handed the router**
  (`paramBinding`), and the entry is the two lines that hand it
  SvelteKit's `page` and `goto`. No test here can load `$app/state`. The
  function is tested in Node, and the entry by the check of the
  playground. SvelteKit 3 has one option for the scroll position and the
  focus, `reset`, which the entry turns off.
- **`queryParam` needs no component** (corrected when building). It
  reads `page.url` when the state asks, which on a server is while the
  page renders.

## Acceptance checklist

- [x] `value` is valid for the definition after every operation; an
      invalid `set`, condition or assignment changes nothing and reports
      its issues.
- [x] The starting value carries `initialValue`, every preset's initial
      fragment and, when paginated, a `limit`; `reset()` returns to it.
- [x] `resolveQueryValue` returns what a state made from the same options
      and text holds, for no text, valid text and invalid text.
- [x] Changing the filter or the order returns to page 1; changing the
      page size recalculates the page so the first row shown stays on it;
      changing the page does not touch the rest.
- [x] A `where` set from outside is read into conditions, search text,
      preset states and custom entries as specified, and writing it back
      unchanged gives an equivalent filter.
- [x] An `or` or `not` group survives a read and a write unchanged; a
      preset fragment that is a bare `and` list is refused with a warning.
- [x] Two conditions on one field are two entries and both survive.
- [x] `filtered` is false while the filter equals the starting filter,
      also when `initialValue` carries conditions, and true otherwise;
      `clear()` returns the filter to the starting filter, keeps order and
      page size, and leaves the state not `filtered`.
- [x] The search is written as an `or` list even for one search field; a
      `contains` condition on a search field stays a chip through a write
      and a read.
- [x] A select preset whose options all have a fragment warns in
      development.
- [x] `table()` drives a table's sorted header, page, page size, total,
      loading state and empty title with no other wiring; presses on the
      table change the state; a page correction from the table is taken
      with `reason: "correction"` and written to the address with
      `replace`. (Held by tests in three browsers; the loading state is
      held by the check of the playground's `/query`.)
- [x] `pagination()` given a total that puts the page beyond the last one
      leads to a correction after that render, not during it and not on
      the server.
- [x] A sort press for a field that cannot be sorted is ignored and
      warns; `canSort` agrees with the definition.
- [x] `pagination()` and `search()` drive core's `Pagination` and
      `SearchInput`; the search debounces typing and writes at once on
      `Enter` and clear; `Enter` in it does not submit a surrounding form.
- [x] `apply` returns the same rows and total as the engine's array
      converter for a value with a limit, every matching row for a value
      without one, and the rows untouched with a warning when the
      converter throws.
- [x] `apply` matches the search fields without regard to case by
      default, and passes `caseInsensitive` and `locale` through when
      given.
- [x] With a `url` binding: a valid text is adopted, an invalid one gives
      the starting value and `urlIssues`, a change writes the text, the
      starting value writes the empty string, and nothing is written at
      creation or during rendering.
- [x] Whenever the text `read()` returns changes to something else than
      the state would write for its current value (back, forward, also to
      a text the state wrote earlier), it is adopted with
      `reason: "url"`; a write of its own that is on its way, or arrives
      behind a newer one, is not.
- [x] `onchange` reports every change with its reason.
- [x] Created on the server from the request's URL, the state renders the
      same markup the client then renders. (A server test for the markup;
      the check of the playground's `/query` reloads a view in the three
      browsers and hears no warning of markup that differs.)
- [x] `queryParam` reads and writes the named parameter, keeps the
      others, and its navigation re-runs the load function without moving
      focus or scroll. (Reading and writing in Node, on a router the test
      makes; the rest by `pnpm --filter checks query`, on the framework's
      own, with a step back and a step forward.)
- [x] `QueryTableProps` is assignable to `Table`'s props, checked by a
      type test; the package imports nothing from `@privaty/ui-tables` at
      run time.
- [x] Everything works with plain `QueryMetadata` in place of a
      definition.

## Open questions

| #   | Question                                                                                                                    | Leaning                                                                                                                       |
| --- | --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| QU4 | Should `onchange` fire for assignments the page itself makes, or only for changes that came through a control?              | For every change. The state is not a component; a page that listens wants one place to react, and the reason says who did it. |
| QU5 | Should the state offer a helper for client-side fetching (a resource keyed by `text` that keeps the latest response)?       | Not in 1.0. It is a data-layer concern and differs per project; `text` as a key is enough to build one.                       |
| QU6 | When a URL's value has no `limit` in a paginated view, add the starting page size (this spec) or treat the link as invalid? | Add it. A hand-written link with only a filter should work.                                                                   |
| QU7 | Should a sort press for an unsortable field be turned into a visible state instead of a silently ignored one?               | No. It is a mistake in the page's markup; the development warning names the column. `canSort` prevents it.                    |
