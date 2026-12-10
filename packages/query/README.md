# @privaty/query

Filtering, sorting and paging as plain data. A project describes which
fields of a list can be filtered and how; a user interface builds a query
against that description; the server validates the query and a converter
turns it into execution.

It is an engine, not user interface. It imports nothing of the Privaty UI
family, has no DOM in it, and everything in its main entry is safe in a
browser. The user interface for it is `@privaty/ui-query`.

```bash
pnpm add @privaty/query valibot
```

> 1.0 is in alpha: install with the `next` tag. `valibot` is a peer
> dependency. The package lives in the UI repository for now and is to
> become a project of its own, with an implementation in Go beside this
> one.

## How it fits together

| Piece           | Where it runs | What it does                                                                                  |
| --------------- | ------------- | --------------------------------------------------------------------------------------------- |
| **Definition**  | Shared code   | Names the fields, their kinds and the operators each one grants. No database, no column names |
| **Wire format** | Between       | A query as JSON: a filter tree, an order and a page. The only thing that crosses the network  |
| **Validation**  | Both sides    | Checks a query against a definition. On the server it is the trust boundary                   |
| **Converter**   | At the edge   | Binds field names to data and turns a validated query into execution                          |

## Defining a query

```ts
import { defineQuery, field, numberOperators, scalar } from "@privaty/query";

export const productQuery = defineQuery(
  {
    name: field({ kind: "string" }),
    price: field({ kind: "number", operators: numberOperators }),
    category: field({
      kind: "string",
      allowedValues: ["cheese", "wine", "bread"],
      operators: scalar,
      sortable: false,
    }),
    addedOn: field({ kind: "date" }),
    inStock: field({ kind: "boolean" }),
  },
  { defaultLimit: 25, maxLimit: 100 },
);
```

- A field has a **kind** (`string`, `number`, `date`, `boolean`), which
  fixes the type of its values and which operators can be granted at all:
  `contains` on a number field does not compile, and fails where `field`
  runs.
- Without `operators` a field grants the usual set of its kind
  (`stringOperators`, `numberOperators`, `dateOperators`,
  `booleanOperators`). The capability sets `equality`, `comparison`,
  `membership`, `text`, `pattern`, `nullable` and `scalar` are spread to
  build another.
- A definition grants, and everything else is refused: a field or an
  operator that was not declared does not exist as far as a query is
  concerned.
- `schema` narrows a field's values with a valibot schema, and
  `allowedValues` says a closed set, which a user interface offers as a
  choice.
- The second argument holds the limits: page size, depth, the number of
  conditions, the length of lists and strings. Each has a default.

## The wire format

A query is one JSON object, and `{}` is the empty one:

```json
{
  "where": {
    "category": { "in": ["cheese", "wine"] },
    "or": [{ "name": { "contains": "comté" } }, { "price": { "gte": 50, "lte": 100 } }]
  },
  "orderBy": [{ "field": "price", "direction": "desc" }, { "field": "name" }],
  "limit": 50,
  "offset": 100
}
```

The format is version 1 and is specified apart from any language, in
[`specs/query/wire-format.md`](../../specs/query/wire-format.md): the
fifteen operators, the grammar, the values (a date is `YYYY-MM-DD`), the
limits, how null compares, and the code of every issue. In TypeScript a
query is typed from its definition: `QueryInput<typeof productQuery.fields>`.

## Validating

```ts
import { validateQuery } from "@privaty/query";
import { productQuery } from "./products.js";

const validation = validateQuery(productQuery, await request.json());
if (!validation.valid) {
  // Each issue has a stable code, the path to the member and a message for developers.
  return Response.json({ issues: validation.issues }, { status: 422 });
}
const { query } = validation;
```

`validateQuery` never throws, whatever it is given, and never changes the
query. What it returns is a `ValidatedQuery`, and a converter takes
nothing else: feeding one unvalidated input is a compile error.

## Converters

`@privaty/query/array` filters, sorts and pages rows that are already in
memory, by the wire format's semantics: rows a browser holds, tests
without a database, and the reference the fixtures are checked against.

```ts
import { arrayQuery } from "@privaty/query/array";

const products = arrayQuery(productQuery);
const { rows, total } = products.apply(allProducts, query);
```

A converter for drizzle is specified
([`specs/query/converters.md`](../../specs/query/converters.md)) and not
built yet. Rolling your own is implementing against the wire format.

## For a user interface

- `describeQuery(definition)` gives a definition as plain JSON. Validation,
  the text form, paging and the array converter all take that metadata in
  place of a definition, so a front end that does not share the server's
  code can be sent it.
- `toConditions` and `fromConditions` go between a filter tree and a flat
  list of conditions, `validateCondition` checks one draft, and `allOf`
  and `anyOf` combine fragments.
- `withWhere`, `withOrderBy`, `withPage` and `pageOf` change one part of a
  query and keep the rest.
- `serializeQuery` gives a query as canonical text, for a URL or a cache
  key: equal queries give equal text, and the empty query gives the empty
  string. `deserializeQuery` reads it back and validates it, always.

## Conformance fixtures

The package publishes its test cases as JSON, so an implementation in
another language runs the same ones:

```ts
import validation from "@privaty/query/fixtures/validation.json" with { type: "json" };
import semantics from "@privaty/query/fixtures/semantics.json" with { type: "json" };
```

`validation.json` holds 193 queries with the expected outcome, each
invalid one with exactly one defect, its code and its path.
`semantics.json` holds 66 queries with the rows each returns.

## Entry points

| Entry                            | Safe in the browser | Holds                                                    |
| -------------------------------- | ------------------- | -------------------------------------------------------- |
| `@privaty/query`                 | Yes                 | Definitions, operators, validation, value helpers, types |
| `@privaty/query/array`           | Yes                 | The in-memory converter                                  |
| `@privaty/query/fixtures/*.json` | Yes                 | The conformance fixtures                                 |

Not in the package: traversing relations on the wire, aggregation and
grouping, cursor paging, the shape of a response, fetching and caching.
The specification is in [`specs/query`](../../specs/query).

## License

Apache-2.0
