# Wire format, version 1

Status: Built (2026-12-08): the TypeScript validator and the fixtures · Tier 1.0 · v0: described in the README; now a
specification of its own

A query as JSON: what to keep, in what order, and which page. This document
is the contract between whatever builds a query (a filter bar in Svelte) and
whatever validates and runs it (a server in any language). It is written to
be implemented from this text alone: nothing it requires depends on a
programming language, a library or a database. How the TypeScript package
exposes it (types, function signatures) is in
[definitions](definition.md) and
[user-interface integration](ui-integration.md), which this document does
not rely on.

"Must" and "must not" mark requirements on an implementation. A _validator_
checks a document against a definition. A _converter_ executes a validated
document ([converters](converters.md)).

## Contents

- [The definition a query is checked against](#the-definition-a-query-is-checked-against)
- [Operators](#operators)
- [The document](#the-document)
- [Values](#values)
- [Limits](#limits)
- [Semantics](#semantics)
- [Validation](#validation)
- [Text form](#text-form)
- [Examples](#examples)
- [Conformance fixtures](#conformance-fixtures)
- [Versioning](#versioning)

## The definition a query is checked against

A query means nothing by itself. It is always read against a _definition_,
which in language-neutral terms is this data:

```jsonc
{
  "version": 1,
  "fields": {
    "name": {
      "kind": "string",
      "operators": [
        { "name": "contains", "shape": "text" },
        { "name": "eq", "shape": "value" },
      ],
      "sortable": true,
    },
    "price": {
      "kind": "number",
      "operators": [
        { "name": "gte", "shape": "value" },
        { "name": "lte", "shape": "value" },
        { "name": "isNull", "shape": "flag" },
      ],
      "sortable": true,
    },
    "category": {
      "kind": "string",
      "operators": [{ "name": "in", "shape": "list" }],
      "sortable": false,
      "allowedValues": ["cheese", "wine", "bread"],
    },
  },
  "limits": {
    "maxDepth": 4,
    "maxConditions": 50,
    "maxListLength": 100,
    "maxStringLength": 1000,
    "maxLimit": 100,
    "defaultLimit": 50,
    "maxOffset": 100000,
    "maxTextLength": 8192,
  },
}
```

- **Field names** are identifiers: an ASCII letter, then ASCII letters,
  digits or underscores, at most 64 characters. `and`, `or` and `not` are
  not field names.
- **Kinds** are the four under [Values](#values). **Operators** and their
  **shapes** are the fifteen under [Operators](#operators). A field grants
  only operators that are valid for its kind, each with the shape the
  table gives it.
- **`allowedValues`**, when present, is a non-empty list of values of the
  field's kind.
- **Limits** are the eight above, seven caps and one default; their
  meaning is under [Limits](#limits). `defaultLimit` is at most `maxLimit`.
- An implementation may attach further checks to a field's values (a
  range, a format). They are local to that implementation, are not part of
  this data, and a value failing one is reported as `invalid-value`.

See also: [definitions](definition.md) for how the TypeScript package
writes a definition, and
[`describeQuery`](ui-integration.md#metadata), which returns exactly this
data.

## Operators

An operator is a wire name and a shape. The shape says what its operand is
([Operands](#operands)). These fifteen are all there are in version 1.

| Wire name    | Shape   | Kinds that may grant it    | True when the field's value…           |
| ------------ | ------- | -------------------------- | -------------------------------------- |
| `eq`         | `value` | all                        | equals the operand                     |
| `ne`         | `value` | all                        | does not equal the operand             |
| `gt`         | `value` | `string`, `number`, `date` | is greater than the operand            |
| `gte`        | `value` | `string`, `number`, `date` | is greater than or equal to it         |
| `lt`         | `value` | `string`, `number`, `date` | is less than it                        |
| `lte`        | `value` | `string`, `number`, `date` | is less than or equal to it            |
| `in`         | `list`  | all                        | equals one of the operands             |
| `notIn`      | `list`  | all                        | equals none of the operands            |
| `contains`   | `text`  | `string`                   | contains the operand                   |
| `startsWith` | `text`  | `string`                   | starts with the operand                |
| `endsWith`   | `text`  | `string`                   | ends with the operand                  |
| `like`       | `text`  | `string`                   | matches the operand as a pattern       |
| `ilike`      | `text`  | `string`                   | matches it as a pattern, ignoring case |
| `isNull`     | `flag`  | all                        | is null                                |
| `isNotNull`  | `flag`  | all                        | is not null                            |

- A definition that grants an operator to a field of a kind outside the
  third column, or with another shape, is not a valid definition.
- The exact meaning of each, including what happens when the field's value
  is null, is under [Semantics](#semantics).

## The document

A query is one JSON object.

```
Query     = { "where"?: Node, "orderBy"?: [OrderTerm, …], "limit"?: integer, "offset"?: integer }

Node      = { "and"?: [Node, …], "or"?: [Node, …], "not"?: Node, <field>?: Condition, … }

Condition = { <operator>: Operand, … }

OrderTerm = { "field": <field>, "direction"?: "asc" | "desc" }
```

| Element     | Rules                                                                                                                                                    |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Query`     | All four members are optional. `{}` is a valid query. No other member is allowed.                                                                        |
| `Node`      | At least one member. A member is `and`, `or`, `not`, or the name of a field of the definition. Group members and field members may be mixed in one node. |
| `and`, `or` | A list of one or more nodes.                                                                                                                             |
| `not`       | One node.                                                                                                                                                |
| `Condition` | At least one member. Each member's name is the wire name of an operator the field grants; its value is that operator's operand.                          |
| `orderBy`   | A list of one or more terms. No field appears twice.                                                                                                     |
| `OrderTerm` | `field` is required and names a sortable field. `direction` is optional. No other member is allowed.                                                     |
| `limit`     | An integer from 1 to the definition's `maxLimit`.                                                                                                        |
| `offset`    | An integer from 0 to the definition's `maxOffset`.                                                                                                       |

General rules:

- A member is either present with a valid value or absent. JSON `null` is
  never a valid value anywhere in a query.
- Names are matched exactly, including case.
- A writer must not repeat a member name within one object. A reader sees
  whatever its JSON parser makes of such a text (usually the last
  occurrence) and validates that.
- An integer is a JSON number whose value is a whole number. `50`, `50.0`
  and `5e1` are the same integer.

### Operands

| Shape   | Operand                                                                                                                                                            |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `value` | One [value](#values) of the field's kind. If the field has `allowedValues`, one of them.                                                                           |
| `list`  | A list of one to `maxListLength` such values. Duplicates are allowed and have no effect.                                                                           |
| `text`  | A JSON string of at most `maxStringLength` code points. For `like` and `ilike` it must also be a well-formed [pattern](#patterns). `allowedValues` does not apply. |
| `flag`  | The literal `true`.                                                                                                                                                |

## Values

| Kind      | A valid value                                                                                                              |
| --------- | -------------------------------------------------------------------------------------------------------------------------- |
| `string`  | A JSON string of at most `maxStringLength` Unicode code points. The empty string is valid.                                 |
| `number`  | A JSON number that is finite as an IEEE 754 double. Whether it must be whole is a matter for the field's own checks.       |
| `boolean` | `true` or `false`.                                                                                                         |
| `date`    | A JSON string of the form `YYYY-MM-DD` naming a date that exists in the Gregorian calendar, with a year from 0100 to 9999. |

- Dates carry no time and no time zone. Their string order is their
  calendar order.
- There is no value of any kind for "nothing". Null is tested with
  `isNull` and `isNotNull`, never passed as an operand.
- No value is specific to one programming language or runtime: no date
  object, no "undefined", no not-a-number, no infinity.

## Limits

A definition carries eight limits: seven caps and one default. A validator
must enforce every cap. The default is applied by converters.

| Limit             | Applies to                                                                                                                            |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `maxDepth`        | The depth of any node. The node in `where` has depth 0; a node inside `and`, `or` or `not` is one deeper than the node that holds it. |
| `maxConditions`   | The number of operator members in the whole of `where`, summed over every condition in every node.                                    |
| `maxListLength`   | The number of entries in a `list` operand.                                                                                            |
| `maxStringLength` | The length, in Unicode code points, of every string value and every `text` operand.                                                   |
| `maxLimit`        | `limit`.                                                                                                                              |
| `defaultLimit`    | Not a cap: the page size of a query without `limit`.                                                                                  |
| `maxOffset`       | `offset`.                                                                                                                             |
| `maxTextLength`   | The length, in Unicode code points, of a query in its [text form](#text-form), checked before it is parsed.                           |

`orderBy` needs no limit of its own: it cannot have more terms than the
definition has sortable fields.

## Semantics

What a valid query means. A converter must produce these results, with the
exceptions listed under [Left to the engine](#left-to-the-engine).

### Matching

Each row has, for each field, either a value of the field's kind or null.

Evaluating a node against a row gives one of three results: _true_,
_false_ or _unknown_. A row is in the result when `where` is absent or
evaluates to _true_.

**An operator**, for a field whose value in the row is null:

| Operator    | Result  |
| ----------- | ------- |
| `isNull`    | true    |
| `isNotNull` | false   |
| every other | unknown |

For a field with a value:

| Operator                  | True when the value…                                      |
| ------------------------- | --------------------------------------------------------- |
| `eq` / `ne`               | equals / does not equal the operand                       |
| `gt`, `gte`, `lt`, `lte`  | is greater than, at least, less than, at most the operand |
| `in` / `notIn`            | equals at least one / none of the operands                |
| `contains`                | has the operand as a contiguous part                      |
| `startsWith` / `endsWith` | begins / ends with the operand                            |
| `like` / `ilike`          | matches the operand as a [pattern](#patterns), in full    |
| `isNull` / `isNotNull`    | never / always                                            |

Otherwise false.

- Numbers compare numerically, dates chronologically, booleans by
  identity.
- In `contains`, `startsWith` and `endsWith` every character of the
  operand stands for itself. There are no wildcards. An empty operand
  matches every non-null value.

**A condition** is the conjunction of its operators.

**A node** is the conjunction of all its members: each condition, the
conjunction of the nodes in `and`, the disjunction of the nodes in `or`,
and the negation of the node in `not`.

Conjunction, disjunction and negation are three-valued:

| `a`     | `b`     | `a` and `b` | `a` or `b` | not `a` |
| ------- | ------- | ----------- | ---------- | ------- |
| true    | true    | true        | true       | false   |
| true    | false   | false       | true       | false   |
| true    | unknown | unknown     | true       | false   |
| false   | false   | false       | false      | true    |
| false   | unknown | false       | unknown    | true    |
| unknown | unknown | unknown     | unknown    | unknown |

The practical consequence: a row whose `price` is null matches neither
`{ "price": { "eq": 5 } }` nor `{ "not": { "price": { "eq": 5 } } }`. To
include it, ask for it: `{ "or": [ … , { "price": { "isNull": true } } ] }`.

### Patterns

The operand of `like` and `ilike` is a pattern over the whole value:

| In the pattern      | Matches                               |
| ------------------- | ------------------------------------- |
| `%`                 | Any run of characters, including none |
| `_`                 | Exactly one character                 |
| `\` and a character | That character, literally             |
| any other character | Itself                                |

A pattern that ends in an unescaped `\` is not well formed and is rejected
by validation. `ilike` ignores case as the engine defines case. Whether
`like` distinguishes case is [left to the engine](#left-to-the-engine).

### Order

The matching rows are sorted by the terms of `orderBy` in sequence: the
first term decides, a later term decides only between rows the earlier
ones consider equal. `direction` defaults to `asc`.

Without `orderBy`, or between rows that every term considers equal, this
format does not say which row comes first. Converters are required to make
it deterministic ([converters](converters.md#requirements)).

### Paging

From the ordered rows, skip `offset` of them (0 when absent) and return at
most `limit` (the definition's `defaultLimit` when absent). A query never
returns more than `maxLimit` rows.

### Left to the engine

These depend on the data store and are deliberately not fixed here. An
implementation documents its behavior.

- **Text comparison.** Whether `eq`, `ne`, `in`, `notIn`, the comparison
  operators and the three fragment operators distinguish case and accents
  on strings, and the order strings sort in, follow the collation of the
  thing the field is bound to.
- **Case in `like`.** Whether `like` distinguishes case follows the engine
  and the collation of the thing the field is bound to, like every other
  text comparison. It is not "the case-sensitive one".
- **Case in `ilike`.** Case-insensitive as the engine understands it.
  `ilike` is the operator to grant when a case-insensitive pattern match
  is wanted, on engines that have one.
- **Where nulls sort.** First or last, per engine.

## Validation

Validation takes any JSON value and a definition and answers: valid, or
not valid with at least one issue.

A validator must:

1. Accept exactly the documents that satisfy [The document](#the-document),
   [Values](#values) and [Limits](#limits) for the given definition, plus
   any local value checks of that definition.
2. Reject everything else. In particular: unknown members, unknown fields,
   operators a field does not grant, and values of the wrong type are
   errors, never ignored.
3. Leave the document unchanged. A valid query is the input, not a
   cleaned-up copy: no member is added, removed, defaulted or converted.
4. Look up field and operator names only among the definition's own
   entries. Names such as `constructor` or `__proto__` are unknown fields
   like any other.
5. Stay within its limits while validating: work proportional to the size
   of the input, and no deeper recursion than `maxDepth` allows.

### Issues

An issue has three parts:

| Part      | Holds                                                                                        |
| --------- | -------------------------------------------------------------------------------------------- |
| `code`    | One of the codes below.                                                                      |
| `path`    | A list of member names and list indexes, from the root of the query to the offending member. |
| `message` | English text for developers.                                                                 |

| Code                    | Raised when                                                                                                                                                                                        |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `not-an-object`         | The query, a node, a condition or an order term is not a JSON object.                                                                                                                              |
| `not-a-list`            | `and`, `or`, `orderBy` or a `list` operand is not a JSON list.                                                                                                                                     |
| `unknown-member`        | The query or an order term has a member this format does not define.                                                                                                                               |
| `missing-member`        | A required member is absent. In version 1 the only one is an order term's `field`.                                                                                                                 |
| `unknown-field`         | A node member, or an order term's `field`, is not a field of the definition.                                                                                                                       |
| `operator-not-granted`  | A condition names something the field does not grant, whether another operator or not an operator at all.                                                                                          |
| `invalid-value`         | An operand is not a valid value for the field and shape: wrong type, not in `allowedValues`, not a real date, not finite, a flag other than `true`, a malformed pattern, or failing a local check. |
| `empty`                 | A node or condition without members, or an empty `and`, `or`, `orderBy` or list operand.                                                                                                           |
| `too-deep`              | A node is deeper than `maxDepth`.                                                                                                                                                                  |
| `too-many-conditions`   | `where` holds more operators than `maxConditions`.                                                                                                                                                 |
| `list-too-long`         | A list operand has more entries than `maxListLength`.                                                                                                                                              |
| `string-too-long`       | A string value or text operand is longer than `maxStringLength`.                                                                                                                                   |
| `not-sortable`          | An order term names a field that is not sortable.                                                                                                                                                  |
| `duplicate-order-field` | A field appears in `orderBy` more than once.                                                                                                                                                       |
| `invalid-direction`     | `direction` is not `"asc"` or `"desc"`.                                                                                                                                                            |
| `invalid-limit`         | `limit` is not an integer from 1 to `maxLimit`.                                                                                                                                                    |
| `invalid-offset`        | `offset` is not an integer from 0 to `maxOffset`.                                                                                                                                                  |
| `text-too-long`         | A query in text form is longer than `maxTextLength`.                                                                                                                                               |
| `malformed-text`        | A query in text form is not JSON.                                                                                                                                                                  |

- A validator never fails in any other way: for every input, including
  input that is not JSON data at all, the answer is valid or a list of
  issues.
- A validator may stop at the first issue or report several. The order of
  several is not defined.
- `path` points at the offending member: `["where", "or", 1, "price", "contains"]`.
- **A message never contains an operand.** Operands are user data; they do
  not belong in logs or error responses.
- Codes are stable. Messages are not and must not be parsed.

## Text form

A query as a string, for a URL parameter, a cache key or storage.

- The text form is the query as JSON in **canonical form**, as defined by
  the JSON Canonicalization Scheme (RFC 8785): no whitespace, the members
  of every object sorted by name, lists in their given order, numbers in
  their shortest form, strings with minimal escaping.
- Two queries with the same members and values have the same text,
  whatever order their members were written in. Lists are ordered data:
  `and: [a, b]` and `and: [b, a]` are different texts.
- The empty query's text may be given as the empty string; an empty or
  absent text is the empty query.
- **Text is untrusted input.** Reading a query from text means: check the
  length against `maxTextLength`, parse it as JSON, then validate the
  result like any other query. A reader accepts any JSON text, canonical
  or not.
- In a URL the text is percent-encoded like any parameter value. The
  parameter's name is the application's choice.

See also: the TypeScript package's functions for this, in
[user-interface integration](ui-integration.md#urls).

## Examples

Checked against the
[definition at the top of this document](#the-definition-a-query-is-checked-against):
a string field `name` (granting `contains` and `eq`), a number field
`price` (granting `gte`, `lte`, `isNull`), and a string field `category`
(granting `in`, not sortable, allowed values `cheese`, `wine`, `bread`).

Valid:

```json
{
  "where": {
    "category": { "in": ["cheese", "wine"] },
    "or": [
      { "name": { "contains": "comté" } },
      {
        "and": [{ "price": { "gte": 50, "lte": 100 } }, { "not": { "price": { "isNull": true } } }]
      }
    ]
  },
  "orderBy": [{ "field": "price", "direction": "desc" }, { "field": "name" }],
  "limit": 50,
  "offset": 100
}
```

Not valid:

| Query                                                                            | Code                    |
| -------------------------------------------------------------------------------- | ----------------------- |
| `{ "where": { "stock": { "eq": 1 } } }`                                          | `unknown-field`         |
| `{ "where": { "price": { "contains": "5" } } }`                                  | `operator-not-granted`  |
| `{ "where": { "price": { "gte": "10" } } }`                                      | `invalid-value`         |
| `{ "where": { "category": { "in": ["meat"] } } }`                                | `invalid-value`         |
| `{ "where": { "price": { "isNull": false } } }`                                  | `invalid-value`         |
| `{ "where": {} }`                                                                | `empty`                 |
| `{ "where": { "and": [] } }`                                                     | `empty`                 |
| `{ "where": { "name": null } }`                                                  | `not-an-object`         |
| `{ "orderBy": [{ "field": "category" }] }`                                       | `not-sortable`          |
| `{ "orderBy": [{ "field": "name" }, { "field": "name", "direction": "desc" }] }` | `duplicate-order-field` |
| `{ "orderBy": [{ "field": "name", "dir": "desc" }] }`                            | `unknown-member`        |
| `{ "orderBy": [{ "direction": "desc" }] }`                                       | `missing-member`        |
| `{ "limit": 0 }`                                                                 | `invalid-limit`         |
| `{ "page": 2 }`                                                                  | `unknown-member`        |

## Conformance fixtures

The package publishes its test cases as JSON, so an implementation in any
language can run the same ones.

- **Validation fixtures**: a definition (the data at the top of this
  document) and a list of cases, each a query with the expected outcome:
  valid, or not valid with one code and its path. Every invalid case has
  exactly one defect, so implementations that stop at the first issue and
  those that collect all agree.
- **Semantics fixtures**: a definition, a small table of rows, and cases
  giving a query and the identifiers of the rows it must return, in order.
  They avoid everything listed under
  [Left to the engine](#left-to-the-engine).
- Every row of the tables in this document has at least one fixture.
- The reference implementation is tested from these files: the TypeScript
  package's validator and both of its converters.

## Versioning

- This is version **1**. Every definition carries it as `version`.
- A query does not state its version. The top-level member name `version`
  is reserved, and a version 1 validator rejects it like any unknown
  member.
- **Additions** (a new operator, a new kind, a new optional member, a new
  issue code) make a new minor revision of version 1. Because validation
  is strict and operators must be granted, a validator that predates an
  addition rejects queries that use it; nothing is silently
  misunderstood.
- **Anything else** (renaming, removing, or changing the meaning of
  something valid) is version 2.
- An application that stores queries stores the version next to them.

## Decisions

- **Plain JSON, map style.** Carried over from v0. Sibling members of a
  node are an implicit "and", which keeps the common query short, and
  `and`, `or` and `not` give the full algebra when it is needed.
- **Strict everywhere.** An ignored unknown member is how a typo becomes a
  query that silently filters nothing.
- **This document stands alone.** The operator table, the value rules and
  the issue codes are all here, and nothing in it is written in a
  programming language, so a validator can be built from it without
  reading the TypeScript package's documents.
- **`like` does not promise case sensitivity.** A plain pattern match
  follows the column's collation on the engines people use, and on several
  of them that is case-insensitive by default. A rule the converters could
  not keep would make the fixtures fail.
- **Validation does not change the query.** What the server validated is
  byte for byte what the client sent, and a second validator in another
  language cannot disagree about defaults. Defaults (`direction`, `offset`,
  `limit`) are semantics, applied by converters.
- **Three-valued logic is specified.** It is what SQL does, so SQL
  converters need no extra work, and writing it down is what makes an
  in-memory converter return the same rows.
- **Collation is left to the engine, and said to be.** Pretending the
  format could fix how a database compares text would be a promise no
  converter can keep.
- **Width is capped, not only depth.** v0 unrolled its schema to a fixed
  depth so deep nesting was simply not expressible, but a single group
  could still hold any number of conditions.
- **Error codes are part of the format.** A front end can explain a
  rejected query the same way whatever the back end is written in.
- **Canonical JSON for the text form, not a compact custom syntax.**
  Every language can read and write JSON; a second grammar would be a
  second thing to specify, implement and secure.
- **No version member in the query.** It would ride along in every URL to
  say "1". The envelope that carries a query knows which version it
  speaks.
- **`direction`, not `dir`.** The only wire name that changes from v0.

## Acceptance checklist

- [x] The validator accepts every valid fixture and rejects every invalid
      one with the expected code and path.
- [x] Unknown members, unknown fields and ungranted operators are rejected
      at every level, including names inherited by objects in the host
      language (`constructor`, `toString`, `__proto__`).
- [x] Every cap is enforced at its boundary: the value at the limit
      passes and the next one fails, for all seven caps. `defaultLimit` is
      not a cap and is never a reason to reject a query.
- [x] `maxDepth` is enforced without unbounded recursion: a document nested
      ten thousand levels deep is rejected without exhausting the stack.
- [x] String length and text length are counted in code points (a string
      of astral characters at the limit passes).
- [x] An order term without `field` gives `missing-member`.
- [x] A valid query comes back unchanged; nothing is defaulted or
      converted.
- [x] The validator answers "valid" or a list of issues for every input,
      including input that is not JSON data; it never fails otherwise.
- [x] No issue message contains an operand.
- [x] Dates: `2026-02-30`, `2026-13-01`, `26-03-07` and `2026-3-7` are
      rejected; `2026-03-07` is accepted.
- [x] Numbers: non-finite values are rejected; `50.0` is accepted as an
      integer `limit`.
- [x] A pattern ending in an unescaped backslash is rejected.
- [x] The text form is canonical: members sorted, no whitespace, equal
      queries give equal text.
- [x] Reading text checks the length first, then parses, then validates.
- [x] Every row of the operator table is covered: each operator is
      accepted for each kind in its third column and rejected for every
      other kind, at definition time.
- [ ] The document can be followed without the TypeScript documents: a
      reviewer who reads only this file can say, for every fixture, why it
      is valid or which code it gives. _A review, not a test: it is done
      by whoever writes the second implementation._

## Open questions

| #   | Question                                                                                                     | Leaning                                                                                                 |
| --- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| QY7 | Should string length be counted in code points, or in something cheaper for some languages (bytes of UTF-8)? | Code points. It is what a user would call the length, and it is exact in every language at these sizes. |
| QY8 | Should a compact, human-readable URL syntax exist next to canonical JSON (`price.gte=50`)?                   | No. It cannot express groups without becoming a language, and it would need its own escaping rules.     |
| QY9 | Should the format fix where nulls sort?                                                                      | No. MySQL and SQLite cannot be told cheaply. The array converter documents its choice.                  |
