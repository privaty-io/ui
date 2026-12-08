# Converters

Status: Approved; the array converter is built (2026-12-08), the drizzle converter is not · Tier 1.0 · v0: `drizzleQuery` exists; the contract and
the array converter are new

A converter turns a validated query into execution. It is the only code
that knows where a field's data lives: it binds each field name to a
column, an expression or an accessor. Converters sit at the edge, behind
their own entry points, so the definition and everything a browser imports
stay free of any engine.

Two ship with the package: one for drizzle, one for in-memory arrays. A
project can write its own against the contract below.

## Contents

- [Requirements](#requirements)
- [The drizzle converter](#the-drizzle-converter)
- [The array converter](#the-array-converter)
- [Text matching](#text-matching)
- [Writing a converter](#writing-a-converter)

## Requirements

Every converter, whoever writes it:

1. **Is created once** from a definition and one binding per field, and
   reused for every query.
2. **Fails when it is created, not when it is used**, if a field has no
   binding, if a binding names a field the definition does not have, or if
   a field grants an operator this converter cannot execute. A converter
   may define a default binding for fields that are given none; such a
   field then has a binding and the first of these does not apply. The
   array converter does this: a field without an accessor is read from the
   row's property of the same name.
3. **Accepts validated queries only.** Its methods take
   [`ValidatedQuery`](definition.md#validating-a-query). It does not
   validate and must not be given anything else.
4. **Does not trust that mark.** `ValidatedQuery` exists for the type
   checker only. At runtime it is an ordinary object, and plain
   JavaScript, a cast, or a change made after validation can put anything
   in it. So a converter looks up field bindings and operators only among
   its own entries, never through an object's prototype chain, and throws
   for a field it has no binding for and for an operator name it does not
   know, whatever the type system claimed. `__proto__`, `constructor` and
   `toString` are unknown names like any other. This is a second line of
   defence, not a substitute for validation: server code validates
   untrusted input itself, with `validateQuery` or `definition.schema`,
   before it converts.
5. **Implements the [semantics](wire-format.md#semantics)** of the wire
   format, including three-valued logic for null, and documents its
   behavior for everything listed there as left to the engine.
6. **Binds operands, never splices them.** An operand reaches the engine
   as a parameter or a value. It is never concatenated into query text.
7. **Keeps field names out of query text.** A field name selects a
   binding. Only the binding, which the developer wrote, becomes part of
   the query.
8. **Treats fragments as literal text.** For `contains`, `startsWith` and
   `endsWith`, every character of the operand matches itself on every
   engine the converter supports: whatever that engine uses as wildcards
   and escape characters is escaped.
9. **Treats patterns as the wire format defines them**: `%`, `_` and `\`
   as the escape, regardless of the engine's own defaults.
10. **Applies the defaults**: `direction` is `asc`, `offset` is 0, `limit`
    is the definition's `defaultLimit`. It hands out the limit and offset
    itself, so a handler cannot forget the fallback.
11. **Makes the order total.** Rows that the query's terms consider equal,
    and all rows when there is no `orderBy`, come back in a fixed order,
    so paging neither repeats nor skips rows.
12. **Produces one condition.** The filter comes out as a single unit that
    the application combines with its own conditions. A query can narrow
    what the application allows; it cannot widen it.

Authorization is not the converter's job. Tenant scoping, soft-delete
filters and permission checks are conditions the application adds next to
the converter's output, never fields a user can filter away.

## The drizzle converter

Entry point `@privaty/query/drizzle`. Server only.

```ts
function drizzleQuery<F extends Fields>(
  definition: QueryDefinition<F>,
  bindings: DrizzleBindings<F>,
  options: DrizzleQueryOptions<F>,
): DrizzleQuery<F>;

/** What a field's data is: a column, or any SQL expression. */
type DrizzleBinding = AnyColumn | SQL;
type DrizzleBindings<F extends Fields> = { [K in keyof F]: DrizzleBinding };

interface DrizzleQueryOptions<F extends Fields> {
  /** Makes the order total. Usually the primary key. Appended to every order, ascending. */
  tiebreak: DrizzleBinding | readonly DrizzleBinding[];
  /** String fields whose fragment operators ignore case. `true` for all of them. */
  caseInsensitive?: boolean | readonly (keyof F)[];
  /** Needed only when no binding is a column to read the dialect from. */
  dialect?: "postgres" | "mysql" | "sqlite";
}

interface DrizzleQuery<F extends Fields> {
  /** The filter as one condition; `undefined` when the query has none. */
  where(query: ValidatedQuery<F>): SQL | undefined;
  /** The order terms followed by the tiebreak. Never empty. */
  orderBy(query: ValidatedQuery<F>): SQL[];
  limit(query: ValidatedQuery<F>): number;
  offset(query: ValidatedQuery<F>): number;
}
```

```ts
const products$ = drizzleQuery(
  productQuery,
  {
    name: products.name,
    price: products.price,
    category: products.category,
    addedOn: products.createdAt,
  },
  { tiebreak: products.id },
);

export const getProducts = query(productQuery.schema, async (input) => {
  const where = and(products$.where(input), eq(products.tenantId, tenantId()));
  return db
    .select()
    .from(products)
    .where(where)
    .orderBy(...products$.orderBy(input))
    .limit(products$.limit(input))
    .offset(products$.offset(input));
});
```

### Behavior

- **Bindings.** A column, or an SQL expression for a computed value. A
  field for a joined value (a `supplierName` field, say, in another
  definition) is bound to the joined table's column like any other. The joins themselves are the application's: the
  converter does not add tables to a query.
- **`where`** returns one parenthesized condition, safe to combine with
  `and(…)`. Several operators in one condition, and several members of one
  node, are joined with `AND`.
- **`orderBy`** returns the query's terms in order, each ascending or
  descending, then every `tiebreak` binding ascending.
- **`limit`** and **`offset`** return numbers with the defaults applied.
- The same filter can be reused for a count: `where(input)` depends on
  nothing but the query.

### Operators in SQL

| Operator                 | SQL                                                       |
| ------------------------ | --------------------------------------------------------- |
| `eq`, `ne`               | `=`, `<>`                                                 |
| `gt`, `gte`, `lt`, `lte` | `>`, `>=`, `<`, `<=`                                      |
| `in`, `notIn`            | `IN (…)`, `NOT IN (…)`, one parameter per operand         |
| `contains`               | `LIKE` with the escaped operand between two `%`           |
| `startsWith`, `endsWith` | `LIKE` with the escaped operand before, or after, one `%` |
| `like`                   | `LIKE` with the operand as the pattern                    |
| `ilike`                  | The engine's case-insensitive `LIKE`                      |
| `isNull`, `isNotNull`    | `IS NULL`, `IS NOT NULL`                                  |
| `and`, `or`, `not`       | `AND`, `OR`, `NOT (…)`                                    |

- **Escaping.** In a fragment operand, `\`, `%` and `_` are each preceded
  by `\`. Every `LIKE` the converter emits states `\` as its escape
  character explicitly, so literal wildcards work on every dialect and do
  not depend on an engine default. In v0 this held on Postgres only.
- **The pattern is one bound parameter.** The `%` signs around a fragment
  are added to the parameter's value, not to the SQL text.
- **Null.** SQL's own three-valued logic is the wire format's, so nothing
  is added: `ne`, `notIn` and `not` leave out rows whose value is null.
- **Dates.** The operand is bound as its `YYYY-MM-DD` string. For a field
  bound to a timestamp column, the engine compares a timestamp with a
  date: `gte` and `lt` then mean "from the start of that day" and "before
  the start of that day", and `eq` matches midnight only. Grant such a
  field `comparison` and not `equality`
  ([definitions, QY4](definition.md#open-questions)).
- **`ilike`** is supported on Postgres. On a dialect without a
  case-insensitive `LIKE`, a definition that grants `ilike` makes
  `drizzleQuery` throw.

### Left to the engine, for this converter

| Aspect                   | Behavior                                                                                                                     |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| Case and accents in text | The column's collation, except as changed by `caseInsensitive` ([Text matching](#text-matching)).                            |
| Case in `like`           | The column's collation, as for any `LIKE` the engine runs. On engines whose default collation ignores case, `like` does too. |
| Case in `ilike`          | The engine's case-insensitive match. Refused at creation where there is none.                                                |
| Order of strings         | The column's collation.                                                                                                      |
| Where nulls sort         | The dialect's default. Not overridden.                                                                                       |

### To verify when building

- How to read the dialect from a drizzle column in the pinned
  `drizzle-orm` version, and that an expression-only binding set reports a
  clear error asking for `dialect`.
- The exact `ESCAPE` clause each dialect accepts for a backslash, with a
  bound pattern, including MySQL with and without its backslash-escape
  mode.
- Whether drizzle's own `like` helpers can carry an escape clause or the
  converter writes these conditions as SQL templates.
- That an operand list of `maxListLength` entries stays within every
  dialect's parameter limit together with a realistic query.
- Generated SQL for every operator, checked as text and parameters per
  dialect (v0 did this for Postgres).

## The array converter

Entry point `@privaty/query/array`. Runs anywhere.

It filters, sorts and pages an array of rows that is already in memory. It
has three uses: a filter bar over rows the browser already has, tests and
demos without a database, and an executable reference for the wire
format's semantics.

```ts
function arrayQuery<F extends Fields, Row>(
  definition: QueryDefinition<F>,
  accessors?: ArrayAccessors<F, Row>,
  options?: ArrayQueryOptions<F>,
): ArrayQuery<F, Row>;
function arrayQuery<Row>(
  metadata: QueryMetadata,
  accessors?: ArrayAccessors<Fields, Row>,
  options?: ArrayQueryOptions<Fields>,
): AnyArrayQuery<Row>; // the same, taking `AnyValidatedQuery`

/** How to read a field from a row. A field without one is read as `row[fieldName]`. */
type ArrayAccessors<F extends Fields, Row> = {
  [K in keyof F]?: (row: Row) => unknown;
};

interface ArrayQueryOptions<F extends Fields> {
  /** String fields whose fragment operators ignore case. `true` for all of them. */
  caseInsensitive?: boolean | readonly (keyof F)[];
  /** Sort strings by this locale's collation instead of by code unit. */
  locale?: string;
}

interface ArrayQuery<F extends Fields, Row> {
  /** A predicate for the query's filter. */
  matches(query: ValidatedQuery<F>): (row: Row) => boolean;
  /** A comparator for the query's order. */
  compare(query: ValidatedQuery<F>): (a: Row, b: Row) => number;
  /** Filter, sort and page in one step. `total` counts the matches before paging. */
  apply<Given extends Row>(
    rows: readonly Given[],
    query: ValidatedQuery<F>,
  ): { rows: Given[]; total: number };
}
```

```ts
// `addedOn` is not a property of the row: it is derived from a timestamp.
const products$ = arrayQuery(productQuery, {
  addedOn: (product) => product.createdAt.slice(0, 10),
});

const checked = validateQuery(productQuery, value);
const page = checked.valid ? products$.apply(allProducts, checked.query) : { rows: [], total: 0 };
```

### Behavior

- **Definition or metadata.** The converter needs only what
  [`QueryMetadata`](ui-integration.md#metadata) holds: the field names,
  each field's kind (to read and compare its values) and
  `limits.defaultLimit` (for paging). So it can be created from metadata
  alone, for a front end that received its definition as data. Nothing is
  unavailable in that case; the only difference is typing: the query
  argument and the accessor keys are then not checked against field
  names. A field's own `schema` never matters here, since converters do
  not validate.
- **Bindings.** An accessor for a field the definition does not have makes
  `arrayQuery` throw. A field without an accessor is not an error: it is
  read as `row[fieldName]`, which is this converter's default binding
  ([requirement 2](#requirements)).
- **Reading values.** `null` and `undefined` are null. Any other value
  must be of the field's kind: a string, a finite number, a boolean, or
  for `date` an ISO date string. Anything else (a `Date` object is the
  usual mistake) makes the converter throw, naming the field.
- **Matching** follows the wire format exactly, three-valued logic
  included. A row is kept only when the filter is true.
- **Sorting is stable.** Rows that the terms consider equal keep the order
  they had in the input, which is this converter's way of making the order
  total. Without `orderBy`, rows stay in input order.
- **`apply`** filters, then sorts, then skips `offset` rows and takes
  `limit`, with the defaults applied. It returns a new array and never
  changes the input.
- **Patterns and fragments are matched in linear time.** They are not
  compiled to backtracking regular expressions, so no operand can make
  matching slow.
- The predicate and comparator are built once per query and can be reused
  across calls.

### Left to the engine, for this converter

| Aspect                   | Behavior                                                                                                                                  |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Case and accents in text | Exact, except as changed by `caseInsensitive`. `ilike` and `caseInsensitive` compare after the runtime's locale-independent lower-casing. |
| Case in `like`           | Exact: this converter's `like` distinguishes case. That is its choice as an engine, not a rule of the format.                             |
| Order of strings         | By UTF-16 code unit, as JavaScript compares strings; with `locale`, by that locale's collation.                                           |
| Where nulls sort         | After every value in ascending order, before every value in descending order.                                                             |

## Text matching

Whether "comté" finds "Comté" is not decided by the wire format
([left to the engine](wire-format.md#left-to-the-engine)). It is decided
where the field is bound:

- By default both converters match text as their engine does: exactly, in
  the array converter; by the column's collation, in the drizzle
  converter.
- `caseInsensitive` on either converter makes `contains`, `startsWith` and
  `endsWith` ignore case for the listed string fields, or for all of them.
  The drizzle converter uses the engine's case-insensitive match where one
  exists and compares lower-cased text otherwise.
- `caseInsensitive` does not change `eq`, `ne`, `in`, `notIn` or the
  comparison operators. Wrapping a column in a function there would stop
  the engine from using its index. A field that must compare equal without
  regard to case is bound to a column with a case-insensitive type or
  collation.
- `like` matches case the way the engine does: by the column's collation
  in the drizzle converter, exactly in the array converter. It is not
  guaranteed to be case-sensitive, and `caseInsensitive` does not change
  it. `ilike` is the operator that asks for a case-insensitive pattern
  match, on engines that have one.

## Writing a converter

A converter for another engine (a search service, another query builder)
implements the [requirements](#requirements) against the wire format:

- Walk `where` as a tree of nodes; every member of a node is one operand
  of a conjunction.
- Look operators up by wire name and refuse, when the converter is
  created, any granted operator the engine cannot express.
- Keep bindings and operator handlers in lookups that have no inherited
  entries (or check for an own entry on every lookup), and throw for a
  miss ([requirement 4](#requirements)).
- Run the package's [semantics fixtures](wire-format.md#conformance-fixtures)
  against it. A converter that returns the expected rows for every fixture
  conforms.

The types a converter needs (`QueryDefinition`, `ValidatedQuery`,
`AnyWhereInput`, `OrderTerm`, `Operator`) are exported from the core entry.

## Decisions

- **Converters at the edge, behind their own entry points.** Carried over
  from v0. It is the client and server split the package exists for.
- **Validated input is enforced by the type system, and not trusted at
  runtime.** v0 said "feed it only validated input" in a comment. The type
  turns the common mistake into a compile error; the own-entries lookup
  covers what a type cannot (plain JavaScript, casts, mutation), so a
  crafted field name can never select something the developer did not
  bind.
- **The array converter reads unbound fields by name.** Requiring an
  accessor per field would make the common case, rows that already have
  the fields as properties, pure ceremony. It is stated as that
  converter's default binding so the creation-time rule stays one rule.
- **A tiebreak is required by the drizzle converter.** Offset paging over
  an order that is not total shows some rows twice and others never. One
  required option costs a line and removes the bug.
- **`limit` and `offset` come from the converter.** The default page size
  lives in the definition; every handler writing its own fallback is how
  one of them ends up without a limit.
- **The escape character is always stated.** v0 relied on Postgres's
  default and documented the other dialects as a known gap.
- **Unsupported operators fail at creation.** A definition shared by two
  back ends should not discover at query time that one of them lacks
  `ilike`.
- **Case-insensitivity is a converter option for fragment search only.**
  It is the one place where users expect it and where it costs nothing,
  since a substring search cannot use an ordinary index anyway.
- **Bindings may be SQL expressions.** v0 took columns only, which ruled
  out computed fields.
- **The array converter throws on a value of the wrong kind.** Treating it
  as null would hide the mistake as "the filter finds nothing".
- **`apply` gives back rows of the type it was given** (2026-12-08). It
  is generic over the rows, so a converter typed for what its accessors
  read returns a project's own row type and not that. `Row` is `unknown`
  where no accessor names it, which fits a converter that reads every
  field by name.
- **A converter made from metadata takes a query of any definition**
  (2026-12-08): `AnyArrayQuery`, whose methods take `AnyValidatedQuery`.
  The usual caller validated with the typed definition and filters with a
  converter made from what a server sent, and
  [the two types do not meet otherwise](ui-integration.md#decisions).
- **The array converter is built before the drizzle one, and here**
  (2026-12-08). See the [package's Decisions](README.md#decisions). The
  items below that name both converters are ticked for the array converter
  where they say so.
- **No authorization in converters.** A filter the user controls is not a
  security boundary.

## Acceptance checklist

The drizzle converter is not built: an item that is its alone is open, and
one that names both says what holds for the array converter.

- [ ] Creating the drizzle converter throws for a missing binding.
      Creating either converter throws for a binding (an accessor, for the
      array converter) for an unknown field and for a granted operator it
      cannot execute. The array converter reads a field without an
      accessor from the row's property of that name. _Array: done._
- [x] Passing an unvalidated `QueryInput` to any converter method is a
      compile error. _Pinned for the array converter, made from a
      definition and from metadata._
- [ ] A query object that reaches a converter with a field or operator
      name it has no entry for makes the method throw, for both
      converters. The test uses `__proto__`, `constructor` and `toString`
      as field names and as operator names, passed through a cast, and
      asserts that nothing is read through a prototype chain. _Array:
      done._
- [x] `arrayQuery` created from `describeQuery(definition)` returns the
      same rows as one created from the definition, for every semantics
      fixture.
- [ ] Both converters return the expected rows, in the expected order,
      for every semantics fixture; the drizzle converter against a real
      database of each supported dialect. _Array: done._
- [ ] Null: a row with a null value is excluded by `eq`, `ne`, `in`,
      `notIn`, the comparison and text operators, and by `not` around any
      of them; included only by `isNull`. _Array: done, by the fixtures._
- [ ] Fragment operands containing `%`, `_` and `\` match those characters
      literally, on every supported dialect and in the array converter.
      _Array: done, by the fixtures._
- [ ] Pattern operands honor `%`, `_` and `\` identically in both
      converters. _Array: done, by the fixtures the drizzle converter is
      to pass as well._
- [ ] Drizzle: every operand is a bound parameter; the SQL text of a
      query does not change with its operands, and contains no field
      name.
- [ ] Drizzle: `orderBy` always ends with the tiebreak and is never
      empty; paging through a table with many equal sort values visits
      every row exactly once.
- [ ] Drizzle: `where` combined with an application condition through
      `and` keeps the application condition in force for every query,
      including one whose filter is a top-level `or`.
- [ ] `limit` and `offset` return the defaults for a query without them.
      _Array: `apply` pages by them, in the fixtures. The two methods are
      the drizzle converter's._
- [ ] `caseInsensitive` affects the three fragment operators only, for the
      listed fields only. _Array: done._
- [x] Array: stable sort; input array unchanged; `total` is the count
      before paging.
- [x] Array: a pathological pattern (many `%` against a long value)
      finishes in time proportional to pattern length times value length.
- [x] Array: a value of the wrong kind throws, naming the field.
- [ ] The core entry's bundle contains no drizzle code.

## Open questions

| #    | Question                                                                                                     | Leaning                                                                                                                                          |
| ---- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| QY10 | Should the drizzle converter emulate `ilike` on dialects without it (lower-casing both sides)?               | Not in 1.0. Refusing at creation is honest; emulation can be added without changing the API.                                                     |
| QY11 | Should the drizzle converter move to its own package when the repository is split, as v0 planned?            | Yes, at the split. The entry point's contents and contract stay the same.                                                                        |
| QY12 | Should the array converter be part of 1.0, or follow?                                                        | 1.0. It is small, it is the reference the fixtures are checked against, and without it a filter bar cannot work on rows that are already loaded. |
| QY13 | Should a date field bound to a timestamp column get help from the converter (turning `eq` into a day range)? | Not in 1.0. It needs a time zone, which the wire format deliberately does not have. Revisit together with a `dateTime` kind (QY4).               |
