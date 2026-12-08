# User-interface integration

Status: Built (2026-12-08) · Tier 1.0 · v0: `AnyQueryDef` and the erased input types
exist; everything else here was private code in v0's `@privaty/ui-tables`
or did not exist

What a filter editor, a sortable column header and a pagination control
read from a definition, and the helpers they use to build and change a
query value. Nothing here renders anything, and nothing here is specific to
Svelte. The components and the state of a list view belong to
`@privaty/ui-query`, the user-interface package built on this one.

## Contents

- [Metadata](#metadata)
- [Choosing an editor](#choosing-an-editor)
- [Conditions](#conditions)
- [Validating a draft](#validating-a-draft)
- [Combining fragments](#combining-fragments)
- [Several writers, one value](#several-writers-one-value)
- [URLs](#urls)
- [Types for generic consumers](#types-for-generic-consumers)
- [What the query UI package builds on](#what-the-query-ui-package-builds-on)

## Metadata

A user interface never needs a definition's generics or its schemas. It
needs the plain facts:

```ts
interface QueryMetadata {
  readonly version: 1;
  readonly fields: Readonly<Record<string, FieldMetadata>>;
  readonly limits: Readonly<Required<QueryLimits>>;
}

interface FieldMetadata {
  readonly kind: FieldKind;
  /** In display order: list them in this order, preselect the first. */
  readonly operators: readonly { readonly name: OperatorName; readonly shape: OperatorShape }[];
  readonly sortable: boolean;
  readonly allowedValues?: readonly (string | number | boolean)[];
}

function describeQuery(definition: QueryMetadata): QueryMetadata;
```

- **Every definition is already metadata.** A `QueryDefinition` can be
  passed wherever `QueryMetadata` is expected, with no conversion and no
  cast. Components that work with any definition take `QueryMetadata`.
- **`describeQuery`** returns the same facts as plain JSON-safe data, with
  schemas and anything else that cannot be serialized left out. It is the
  [definition data](wire-format.md#the-definition-a-query-is-checked-against)
  of the wire format: what a server sends to a front end that does not
  share its code, and what conformance fixtures are written in.
- The order of `fields` is the order they were declared in. A user
  interface that wants another order takes one from its own props.

What a user interface gets from it:

| Need                                                | From                                                                |
| --------------------------------------------------- | ------------------------------------------------------------------- |
| The fields that can be filtered                     | `fields` whose `operators` is not empty                             |
| The fields that can be sorted                       | `fields` with `sortable`                                            |
| The operators to offer for a field, and the default | `operators`, in order                                               |
| Which kind of editor an operator needs              | The operator's `shape`, with the field's `kind` and `allowedValues` |
| The choices of a closed set                         | `allowedValues`                                                     |
| How many values a list may take                     | `limits.maxListLength`                                              |
| The page size, and the largest one to offer         | `limits.defaultLimit`, `limits.maxLimit`                            |

**Labels are the user interface's.** The package has no display names for
fields, operators or allowed values. A user interface keys its labels by
field name, by `OperatorName` (the exported `operatorNames` lets a label
map be checked for completeness) and by value.

## Choosing an editor

Guidance for a filter editor, not a requirement. The operator's shape
decides first:

| Shape   | Field               | Editor                                                 |
| ------- | ------------------- | ------------------------------------------------------ |
| `flag`  | any                 | None. Choosing the operator is the whole condition.    |
| `text`  | any                 | A text input, also when the field has `allowedValues`. |
| `value` | has `allowedValues` | A single choice among them.                            |
| `value` | `string`            | A text input.                                          |
| `value` | `number`            | A number input.                                        |
| `value` | `boolean`           | A choice between the two values.                       |
| `value` | `date`              | A date control. Its ISO value is the operand as is.    |
| `list`  | has `allowedValues` | A multiple choice among them.                          |
| `list`  | otherwise           | Entry of several values of the kind.                   |

## Conditions

Most filter interfaces show a flat list of conditions that all apply
(chips in a bar). A `Condition` is one of them:

```ts
interface Condition {
  field: string;
  operator: OperatorName;
  /** The operand: a value, a list, a string, or `true` for a flag operator. */
  value: unknown;
}

function toConditions(where: AnyWhereInput | undefined): Condition[] | null;
function fromConditions(conditions: readonly Condition[]): AnyWhereInput | undefined;
```

**`fromConditions`** builds a filter in which every condition must hold:

| Conditions | Result                                                 |
| ---------- | ------------------------------------------------------ |
| none       | `undefined`                                            |
| one        | `{ [field]: { [operator]: value } }`                   |
| several    | `{ and: [ … ] }` with one node per condition, in order |

Each condition gets its own node, so two conditions on the same field
(price at least 10, price at most 100) never overwrite one another.

**`toConditions`** reads a filter back into a list:

- No filter gives `[]`.
- A filter made only of conditions and `and` groups, nested or not, gives
  its conditions in document order. A condition with several operators
  gives one entry per operator.
- A filter that uses `or` or `not` anywhere gives `null`: it cannot be
  shown as a flat list, and the caller decides what to do (show it
  read-only, or offer to replace it).

`toConditions(fromConditions(list))` is equal to `list`. The other
direction gives an equivalent filter, not necessarily an identical one.

Neither function validates.

## Validating a draft

Before a filter editor commits what the user typed:

```ts
function validateCondition(
  source: QueryMetadata, // a definition is one
  condition: Condition,
): readonly QueryIssue[]; // empty when valid
```

- Applies exactly the rules [`validateQuery`](definition.md#validating-a-query)
  would apply to this one field, operator and operand
  ([wire format, Validation](wire-format.md#validation)): the field exists,
  it grants the operator, the operand fits the shape and the kind, is
  among `allowedValues`, and is within the list and string limits.
- Issue paths are relative to the condition: `[field, operator]`, with a
  list index appended where one entry is at fault.
- Given a definition, a field's own `schema` runs too. Given metadata
  alone, it cannot; the server's validation is then the one that catches
  it.
- Never throws.

Every function that checks or runs a query accepts metadata in place of a
definition, for a front end that has no definition in code:

| Function                                            | Needs from the metadata                                        | Without a definition                                                  |
| --------------------------------------------------- | -------------------------------------------------------------- | --------------------------------------------------------------------- |
| [`validateQuery`](definition.md#validating-a-query) | Field names, kinds, granted operators, `allowedValues`, limits | A field's own `schema` is not run; the result is not typed per field. |
| `validateCondition`                                 | The same, for one field                                        | The same.                                                             |
| [`deserializeQuery`](#urls)                         | `limits.maxTextLength`, then everything `validateQuery` needs  | The same.                                                             |
| [`arrayQuery`](converters.md#the-array-converter)   | Field names, kinds, `limits.defaultLimit`                      | Nothing is lost; only the typing of the query and of accessor keys.   |
| `pageOf`                                            | `limits.defaultLimit`                                          | Nothing is lost.                                                      |

The drizzle converter is the exception: it takes a definition, because it
runs on a server that has one.

```ts
function validateQuery(source: QueryMetadata, input: unknown): QueryValidation<Fields>;
```

## Combining fragments

A filter usually comes from several sources at once: the chips, a quick
search box, preset toggles, a fixed filter of the page.

```ts
function allOf(...nodes: (AnyWhereInput | undefined)[]): AnyWhereInput | undefined;
function anyOf(...nodes: (AnyWhereInput | undefined)[]): AnyWhereInput | undefined;
```

| Entries after dropping `undefined` | `allOf` gives    | `anyOf` gives   |
| ---------------------------------- | ---------------- | --------------- |
| none                               | `undefined`      | `undefined`     |
| one                                | that node        | that node       |
| several                            | `{ and: [ … ] }` | `{ or: [ … ] }` |

- An entry that is itself nothing but an `and` list has its entries
  spliced into `allOf`'s result (and likewise `or` into `anyOf`), so
  combining fragments repeatedly does not add depth.
- Entries are never merged into one map-style node; see `fromConditions`.

```ts
// A quick search over two fields, together with the chips and a preset
const where = allOf(
  fromConditions(chips),
  search ? anyOf({ name: { contains: search } }, { sku: { startsWith: search } }) : undefined,
  showArchived ? undefined : { archived: { eq: false } },
);
```

## Several writers, one value

One query value is typically changed from three places: a filter bar, a
table's headers and a pagination control. Each concerns one part and must
leave the rest alone. A user-interface package may route all three through
one state object (`@privaty/ui-query` does); the helpers below are what it,
or a page that does without it, writes each part with.

| Part              | Owner                   |
| ----------------- | ----------------------- |
| `where`           | The filter interface    |
| `orderBy`         | Sortable column headers |
| `limit`, `offset` | Pagination              |

```ts
function withWhere<Q extends AnyQueryInput>(query: Q | undefined, where: Q["where"] | undefined): Q;
function withOrderBy<Q extends AnyQueryInput>(
  query: Q | undefined,
  orderBy: Q["orderBy"] | undefined,
): Q;
function withPage<Q extends AnyQueryInput>(
  query: Q | undefined,
  page: { page: number; pageSize: number },
): Q;

function pageOf(
  query: AnyQueryInput | undefined,
  source: QueryMetadata, // a definition is one
): { page: number; pageSize: number };
```

Rules, the same for all three `with…` functions:

- They return a new value and never change the one passed in.
- They replace their own part and keep every other member.
- A part set to `undefined`, or to an empty list for `orderBy`, is removed
  from the value. Members are never present with an empty value.
- **Changing the filter or the order goes back to the first page**:
  `withWhere` and `withOrderBy` remove `offset`. `limit` is kept.
- `undefined` is accepted as the empty query. The empty query they return
  is `{}`, never `undefined`.

Paging, with pages counted from 1 (see also: the UI family's `Pagination`
component counts the same way):

| Function   | Result                                                                                               |
| ---------- | ---------------------------------------------------------------------------------------------------- |
| `withPage` | `limit` is `pageSize`; `offset` is `(page − 1) × pageSize`, left out when it is 0.                   |
| `pageOf`   | `pageSize` is `limit`, or the definition's `defaultLimit`; `page` is `floor(offset ÷ pageSize) + 1`. |

The total number of rows, which a pagination control also needs, comes
from the application's response, not from this package
([QY3](README.md#open-questions)).

Sorting needs no helper beyond `withOrderBy`. How a header cycles
(ascending, descending, off) and whether several columns can be sorted at
once are decisions of whatever shows the headers.

## URLs

A query in the address bar makes a filtered view shareable and keeps it
across reloads and the back button.

```ts
function serializeQuery(query: AnyQueryInput | undefined): string;

function deserializeQuery<F extends Fields>(
  definition: QueryDefinition<F>,
  text: string | null | undefined,
): QueryValidation<F>;
function deserializeQuery(
  metadata: QueryMetadata,
  text: string | null | undefined,
): QueryValidation<Fields>;
```

- **`serializeQuery`** returns the query's
  [text form](wire-format.md#text-form): canonical JSON. For the empty
  query it returns the empty string, so the caller can drop the parameter
  instead of writing `?q={}`.
- Equal queries serialize to equal strings. That makes the text usable as
  a cache key and as a cheap equality test.
- **`deserializeQuery`** always validates. A missing or empty text is the
  valid empty query. Text longer than `maxTextLength` (counted in Unicode
  code points) gives `text-too-long` without being parsed; text that is
  not JSON gives `malformed-text`; anything else goes through
  `validateQuery`. There is no way to get an unvalidated query out of a
  URL through this function.
- Like `validateQuery`, it accepts metadata in place of a definition, so a
  front end that received its definition as data can still read a query
  from the address bar. A field's own `schema` is then not run; the
  server's validation is what catches a value only a schema would
  reject.
- Neither function percent-encodes or decodes. The platform's URL APIs do
  that.
- The parameter name is the application's choice.

```ts
// reading
const checked = deserializeQuery(productQuery, url.searchParams.get("q"));
const value = checked.valid ? checked.query : {};

// writing
const text = serializeQuery(value);
if (text) url.searchParams.set("q", text);
else url.searchParams.delete("q");
```

An invalid query in a URL (an old bookmark after a field was removed) is
ordinary input, not an error to throw: the usual response is to fall back
to the empty query.

## Types for generic consumers

A component that works with any definition cannot be generic over every
definition's fields. Two things replace the generics:

| Type            | Stands for                      |
| --------------- | ------------------------------- |
| `QueryMetadata` | Any definition                  |
| `AnyQueryInput` | A query value of any definition |
| `AnyWhereInput` | A filter of any definition      |

Requirements on the types:

- Every `QueryDefinition<F>` is assignable to `QueryMetadata`.
- Every `QueryInput<F>` and `ValidatedQuery<F>` is assignable to
  `AnyQueryInput`, and every `WhereInput<F>` to `AnyWhereInput`.
- A value typed `AnyQueryInput` can be bound two ways to a variable typed
  `QueryInput<F>` without a cast in the consuming component's props.

How these are expressed in TypeScript is an implementation matter; v0
found that the erased forms have to be written with `any` to satisfy the
third requirement. Type tests pin all three.

A component that wants typed fragments from its user (preset filters,
say) is generic over `F extends Fields` for those props and takes
`typeof definition.fields` as `F`.

## What the query UI package builds on

The parts of this package that `@privaty/ui-query` needs, in one place. The
UI family's tables package needs none of them: it knows nothing of
queries, and is driven by the query UI package through plain props.

| Feature                                       | Uses                                                                                                                                                                                                           |
| --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The query state's value                       | `QueryInput<F>`, `ValidatedQuery<F>`, `validateQuery`, `AnyQueryInput`; the empty value is `{}`                                                                                                                |
| Filter bar and its editor                     | `QueryMetadata` (`fields`, `kind`, `operators`, `allowedValues`, `limits`), `OperatorName`, `operatorNames`, `OperatorShape`, `Condition`, `toConditions`, `fromConditions`, `validateCondition`, `QueryIssue` |
| Quick search and presets                      | `allOf`, `anyOf`, `WhereInput<F>` for typed fragments                                                                                                                                                          |
| Writing the filter                            | `withWhere`                                                                                                                                                                                                    |
| The order it hands a table                    | `FieldMetadata.sortable`, `OrderTerm`, `SortDirection`, `withOrderBy`                                                                                                                                          |
| The page                                      | `pageOf`, `withPage`, `limits.defaultLimit`, `limits.maxLimit`                                                                                                                                                 |
| The address bar, equality of filter fragments | `serializeQuery`, `deserializeQuery` (accepts metadata)                                                                                                                                                        |
| Rows held in the browser                      | `arrayQuery` from `@privaty/query/array` (accepts metadata)                                                                                                                                                    |

It needs nothing from valibot and nothing from the drizzle entry.

## Decisions

- **Metadata is a plain type that every definition satisfies.** v0 erased
  the generics with `QueryDef<any>` and the filter bar then reached into
  the valibot schema for closed sets. Plain data is easier to accept, to
  test with, and to send from a server.
- **Labels stay out.** The package is language-neutral in both senses. A
  display name in a definition would be a string the server has to
  translate.
- **The flat list of conditions is a first-class view of a filter**,
  because it is what nearly every filter bar shows. v0's bar could write a
  filter but never read one back, so a filter from a URL could not be
  shown.
- **`toConditions` gives `null`, not a best effort**, for a filter it
  cannot represent. Showing half a filter as if it were all of it is
  worse than saying so.
- **The reset-to-first-page rule lives in the helpers.** v0 had the
  "replace my part, keep the others" code twice, in the table and in the
  filter bar, and neither reset the offset.
- **The empty query is `{}`.** v0's components wrote `undefined` when
  nothing was left, which every consumer then had to handle.
- **Deserialization validates, always.** Text from a URL is the least
  trusted input there is, and the function's return type makes skipping
  validation impossible.
- **Metadata is enough for everything a front end does.** A front end that
  has only the data from `describeQuery` can validate, read a URL, page
  and run a query over rows in memory. v1's first draft let it validate
  but not deserialize or sort, which made metadata half a feature.
- **What takes a definition or metadata is typed with `QueryMetadata`**
  (2026-12-08): `describeQuery`, `validateCondition` and `pageOf`. Every
  definition is assignable to it, and a `QueryDefinition<F>` of one list
  is not assignable to the `QueryDefinition` of any list, since its
  schema's type is of its own fields. `validateQuery` and
  `deserializeQuery` have two signatures, because their result is typed
  by the fields where a definition is given.
- **`AnyValidatedQuery` beside the two erased types** (2026-12-08). A
  query validated with a typed definition is not assignable to
  `ValidatedQuery<Fields>`: an order term of one list names its own
  fields. What takes a validated query of any definition, a converter
  made from metadata and the query state of a list, takes
  `AnyValidatedQuery`, which still refuses a query that was never
  validated.
- **No percent-encoding in the package.** The platform does it correctly;
  a second layer is where double-encoding bugs come from.

## Acceptance checklist

- [x] Every definition is assignable to `QueryMetadata`; `describeQuery`
      returns data that survives a JSON round trip unchanged and equals
      the definition's own facts.
- [x] The three assignability requirements for the generic-consumer types
      are pinned by type tests.
- [x] `fromConditions`: none, one and several conditions give the listed
      shapes; two conditions on one field both survive.
- [x] `toConditions`: flat and nested `and` filters give their conditions
      in document order; a multi-operator condition gives one entry per
      operator; any `or` or `not` gives `null`; no filter gives `[]`.
- [x] `toConditions(fromConditions(list))` equals `list` for every list.
- [x] `validateCondition` agrees with `validateQuery` on the same
      condition, for every issue code that can apply to one condition.
- [x] `allOf` and `anyOf` drop `undefined`, return a single entry as is,
      and splice entries that are only an `and` or `or` list.
- [x] `withWhere` and `withOrderBy` keep other members, remove `offset`,
      keep `limit`, and never mutate their input.
- [x] `withPage` and `pageOf` are inverses for every page and page size
      within the limits.
- [x] No helper returns `undefined` for a query; an emptied query is `{}`
      with no members.
- [x] `serializeQuery` gives equal text for queries that differ only in
      member order, and the empty string for the empty query.
- [x] `deserializeQuery`: empty and missing text is valid and empty;
      over-long text is rejected before parsing; non-JSON text gives
      `malformed-text`; valid text gives the validated query.
- [x] `deserializeQuery(definition, serializeQuery(q))` returns `q` for
      every valid `q`.
- [x] `validateQuery`, `validateCondition`, `deserializeQuery`, `pageOf`
      and `arrayQuery` each work when given `describeQuery(definition)`
      after a JSON round trip, with the same outcome as with the
      definition wherever no field `schema` is involved.
- [x] Nothing in this document requires importing valibot.

## Open questions

| #    | Question                                                                                         | Leaning                                                                                         |
| ---- | ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| QY14 | Should there be a structured view for filters with `or` and `not`, for a nested group editor?    | Not in 1.0. A group editor can walk the filter tree directly; add helpers when one is built.    |
| QY15 | Should metadata carry display hints (a unit, a number format) so editors can format values?      | No. Formatting is keyed by field name in the user interface, like labels.                       |
| QY16 | Should `withPage` clamp to the definition's limits, or leave an out-of-range page to validation? | Leave it to validation. A helper that silently changes the page hides the bug that produced it. |
