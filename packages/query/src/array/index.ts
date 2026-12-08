import type { QueryDefinition } from "../definition.js";
import type { QueryMetadata } from "../metadata.js";
import type { AnyQueryInput, AnyValidatedQuery, Fields, ValidatedQuery } from "../query.js";
import { nullTests, tests } from "./operators.js";
import { type Held, order, readerOf } from "./read.js";
import { type Bound, type BoundField, nodeRule } from "./where.js";

/** How to read a field from a row. A field without one is read as `row[fieldName]`. */
export type ArrayAccessors<F extends Fields, Row> = {
  [Name in keyof F]?: (row: Row) => unknown;
};

export interface ArrayQueryOptions<F extends Fields = Fields> {
  /** String fields whose `contains`, `startsWith` and `endsWith` ignore case. `true`: all. */
  caseInsensitive?: boolean | readonly (keyof F)[];
  /** Sort strings by this locale's collation instead of by code unit. */
  locale?: string;
}

interface Converter<Query, Row> {
  /** A predicate for the query's filter. A row is kept only where the filter is true. */
  matches: (query: Query) => (row: Row) => boolean;
  /** A comparator for the query's order. Null is after every value, and first descending. */
  compare: (query: Query) => (first: Row, second: Row) => number;
  /** Filters, sorts and pages into a new array. `total` counts the matches before paging. */
  apply: <Given extends Row>(
    rows: readonly Given[],
    query: Query,
  ) => { rows: Given[]; total: number };
}

export type ArrayQuery<F extends Fields, Row = unknown> = Converter<ValidatedQuery<F>, Row>;

/**
 * The converter of any definition, which is what one made from metadata is: it takes a query
 * that was validated with the metadata, or with the definition the metadata describes.
 */
export type AnyArrayQuery<Row = unknown> = Converter<AnyValidatedQuery, Row>;

type Accessors<Row> = Readonly<Record<string, ((row: Row) => unknown) | undefined>>;

function bind<Row>(
  source: QueryMetadata,
  accessors: Accessors<Row>,
  options: ArrayQueryOptions,
): Bound<Row> {
  const insensitive = options.caseInsensitive ?? false;
  const named = new Set<PropertyKey>(Array.isArray(insensitive) ? insensitive : []);
  const fields = new Map<string, BoundField<Row>>();
  for (const [name, field] of Object.entries(source.fields)) {
    for (const granted of field.operators) {
      if (!tests.has(granted.name) && !nullTests.has(granted.name)) {
        throw new Error(`arrayQuery: "${name}" grants "${granted.name}", which is no operator.`);
      }
    }
    const accessor = Object.hasOwn(accessors, name) ? accessors[name] : undefined;
    fields.set(name, {
      read: readerOf(name, field.kind, accessor),
      insensitive: field.kind === "string" && (insensitive === true || named.has(name)),
    });
  }
  for (const name of Object.keys(accessors)) {
    if (!fields.has(name)) throw new Error(`arrayQuery: an accessor names no field: "${name}".`);
  }
  return { fields, maxDepth: source.limits.maxDepth };
}

function comparator<Row>(bound: Bound<Row>, query: AnyQueryInput, locale: string | undefined) {
  const collator = locale === undefined ? undefined : new Intl.Collator(locale);
  const compareHeld = (first: Held, second: Held): number => {
    if (first === null || second === null) return Number(first === null) - Number(second === null);
    if (collator !== undefined && typeof first === "string" && typeof second === "string") {
      return collator.compare(first, second);
    }
    return order(first, second);
  };
  const terms = (query.orderBy ?? []).map((term) => {
    const field = bound.fields.get(term.field);
    if (field === undefined) {
      throw new Error(`arrayQuery: no field "${term.field}" is bound.`);
    }
    return { read: field.read, sign: term.direction === "desc" ? -1 : 1 };
  });
  return (first: Row, second: Row): number => {
    for (const { read, sign } of terms) {
      const result = compareHeld(read(first), read(second));
      if (result !== 0) return sign * result;
    }
    return 0;
  };
}

/**
 * Filters, sorts and pages rows that are already in memory, by the wire format's semantics:
 * over rows a browser holds, in tests without a database, and as the reference the fixtures
 * are checked against. Made once, from a definition or from metadata, and used for every query.
 */
export function arrayQuery<F extends Fields, Row = unknown>(
  definition: QueryDefinition<F>,
  accessors?: ArrayAccessors<F, Row>,
  options?: ArrayQueryOptions<F>,
): ArrayQuery<F, Row>;
export function arrayQuery<Row = unknown>(
  metadata: QueryMetadata,
  accessors?: ArrayAccessors<Fields, Row>,
  options?: ArrayQueryOptions,
): AnyArrayQuery<Row>;
export function arrayQuery<Row>(
  source: QueryMetadata,
  accessors: Accessors<Row> = {},
  options: ArrayQueryOptions = {},
): AnyArrayQuery<Row> {
  const bound = bind(source, accessors, options);
  const matches = (query: AnyQueryInput): ((row: Row) => boolean) => {
    if (query.where === undefined) return () => true;
    const rule = nodeRule(bound, query.where);
    return (row) => rule(row) === true;
  };
  const compare = (query: AnyQueryInput): ((first: Row, second: Row) => number) =>
    comparator(bound, query, options.locale);
  return {
    matches,
    compare,
    apply: (rows, query) => {
      const kept = rows.filter(matches(query));
      const offset = query.offset ?? 0;
      const limit = query.limit ?? source.limits.defaultLimit;
      return {
        rows: kept.toSorted(compare(query)).slice(offset, offset + limit),
        total: kept.length,
      };
    },
  };
}
