# `@privaty/query`

Status: Approved

Filtering, sorting and paging as plain data. A project describes which
fields of a list can be filtered and how; the user interface builds a query
against that description; the server validates the query and a converter
turns it into a database query.

The package is standalone. It is an engine, not user interface: it imports
nothing from the UI family, and the user interface for it (the filter bar,
the search, the query state of a list view) is a separate package,
`@privaty/ui-query`, built on this one and on the core UI library. It
exists in v0 and works; this spec fixes its contract for v1 so that package
can be built against it.

**Where it is going** (decided 2026-12-01):

- It becomes a project of its own, outside the UI repository. Its
  TypeScript side is built here first, as `packages/query`
  ([Decisions](#decisions)), and leaves with its spec in one move. The spec
  stays here until then, so the whole family can be designed together.
- The usual backend of the projects that use it is a Go API, not a
  TypeScript server. After the TypeScript implementation, the expected
  next step is a Go implementation of the same wire format: a validator,
  and a builder that turns a valid query into SQL. The drizzle converter
  serves TypeScript backends; it is not the main road.
- The [wire format](wire-format.md) is what the two implementations
  share, which is why it is specified as a document of its own, with
  conformance fixtures any implementation can run.

Because it will move, nothing in these documents depends on the UI family's
specs. Where one is mentioned (the date strings of the calendar engine, the
`Pagination` component) it is marked "see also" and is informative only:
every rule this package needs, the `YYYY-MM-DD` date format included, is
stated here.

## Contents

- [Documents](#documents)
- [How it fits together](#how-it-fits-together)
- [Scope](#scope)
- [Public surface](#public-surface)
- [Catalogue](#catalogue)
- [Build order](#build-order)
- [Changes from v0](#changes-from-v0)
- [Decisions](#decisions)
- [Acceptance checklist](#acceptance-checklist)
- [Open questions](#open-questions)

## Documents

| Document                               | What it holds                                                                                                                                                 | Status   |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| [definition.md](definition.md)         | The TypeScript side: defining fields and a query, capability sets, limits, the types of a query value, `validateQuery`                                        | Approved |
| [wire-format.md](wire-format.md)       | The JSON format, version 1, in language-neutral terms: the operator table, grammar, values, limits, semantics, validation rules and issue codes. Stands alone | Approved |
| [converters.md](converters.md)         | The converter contract, the drizzle converter and the array converter                                                                                         | Approved |
| [ui-integration.md](ui-integration.md) | What a user interface reads from a definition and the helpers for building query values                                                                       | Approved |

## How it fits together

| Piece           | Where it runs                               | What it does                                                                                   |
| --------------- | ------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| **Definition**  | Shared code                                 | Names the fields, their kinds and the operators each one grants. No database, no column names. |
| **Wire format** | Between the two                             | A query as JSON: a filter tree, an order and a page. The only thing that crosses the network.  |
| **Validation**  | Both sides                                  | Checks a query against a definition. On the server it is the trust boundary.                   |
| **Converter**   | Server (or client, for the array converter) | Binds field names to columns and turns a validated query into execution.                       |

The split is the point of the package: everything a browser needs is free
of any database engine, and the only code that knows a column exists is the
converter at the edge.

## Scope

**In the package**

- Describing filterable and sortable fields.
- The wire format and its validation.
- Converters for drizzle and for in-memory arrays.
- The data and helpers a user interface needs to build and edit queries.

**Not in the package**

| Concern                                           | Where it lives                                                              |
| ------------------------------------------------- | --------------------------------------------------------------------------- |
| Filter bars, chips, a query state for a list view | `@privaty/ui-query`                                                         |
| Sortable headers, pagination                      | The UI family's tables package and core, which know nothing of this package |
| Labels for fields and operators                   | The user interface                                                          |
| The shape of a response (rows, total count)       | The application                                                             |
| Fetching, caching, debouncing                     | The application                                                             |

**Not goals for v1**

- Traversing relations on the wire (`supplier.name`). A joined column is an
  ordinary field that the converter binds to the joined column.
- Aggregation, grouping, selecting columns, full-text search ranking.
- Cursor-based paging ([QY2](#open-questions)).
- Validators in other languages. The wire-format document is written so
  that they can be built; building them is later work.

## Public surface

Three entry points.

| Entry                    | Safe in the browser | Holds                                                    |
| ------------------------ | ------------------- | -------------------------------------------------------- |
| `@privaty/query`         | Yes                 | Definitions, operators, validation, value helpers, types |
| `@privaty/query/array`   | Yes                 | The in-memory converter                                  |
| `@privaty/query/drizzle` | No, server only     | The drizzle converter                                    |

Rules, enforced by lint as in v0:

- Nothing in the package imports from `@privaty/ui` or any other package of
  the family.
- Only the `drizzle` entry imports `drizzle-orm`.

**Dependencies**

| Package       | Kind          | Used by                                     |
| ------------- | ------------- | ------------------------------------------- |
| `valibot`     | Peer          | Field value schemas and `definition.schema` |
| `drizzle-orm` | Optional peer | The `drizzle` entry only                    |

## Catalogue

Everything the package exports. Tier `1.0` is required for the 1.0 release.
Status: `—` not started, then `Draft`, `In review`, `Approved`, `Built`.

### Definition — `@privaty/query`

| Name                                                                                                                                | Kind      | What it is                                         | In v0                     | Tier | Spec                                   |
| ----------------------------------------------------------------------------------------------------------------------------------- | --------- | -------------------------------------------------- | ------------------------- | ---- | -------------------------------------- |
| `field`                                                                                                                             | function  | Declares one filterable field                      | Exists; options reworked  | 1.0  | [Built](definition.md#fields)          |
| `defineQuery`                                                                                                                       | function  | Builds a definition from fields and limits         | Exists; options renamed   | 1.0  | [Built](definition.md#definitions)     |
| `eq`, `ne`, `gt`, `gte`, `lt`, `lte`, `isIn`, `notIn`, `contains`, `startsWith`, `endsWith`, `like`, `ilike`, `isNull`, `isNotNull` | constants | The fifteen operators                              | Exist                     | 1.0  | [Built](definition.md#operators)       |
| `equality`, `comparison`, `membership`, `text`, `pattern`, `nullable`, `scalar`                                                     | constants | Capability sets to spread into a field's operators | Exist; `ordering` renamed | 1.0  | [Built](definition.md#capability-sets) |
| `stringOperators`, `numberOperators`, `dateOperators`, `booleanOperators`                                                           | constants | The default operators of each kind                 | `str` only                | 1.0  | [Built](definition.md#capability-sets) |
| `operatorNames`                                                                                                                     | constant  | Every operator name, for exhaustive label maps     | New                       | 1.0  | [Built](definition.md#operators)       |
| `wireFormatVersion`                                                                                                                 | constant  | `1`                                                | New                       | 1.0  | [Built](definition.md#types)           |
| `FieldKind`, `Operator`, `OperatorName`, `OperatorShape`                                                                            | types     |                                                    | Exist; `OperatorName` new | 1.0  | [Built](definition.md#types)           |
| `KindValue`                                                                                                                         | type      | The TypeScript type of a kind's values             | New                       | 1.0  | [Built](definition.md#kinds)           |
| `FieldDefinition`, `FieldOptions`                                                                                                   | types     | What `field` returns and takes                     | `FieldDef`                | 1.0  | [Built](definition.md#fields)          |
| `Fields`, `QueryDefinition`                                                                                                         | types     |                                                    | `QueryDef`                | 1.0  | [Built](definition.md#definitions)     |
| `QueryLimits`                                                                                                                       | type      | The eight limits, all optional                     | `QueryOptions`            | 1.0  | [Built](definition.md#limits)          |

### Query values and validation — `@privaty/query`

| Name                                                                       | Kind     | What it is                                                                         | In v0                         | Tier | Spec                                                   |
| -------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------------------------- | ----------------------------- | ---- | ------------------------------------------------------ |
| `QueryInput`, `WhereInput`, `ConditionInput`, `OrderTerm`, `SortDirection` | types    | A query value typed from a definition                                              | Exist; `OrderByInput` renamed | 1.0  | [Built](definition.md#query-values)                    |
| `AnyQueryInput`, `AnyWhereInput`, `AnyValidatedQuery`                      | types    | The same with field typing erased, for generic consumers                           | Exist                         | 1.0  | [Built](ui-integration.md#types-for-generic-consumers) |
| `ValidatedQuery`                                                           | type     | A query value that has passed validation. A compile-time mark only                 | New                           | 1.0  | [Built](definition.md#validating-a-query)              |
| `validateQuery`                                                            | function | Validates a whole query against a definition or metadata, returning coded issues   | New                           | 1.0  | [Built](definition.md#validating-a-query)              |
| `validateCondition`                                                        | function | Validates one field, operator and value                                            | New                           | 1.0  | [Built](ui-integration.md#validating-a-draft)          |
| `QueryValidation`, `QueryIssue`, `QueryIssueCode`                          | types    | The result of validation; the codes are the [wire format's](wire-format.md#issues) | New                           | 1.0  | [Built](definition.md#validating-a-query)              |

### For user interfaces — `@privaty/query`

| Name                                             | Kind      | What it is                                                                                              | In v0                        | Tier | Spec                                                 |
| ------------------------------------------------ | --------- | ------------------------------------------------------------------------------------------------------- | ---------------------------- | ---- | ---------------------------------------------------- |
| `QueryMetadata`, `FieldMetadata`                 | types     | The plain-data view of a definition that a user interface reads                                         | `AnyQueryDef`                | 1.0  | [Built](ui-integration.md#metadata)                  |
| `describeQuery`                                  | function  | A definition's metadata as JSON-safe data                                                               | New                          | 1.0  | [Built](ui-integration.md#metadata)                  |
| `Condition`                                      | type      | One field, operator and value                                                                           | New (private in v0's tables) | 1.0  | [Built](ui-integration.md#conditions)                |
| `toConditions`, `fromConditions`                 | functions | Between a filter tree and a flat list of conditions                                                     | New                          | 1.0  | [Built](ui-integration.md#conditions)                |
| `allOf`, `anyOf`                                 | functions | Combine filter fragments                                                                                | New                          | 1.0  | [Built](ui-integration.md#combining-fragments)       |
| `withWhere`, `withOrderBy`, `withPage`, `pageOf` | functions | Change one part of a query and keep the rest                                                            | New                          | 1.0  | [Built](ui-integration.md#several-writers-one-value) |
| `serializeQuery`, `deserializeQuery`             | functions | A query as canonical text, for URLs and cache keys. Reading validates, against a definition or metadata | New                          | 1.0  | [Built](ui-integration.md#urls)                      |

### Converters

| Name                                                                       | Entry                    | What it is                                                       | In v0                       | Tier | Spec                                            |
| -------------------------------------------------------------------------- | ------------------------ | ---------------------------------------------------------------- | --------------------------- | ---- | ----------------------------------------------- |
| `drizzleQuery`                                                             | `@privaty/query/drizzle` | Binds a definition to drizzle columns                            | Exists; extended            | 1.0  | [Approved](converters.md#the-drizzle-converter) |
| `DrizzleBindings`, `DrizzleBinding`, `DrizzleQuery`, `DrizzleQueryOptions` | `@privaty/query/drizzle` | Types                                                            | `ColumnMap`, `DrizzleQuery` | 1.0  | [Approved](converters.md#the-drizzle-converter) |
| `arrayQuery`                                                               | `@privaty/query/array`   | Filters, sorts and pages an array, from a definition or metadata | New                         | 1.0  | [Built](converters.md#the-array-converter)      |
| `ArrayAccessors`, `ArrayQuery`, `AnyArrayQuery`, `ArrayQueryOptions`       | `@privaty/query/array`   | Types                                                            | New                         | 1.0  | [Built](converters.md#the-array-converter)      |

### Artifacts

| Name                 | What it is                                                                           | In v0          | Tier | Spec                                         |
| -------------------- | ------------------------------------------------------------------------------------ | -------------- | ---- | -------------------------------------------- |
| Wire-format document | [wire-format.md](wire-format.md), published with the package                         | README section | 1.0  | Approved                                     |
| Conformance fixtures | JSON files of definitions, queries and expected outcomes, published with the package | New            | 1.0  | [Built](wire-format.md#conformance-fixtures) |

## Build order

Each step needs only the ones before it.

| Step | Builds                                                           | Unlocks                                                               |
| ---- | ---------------------------------------------------------------- | --------------------------------------------------------------------- |
| 1    | Operators, `field`, `defineQuery`, the types                     | Definitions can be written and type-checked                           |
| 2    | Validation and the conformance fixtures                          | The server boundary; every later test runs on the fixtures            |
| 3    | Metadata, conditions, fragment and paging helpers, serialization | `@privaty/ui-query` can build its query state and filter bar          |
| 4    | The array converter                                              | An executable reference for the semantics; filtering client-side rows |
| 5    | The drizzle converter                                            | Server execution                                                      |

Steps 1 to 4 are built (2026-12-08), in `packages/query` of this
repository. Step 5 is left for the engine's own project.

## Changes from v0

v1 is a new major version, so names and shapes that were inconsistent are
fixed now. The operators' wire names do not change.

| v0                                                                                                                  | v1                                                                                                                 | Why                                                                                                                            |
| ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| `field({ ops })`, required                                                                                          | `operators`, optional; defaults to the kind's set                                                                  | Spelled out. Most fields want the usual set for their kind.                                                                    |
| `schema` required; any valibot schema                                                                               | `schema` optional; the kind fixes the value's type and the schema only narrows it                                  | v0 accepted `kind: "number"` with a string schema. The wire format needs one value type per kind.                              |
| A closed set of values was found by looking inside the valibot schema                                               | `allowedValues` on the field                                                                                       | A user interface should not read a validator's internals.                                                                      |
| `contains`, `startsWith`, `endsWith`, `like`, `ilike` had shape `value` and were checked against the field's schema | Shape `text`: the operand is a plain string                                                                        | A fragment of an email address is not an email address. v0 could not search such a field.                                      |
| Capability set `ordering`                                                                                           | `comparison`                                                                                                       | "Ordering" also means sorting, which is `orderBy`.                                                                             |
| Capability set `str`                                                                                                | `stringOperators`, with `numberOperators`, `dateOperators`, `booleanOperators`                                     | One set per kind, named alike. The order of a set is the order a user interface shows.                                         |
| Kind and operator mismatch caught by types only                                                                     | Also an error when `field` runs                                                                                    | Plain JavaScript and casts could slip through.                                                                                 |
| Field names unrestricted (except `and`, `or`, `not`)                                                                | Must be identifiers                                                                                                | Leaves room for future syntax and keeps names safe in URLs and other languages.                                                |
| `defineQuery(fields, options)`, `def.options`, `QueryOptions`                                                       | `defineQuery(fields, limits)`, `definition.limits`, `QueryLimits`                                                  | Every option is a limit.                                                                                                       |
| Limits: depth, list length, `limit`                                                                                 | Adds `maxConditions`, `maxStringLength`, `maxOffset`, `maxTextLength`, `defaultLimit`                              | v0 capped depth but not width: a filter could hold any number of conditions.                                                   |
| No default page size; each handler wrote `input.limit ?? 50`                                                        | `defaultLimit` in the definition; converters apply it                                                              | A forgotten fallback meant an unbounded query.                                                                                 |
| `orderBy: [{ field, dir }]`                                                                                         | `orderBy: [{ field, direction }]`                                                                                  | Spelled out; the UI family's tables say `direction` too.                                                                       |
| The same field could appear twice in `orderBy`                                                                      | Rejected                                                                                                           | The second term can never have an effect.                                                                                      |
| `OrderByInput`                                                                                                      | `OrderTerm`                                                                                                        | It is one term of the order.                                                                                                   |
| `QueryDef`, `FieldDef`                                                                                              | `QueryDefinition`, `FieldDefinition`                                                                               | No abbreviations in names.                                                                                                     |
| `AnyQueryDef` (`QueryDef<any>`)                                                                                     | `QueryMetadata`                                                                                                    | Generic consumers need the data, not the generics. A plain type every definition satisfies.                                    |
| Validation only through `v.parse(def.schema, input)`                                                                | `validateQuery` with coded issues; `definition.schema` stays                                                       | Error codes are part of a language-neutral contract; a valibot message is not.                                                 |
| A field's schema could transform values                                                                             | Validation never changes the query                                                                                 | The validated value must still be the wire format.                                                                             |
| Converters accept any `QueryInput`                                                                                  | Converters accept `ValidatedQuery` only, and still look up fields and operators among their own entries at runtime | "Only ever feed it validated input" becomes a compile error instead of a comment; the runtime check covers what a type cannot. |
| `drizzleQuery`: columns only; `where`, `orderBy`                                                                    | Bindings may be SQL expressions; adds `limit`, `offset`, a required tiebreak and a case-insensitivity option       | Computed fields; stable pages; search that ignores case.                                                                       |
| Literal wildcards unreliable outside Postgres                                                                       | The converter states the escape character on every dialect                                                         | v0 documented this as a known gap.                                                                                             |
| Granting an operator the engine lacks failed when a query used it                                                   | Fails when the converter is created                                                                                | Found at startup, not by a user.                                                                                               |
| How null values compare: whatever the engine did                                                                    | Three-valued logic, specified                                                                                      | Two converters must agree on which rows match.                                                                                 |
| Format of a `date` value: whatever the schema allowed                                                               | `YYYY-MM-DD`, fixed by the wire format                                                                             | One format in every language. (See also: the UI libraries' date values use the same string.)                                   |
| `like` documented as case-sensitive                                                                                 | Case in `like` is left to the engine and collation; `ilike` is the case-insensitive operator                       | A plain pattern match follows the column's collation, which several engines make case-insensitive by default.                  |
| No in-memory converter (the playground hand-wrote one)                                                              | `@privaty/query/array`                                                                                             | Client-side rows, tests, and an executable reference for the semantics.                                                        |
| No URL form                                                                                                         | `serializeQuery`, `deserializeQuery`                                                                               | Shareable, bookmarkable filters without each project inventing an encoding.                                                    |
| An empty query was `undefined` in v0's tables package                                                               | An empty query is `{}`                                                                                             | One empty value.                                                                                                               |

## Decisions

- **The wire format is the product.** It is specified as its own versioned
  document, independent of TypeScript and of any validation library, so a
  backend in another language can implement it. The TypeScript package is
  one implementation.
- **A definition grants; everything else is rejected.** Fields and
  operators that were not declared do not exist as far as a query is
  concerned. Validators and converters both enforce it, each against its
  own entries only.
- **The wire-format document stands alone; the TypeScript API lives next
  to it.** The operator table, value rules and issue codes are in
  [wire-format.md](wire-format.md) with no code in it. Types and function
  signatures are in [definition.md](definition.md) and
  [ui-integration.md](ui-integration.md).
- **Metadata is enough for a front end.** Validation, URL reading, paging
  and the array converter all accept `QueryMetadata` in place of a
  definition. Only a field's own `schema` and per-field typing need the
  definition in code.
- **The core is free of any engine.** Carried over from v0. It is what lets
  the same definition file be imported by the browser and the server.
- **valibot stays the validation dependency in 1.0.** It works, it is
  small, and the projects using this package already write valibot schemas.
  What changes is that it is no longer the _contract_: the rules live in the
  wire-format document, a field's schema is an optional narrowing instead of
  the definition of its type, and nothing a user interface needs requires
  looking inside a valibot object. `definition.schema` is a valibot schema
  and therefore also a Standard Schema, so anything that accepts Standard
  Schema (SvelteKit remote functions, `@privaty/ui-forms`) takes it without
  knowing valibot. See [QY1](#open-questions).
- **URL serialization belongs here**, as canonical JSON in one parameter.
  A query in a URL is the wire format in another envelope, and a server
  reading it from a GET request needs the same rules.
- **An array converter ships with the package.** The semantics need an
  executable reference, and a filter bar over rows that are already in the
  browser needs something to run the filter.
- **Responses are out of scope.** The package describes the question, not
  the answer.
- **The TypeScript side is built in the UI repository first** (2026-12-08).
  The plan was for the engine to leave when building starts. No project
  for it exists yet, and `@privaty/ui-query` cannot be built without the
  engine's definitions, validation, helpers and array converter. So steps
  1 to 4 are built here, as `packages/query`: a package that imports
  nothing of the family (`oxlint.config.ts` refuses it, and
  `boundaries.test.ts` reads its imports), has no Svelte and no DOM in it,
  and is compiled by `tsc` alone, so that the folder and these five
  documents move out as they are.
- **The drizzle converter is not built here.** It needs a database of
  each dialect to be tested against, which this repository has no use for
  otherwise, and no package of the family needs it. It is the first thing
  to build in the engine's own project.
- **The fixtures are generated once and kept as JSON.** They are in
  `packages/query/fixtures`: `validation.json` (193 cases, each invalid
  one with exactly one defect, its code and its path) and
  `semantics.json` (66 cases, each with the ids of the rows it returns).
  A case names what it shows, so a failure in another language reads as
  a sentence. The TypeScript tests run every case against the definition
  and against its metadata.

## Acceptance checklist

- [x] The core entry and the array entry import no database engine and no
      package of the UI family; lint fails if they do.
- [ ] Only the drizzle entry imports `drizzle-orm`. _The drizzle converter
      is not built yet._
- [ ] A browser bundle that imports a definition file contains no engine
      code. _Holds for what is built, which has no engine in it; it is to
      be checked on a bundle once the drizzle entry exists._
- [ ] Every export in the catalogue exists, is typed, and is documented.
      _Every export but the drizzle converter's: `boundaries.test.ts`
      holds the names of both entries, `entry.test.ts` the types._
- [ ] The wire-format document and the conformance fixtures are in the
      published package. _The fixtures are (`fixtures/*.json`, an export of
      the package). The document is in `specs/query` until the engine
      leaves._
- [ ] Every item of the acceptance checklists in the four documents
      passes. _All but the drizzle converter's, and the one review item of
      the wire format._

## Open questions

| #   | Question                                                                                                                                   | Leaning                                                                                                                                                                                                        |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| QY1 | Drop the valibot peer and accept any synchronous Standard Schema for a field's `schema`, with the package's own validator for the grammar? | Not in 1.0. The API no longer exposes valibot to anyone who only _uses_ a definition, and widening `schema` later is not a breaking change. Do it when a project that does not use valibot adopts the package. |
| QY2 | Cursor-based paging next to `limit` and `offset`?                                                                                          | Later, as a wire-format minor version. Offset paging covers the tables in the family today.                                                                                                                    |
| QY3 | Should the package define a response envelope (`rows`, `total`)?                                                                           | No. The user interface takes rows and a total as two plain facts from the page. The array converter's `apply` returns `rows` and `total` as a convenience, not as a contract.                                  |
