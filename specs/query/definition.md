# Definitions

Status: Built (2026-12-08) · Tier 1.0 · v0: `field`, `defineQuery`, the operators and
capability sets; reworked

A definition says what can be asked of one list: which fields exist, what
kind of value each holds, which operators each grants, and how large a
query may be. It is written once, in code shared by browser and server, and
contains nothing about a database.

This document is the TypeScript side of the package: how a definition is
written, the types of a query value, and how a query is validated in code.
The rules themselves, in language-neutral form, are the
[wire format](wire-format.md), which does not depend on this document.

```ts
import { defineQuery, field, nullable, numberOperators, scalar } from "@privaty/query";

export const productQuery = defineQuery({
  name: field({ kind: "string" }),
  price: field({ kind: "number", operators: [...numberOperators, ...nullable] }),
  category: field({
    kind: "string",
    allowedValues: ["cheese", "wine", "bread"],
    operators: scalar,
    sortable: false,
  }),
  addedOn: field({ kind: "date" }),
});
```

## Kinds

A field's kind fixes the type of its values on the wire and decides which
operators it may grant.

| Kind      | Value on the wire                                   | TypeScript type |
| --------- | --------------------------------------------------- | --------------- |
| `string`  | A JSON string                                       | `string`        |
| `number`  | A finite JSON number                                | `number`        |
| `boolean` | `true` or `false`                                   | `boolean`       |
| `date`    | A JSON string holding a calendar date, `YYYY-MM-DD` | `string`        |

The exact value rules are in the
[wire format](wire-format.md#values), which is where the `date` format is
fixed: `YYYY-MM-DD`, a calendar date with no time and no time zone.

```ts
/** The TypeScript type of a kind's values. */
type KindValue<Kind extends FieldKind> = {
  string: string;
  number: number;
  boolean: boolean;
  date: string;
}[Kind];
```

See also: the UI libraries use the same string for their date values
(`IsoDate` in the [calendar engine](../core/engines/calendar.md#value-formats)),
so a date control's value can be used as an operand unchanged. That is a
convenience, not a dependency: this package defines the format itself.

## Operators

An operator is a name and a shape. It carries no SQL and no behavior;
converters give it meaning.

The fifteen operators, the shape of each, the kinds that may grant it and
what it means are specified in the
[wire format's operator table](wire-format.md#operators), and their precise
semantics, including how null values compare, under
[Semantics](wire-format.md#semantics). This package exports one constant
per operator:

| Exports                                                                                                                     | Wire name              |
| --------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| `eq`, `ne`, `gt`, `gte`, `lt`, `lte`, `notIn`, `contains`, `startsWith`, `endsWith`, `like`, `ilike`, `isNull`, `isNotNull` | The same as the export |
| `isIn`                                                                                                                      | `in`                   |

### Shapes

The shape says what the operand is. It drives both validation and the
editor a user interface shows. The four shapes and their operands are
defined in the [wire format](wire-format.md#operands). What this package
adds is a field's own `schema`, a check local to this implementation:

| Shape   | The field's `schema` and `allowedValues` apply                  |
| ------- | --------------------------------------------------------------- |
| `value` | To the operand                                                  |
| `list`  | To every entry                                                  |
| `text`  | Not at all: a fragment or a pattern is not a value of the field |
| `flag`  | Not at all                                                      |

### Types

```ts
type FieldKind = "string" | "number" | "boolean" | "date";
type OperatorShape = "value" | "list" | "text" | "flag";
type OperatorName =
  | "eq" | "ne" | "gt" | "gte" | "lt" | "lte" | "in" | "notIn"
  | "contains" | "startsWith" | "endsWith" | "like" | "ilike"
  | "isNull" | "isNotNull";

interface Operator<
  Name extends OperatorName = OperatorName,
  Shape extends OperatorShape = OperatorShape,
  Kind extends FieldKind = FieldKind, // the kinds that may grant it
> {
  readonly name: Name;
  readonly shape: Shape;
}

/** In the order of the wire format's operator table. */
const operatorNames: readonly OperatorName[];

/** The wire-format version this package implements. */
const wireFormatVersion: 1;
```

- At runtime an operator is exactly `{ name, shape }`. The `Kind` parameter
  exists only for the type checker.
- `operatorNames` lets a user interface type a label map that must cover
  every operator (`Record<OperatorName, string>`).
- The export of `in` is `isIn`, because `in` is a reserved word in
  JavaScript. It is the one operator whose export differs from its wire
  name.

## Capability sets

Operators are granted in groups. A set is a read-only array to spread into
a field's `operators`.

| Set          | Operators                            | For                                     |
| ------------ | ------------------------------------ | --------------------------------------- |
| `equality`   | `eq`, `ne`                           | Every kind                              |
| `comparison` | `gt`, `gte`, `lt`, `lte`             | Kinds with an order                     |
| `membership` | `in`, `notIn`                        | Every kind                              |
| `text`       | `contains`, `startsWith`, `endsWith` | Strings                                 |
| `pattern`    | `like`, `ilike`                      | Strings, granted deliberately           |
| `nullable`   | `isNull`, `isNotNull`                | Fields that can be null                 |
| `scalar`     | `equality` and `membership`          | Fields with a closed set of values, ids |

The default set of each kind, used when a field does not list operators:

| Set                | Operators, in order                              |
| ------------------ | ------------------------------------------------ |
| `stringOperators`  | `text`, then `equality`, then `membership`       |
| `numberOperators`  | `equality`, then `comparison`, then `membership` |
| `dateOperators`    | `equality`, then `comparison`                    |
| `booleanOperators` | `equality`                                       |

- **Order is meaningful.** A user interface lists a field's operators in
  the order the field grants them and preselects the first. That is why the
  string default starts with `contains`.
- **No default set includes `pattern` or `nullable`.** With `like` and
  `ilike` the user's text is the pattern, wildcards included, so they are
  granted knowingly. Whether a field can be null is something only the
  definition's author knows.
- The string default leaves out `comparison`. A field that wants "greater
  than" on text adds it.

## Fields

```ts
function field<Kind extends FieldKind, Value extends KindValue<Kind>, Operators, Sortable>(
  options: FieldOptions<Kind, Value, Operators, Sortable>,
): FieldDefinition<Kind, Value, Operators, Sortable>;
```

| Option          | Type                           | Default        | Notes                                                                                                                 |
| --------------- | ------------------------------ | -------------- | --------------------------------------------------------------------------------------------------------------------- |
| `kind`          | `FieldKind`                    | required       |                                                                                                                       |
| `operators`     | `readonly Operator[]`          | the kind's set | The operators this field grants, in display order. Each must be valid for the kind.                                   |
| `allowedValues` | `readonly Value[]`             | —              | A closed set. Operands of `value` and `list` operators must be one of these. A user interface offers them as choices. |
| `schema`        | a valibot schema for one value | —              | A further check on one value: a length, a range, a format. It narrows; it does not convert.                           |
| `sortable`      | `boolean`                      | `true`         | Whether `orderBy` may name this field.                                                                                |

```ts
interface FieldOptions<
  Kind extends FieldKind,
  Value extends KindValue<Kind>,
  Operators,
  Sortable extends boolean,
> {
  kind: Kind;
  operators?: Operators; // a readonly tuple of operators valid for Kind
  allowedValues?: readonly Value[];
  schema?: v.GenericSchema<KindValue<Kind>, Value>;
  sortable?: Sortable;
}

interface FieldDefinition<
  Kind extends FieldKind = FieldKind,
  Value extends KindValue<Kind> = KindValue<Kind>,
  Operators = readonly Operator[],
  Sortable extends boolean = boolean,
> {
  readonly kind: Kind;
  readonly operators: Operators;
  readonly allowedValues: readonly Value[] | undefined;
  readonly schema: v.GenericSchema<KindValue<Kind>, Value> | undefined;
  readonly sortable: Sortable;
}
```

`KindValue<Kind>` is the TypeScript type of the kind, defined under
[Kinds](#kinds).

The result, `FieldDefinition`, has the same five properties as the options,
all read-only and all present (`operators` and `sortable` resolved,
`allowedValues` and `schema` possibly `undefined`).

Rules:

- **The kind decides the type.** `Value` is the kind's type, narrowed by
  `allowedValues` (to a union of its entries) or by the output type of
  `schema`. A `schema` whose input is not the kind's type is a compile
  error.
- **A schema validates and never converts.** A validated query holds the
  operands exactly as they were sent. A schema that transforms its input
  has its output ignored.
- **`allowedValues` and `schema` apply to field values only**: the operands
  of `value` and `list` operators. A `text` operand is any string within
  the length limit.
- **Granting an operator the kind does not support is a compile error**
  (`contains` on a number field), and also an error thrown by `field` for
  code the type checker did not see.
- The same operator listed twice is an error. An empty `operators` list is
  allowed: the field can then only be sorted by.
- `allowedValues` must be non-empty, without duplicates, and every entry
  must be a valid value of the kind and pass `schema`.

## Definitions

```ts
function defineQuery<F extends Fields>(fields: F, limits?: QueryLimits): QueryDefinition<F>;

type Fields = Record<string, FieldDefinition>;

interface QueryDefinition<F extends Fields = Fields> {
  readonly version: 1;
  readonly fields: F;
  readonly limits: Required<QueryLimits>;
  /** Validates untrusted input. A valibot schema, and so a Standard Schema. */
  readonly schema: v.GenericSchema<unknown, ValidatedQuery<F>>;
}
```

- The keys of `fields` are the field names used on the wire.
- A definition is immutable. User interfaces and converters may assume it
  never changes after it is created.
- `version` is the [wire-format version](wire-format.md#versioning) the
  definition speaks.
- `schema` applies the same rules as
  [`validateQuery`](#validating-a-query). It is there for frameworks
  that take a schema, such as a SvelteKit remote function.

### Field names

A field name must be an identifier: an ASCII letter followed by ASCII
letters, digits or underscores, at most 64 characters. `and`, `or` and
`not` are reserved. `defineQuery` throws for anything else.

### Limits

Eight limits: seven caps and one default. Every one has a default value
and can be tightened or loosened per definition. Their exact meaning is in
the [wire format](wire-format.md#limits).

```ts
interface QueryLimits {
  maxDepth?: number;
  maxConditions?: number;
  maxListLength?: number;
  maxStringLength?: number;
  maxLimit?: number;
  defaultLimit?: number;
  maxOffset?: number;
  maxTextLength?: number;
}
```

| Limit             | Default  | Caps                                                                            |
| ----------------- | -------- | ------------------------------------------------------------------------------- |
| `maxDepth`        | `4`      | How deeply `and`, `or` and `not` may nest.                                      |
| `maxConditions`   | `50`     | Operators in the whole filter, counted across all fields and groups.            |
| `maxListLength`   | `100`    | Entries in the operand of a `list` operator.                                    |
| `maxStringLength` | `1000`   | Length of any string operand, in Unicode code points.                           |
| `maxLimit`        | `100`    | The largest `limit` a query may ask for.                                        |
| `defaultLimit`    | `50`     | Not a cap: the page size when a query has no `limit`. At most `maxLimit`.       |
| `maxOffset`       | `100000` | The largest `offset`.                                                           |
| `maxTextLength`   | `8192`   | Length of a [serialized query](ui-integration.md#urls), in Unicode code points. |

A limit that is not a positive integer (zero is allowed for `maxOffset`),
or a `defaultLimit` above `maxLimit`, makes `defineQuery` throw.

### Errors when defining

Mistakes in a definition are programming errors: `field` and `defineQuery`
throw, with a message naming the field. They never surface as validation
issues at runtime.

## Query values

The TypeScript types of a query in the
[wire format](wire-format.md#the-document), typed from a definition.

```ts
type SortDirection = "asc" | "desc";

/** One term of the order. `field` admits only the definition's sortable fields. */
interface OrderTerm<F extends Fields = Fields> {
  field: SortableFieldName<F>;
  direction?: SortDirection;
}

interface QueryInput<F extends Fields = Fields> {
  where?: WhereInput<F>;
  orderBy?: readonly OrderTerm<F>[];
  limit?: number;
  offset?: number;
}

/** One node of the filter: groups, and one condition per field. */
type WhereInput<F extends Fields = Fields> = {
  and?: readonly WhereInput<F>[];
  or?: readonly WhereInput<F>[];
  not?: WhereInput<F>;
} & { [K in keyof F]?: ConditionInput<F[K]> };

/** The operators one field grants, each with the operand its shape calls for. */
type ConditionInput<Field extends FieldDefinition> = {
  [Name in GrantedOperatorName<Field>]?: OperandOf<Field, Name>;
};
```

`SortableFieldName`, `GrantedOperatorName` and `OperandOf` are internal
helper types, named here only to say what the exported ones admit. How
they are expressed is an implementation matter.

- **A query value is typed from its definition.** `QueryInput<F>` admits
  only the definition's fields, only the operators each one grants, and
  operands of each field's `Value` type. Writing `{ price: { contains: "x" } }`
  against the example above is a compile error.
- `typeof productQuery.fields` is the `F` to pass to the generic types.
- Operand types by shape: `value` is `Value`; `list` is `readonly Value[]`;
  `text` is `string`; `flag` is `true`.
- For code that handles any definition, see
  [types for generic consumers](ui-integration.md#types-for-generic-consumers).

## Validating a query

The rules a validator applies, the issue codes and what each means are in
the [wire format](wire-format.md#validation). This is how the package
exposes them.

```ts
function validateQuery<F extends Fields>(
  definition: QueryDefinition<F>,
  input: unknown,
): QueryValidation<F>;
function validateQuery(metadata: QueryMetadata, input: unknown): QueryValidation<Fields>;

type QueryValidation<F extends Fields> =
  | { valid: true; query: ValidatedQuery<F> }
  | { valid: false; issues: readonly QueryIssue[] };

/** A QueryInput<F> that has passed validation against its definition. */
type ValidatedQuery<F extends Fields> = QueryInput<F> & {/* compile-time mark only */};

interface QueryIssue {
  code: QueryIssueCode;
  /** Member names and list indexes from the root of the query to the offending member. */
  path: (string | number)[];
  /** English, for developers. Never contains an operand. */
  message: string;
}

/** The codes of the wire format's issue table. */
type QueryIssueCode =
  | "not-an-object"
  | "not-a-list"
  | "unknown-member"
  | "missing-member"
  | "unknown-field"
  | "operator-not-granted"
  | "invalid-value"
  | "empty"
  | "too-deep"
  | "too-many-conditions"
  | "list-too-long"
  | "string-too-long"
  | "not-sortable"
  | "duplicate-order-field"
  | "invalid-direction"
  | "invalid-limit"
  | "invalid-offset"
  | "text-too-long"
  | "malformed-text";
```

- `validateQuery` never throws, for any input: any JSON value, and
  non-JSON values such as `undefined`, functions and cyclic objects.
- `query` is the input value itself, unchanged.
- **`ValidatedQuery` differs from `QueryInput` only for the type checker.**
  It is what converters accept, so passing a query that was never
  validated to a converter does not compile. At runtime it is an ordinary
  object and proves nothing: plain JavaScript, a cast, or a change made
  after validation gets past it. Converters therefore also defend
  themselves ([converters](converters.md#requirements)), and server code
  validates untrusted input itself before converting.
- `definition.schema` runs the same rules for frameworks that want a
  schema. Its output type is `ValidatedQuery<F>`. Its issues carry `path`
  and `message`; use `validateQuery` when the `code` is needed.
- **Given [metadata](ui-integration.md#metadata) instead of a definition**,
  `validateQuery` applies every rule of the wire format. What it cannot do
  is run a field's own `schema`, since metadata does not carry schemas,
  and the result is typed without field information. The server's
  validation against the full definition is then what catches a value
  that only a schema would reject.

## Decisions

- **The kind fixes the value type; the schema narrows.** In v0 the schema
  _was_ the type and the kind was a separate claim that nothing checked
  against it. A language-neutral format needs the kind to be the truth.
- **`allowedValues` is data on the field.** v0's filter bar detected a
  closed set by inspecting a valibot `picklist` object. Metadata a user
  interface depends on must be stated, not discovered.
- **A fourth shape, `text`.** Fragments and patterns are not field values.
  Treating them as such made fields with a format or a closed set
  unsearchable, and would make a user interface offer a dropdown for
  "contains".
- **One default set per kind, and `operators` optional.** The defaults
  grant nothing that needs thought. Anything that does (`pattern`,
  `nullable`) is still explicit.
- **Operator wire names are unchanged**, short as they are. They are the
  names every query language uses, and stored queries and URLs depend on
  them.
- **`isIn` keeps its name.** The alternative was renaming the wire
  operator to suit one language's reserved words.
- **Two null tests that take `true`**, not one that takes a boolean.
  Each is an operator of its own in a filter editor, with no value control.
- **The operator table and the issue codes live in the wire format, the
  TypeScript API here.** The wire format has to be readable by someone
  writing a validator in another language, so it holds the rules and no
  code. This document holds the exports, types and signatures and links to
  the rules instead of repeating them.
- **`ValidatedQuery` is honest about what it is.** A compile-time mark
  catches the common mistake of converting input that was never checked.
  It is not a runtime guarantee, and the spec says so in both places where
  it matters.
- **Definition mistakes throw; query mistakes return issues.** The first
  is the developer's bug and should stop the program at startup. The
  second is input.
- **Field names are identifiers.** Field names never reach SQL text
  (converters bind them), so this is not an injection defence. It keeps
  names unambiguous for a future compact syntax and in other languages.
- **Whether a field sorts is in its type** (2026-12-08). `field` and
  `FieldDefinition` have a fourth type parameter, `Sortable`, which is
  `true` unless the options say `sortable: false`. Without it nothing in
  the types tells a sortable field from another, and `OrderTerm<F>` could
  not leave one out.
- **`field` infers nothing from where it is written** (2026-12-08). A
  field written inside `defineQuery({…})` is given the type of any field
  as its expected result, and TypeScript infers the type parameters an
  option does not set (the operators, whether it sorts) from that: a
  string field then granted every operator in its type. The result of
  `field` is wrapped in `NoInfer`. The wrapper shows in an editor's hover;
  see [QY17](#open-questions).
- **`field` cannot name the field it is at fault for**, since it is not
  told the name: its message names the kind, the operator or the entry.
  `defineQuery` checks every field again, a hand-made one too, and its
  message has the name.
- **A member whose value is `undefined` is a member that is not there**
  (2026-12-08), everywhere a query is read: in validation, in the
  helpers, in the text form and in the converters. JSON has no
  `undefined`, and a value built in TypeScript has it wherever an
  optional member was set from a variable. `{ where: undefined }` is the
  empty query, and `{ name: { contains: undefined } }` is a condition
  without operators, which is `empty`.
- **`validateQuery` returns the object it was given**, marked by its type
  alone. Nothing is copied, so nothing can be defaulted or converted on
  the way, and a field's `schema` that would convert is run as a check.
- Carried over from v0: operators carry a name and a shape only; kinds gate
  operators in the type system through a type parameter that has no runtime
  presence; `and`, `or` and `not` are reserved.

## Acceptance checklist

- [x] All fifteen operators exist with the name, shape and kinds of the
      [wire format's operator table](wire-format.md#operators);
      `operatorNames` lists them in that order; `wireFormatVersion` is `1`.
- [x] Each capability set and each kind's default set holds exactly the
      listed operators, in the listed order.
- [x] `field` without `operators` grants the kind's default set.
- [x] Granting an operator outside its kinds is a compile error (pinned by
      a type test) and throws at runtime.
- [x] A `schema` of the wrong input type is a compile error.
- [x] `QueryInput<F>` rejects unknown fields, ungranted operators and
      wrongly typed operands at compile time; operand types follow
      `allowedValues` and `schema`.
- [x] A `text` operand is typed `string` on a field with `allowedValues`.
- [x] `defineQuery` throws for reserved names, non-identifier names,
      invalid limits and `defaultLimit` above `maxLimit`.
- [x] `field` throws for duplicate operators and for empty, duplicate or
      invalid `allowedValues`.
- [x] A definition and everything in it is immutable.
- [x] `definition.schema` works with `v.parse` and through the Standard
      Schema interface, and agrees with `validateQuery` on every
      conformance fixture.
- [x] `validateQuery` never throws, for any JSON value and for non-JSON
      values such as `undefined`, functions and cyclic objects.
- [x] `validateQuery` given metadata gives the same outcome as given the
      definition, for every fixture that does not depend on a field's
      `schema`.
- [x] `QueryIssueCode` has exactly the codes of the wire format's issue
      table (pinned by a test that reads the fixtures).
- [x] Every type the [catalogue](README.md#catalogue) lists is exported
      and has the shape given in these documents.

## Open questions

| #    | Question                                                                                                                                    | Leaning                                                                                                                                                                                                                                                                                                                     |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| QY4  | More kinds: a date-time, a time?                                                                                                            | Not in 1.0. A timestamp column filtered by day is a `date` field granted `comparison` only. Add `dateTime` as a wire-format minor version when a screen needs time-of-day filtering; the value would be an ISO date-time string without a zone (`YYYY-MM-DDTHH:mm`), the form the UI libraries' date-time controls produce. |
| QY5  | A `between` operator?                                                                                                                       | No. `{ "gte": a, "lte": b }` in one condition already says it; a user interface can present that pair as a range.                                                                                                                                                                                                           |
| QY6  | Case-insensitive variants of `eq` and the `text` operators on the wire?                                                                     | No. Whether text is compared with or without case is decided where the field is bound ([converters](converters.md#text-matching)).                                                                                                                                                                                          |
| QY17 | Should `field` take its options as one type parameter, so that its result needs no `NoInfer` and an editor shows a plain `FieldDefinition`? | Later, in the engine's own project. `field<const Options>` with the kind as the discriminant of a union does it, at the price of a type that is harder to read in the declaration. The result is the same type either way.                                                                                                  |
