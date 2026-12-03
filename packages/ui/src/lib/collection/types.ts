import type { IconSource } from "../types.js";

// The option contract: how every component that offers a list of choices takes them.

export type OptionValue = string | number;

export interface OptionItem<V extends OptionValue = string> {
  /** What is bound and submitted. Unique within the list. */
  value: V;
  /** Visible text; also used for typeahead and search. */
  label: string;
  description?: string;
  icon?: IconSource;
  disabled?: boolean;
  /** Extra words that search should match. */
  keywords?: readonly string[];
}

export interface OptionGroup<O> {
  label: string;
  options: readonly O[];
}

/** Anything that can stand in a list of options. */
export type OptionEntry =
  | OptionValue
  | OptionItem<OptionValue>
  | OptionGroup<OptionValue | OptionItem<OptionValue>>;

/**
 * A list of options, for a variable that holds one: options, groups of them, and bare values
 * as shorthand for `{ value, label: String(value) }`. An option may carry fields of its own;
 * an `option` snippet gets it back as it was given.
 */
export type Options<
  V extends OptionValue = string,
  O extends OptionItem<V> = OptionItem<V>,
> = readonly (V | O | OptionGroup<V | O>)[];

// A component that takes options is generic over one type, `E`: the type of an entry of its
// `options`. What its value is and what an option is follow from `E` with the two types below.
// They are written so that only `options` decides `E`: a `value` or a callback written beside
// it is checked against the options, and never the other way around. `E` itself has no
// constraint, because one that names `string` would keep the literal type of an option
// written in the markup, and `options={["a", "b"]}` could then not be bound to a `string`.
// A list that is declared `as const`, or typed, still gives its own union.

type Ungrouped<E> = E extends { readonly value: OptionValue }
  ? E
  : E extends { readonly options: readonly (infer Inner)[] }
    ? Inner
    : E;
type ValueIn<E> = E extends OptionValue
  ? E
  : E extends { readonly value: infer V extends OptionValue }
    ? V
    : never;
type ItemIn<E> = E extends OptionValue
  ? OptionItem<E>
  : E extends OptionItem<OptionValue>
    ? E
    : never;

/** The type of a value, for options whose entries are of type `E`. */
export type OptionValueOf<E> = NoInfer<ValueIn<Ungrouped<E>>>;

/** The type of an option, for options whose entries are of type `E`; a bare value as an option. */
export type OptionOf<E> = NoInfer<ItemIn<Ungrouped<E>>>;
