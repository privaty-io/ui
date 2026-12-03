import { DEV } from "esm-env";
import type { IconSource } from "../types.js";
import type {
  OptionEntry,
  OptionGroup,
  OptionItem,
  OptionOf,
  OptionValue,
  OptionValueOf,
} from "./types.js";

type ValueKeys<T> = { [K in keyof T]-?: T[K] extends OptionValue ? K : never }[keyof T];
type ValueSource<T> = ValueKeys<T> | ((item: T) => OptionValue);
type ValueOf<T, Source> = Source extends (item: T) => infer V
  ? V
  : Source extends keyof T
    ? T[Source]
    : never;

/** How `toOptions` reads a record: each field is a property name or a function. */
export interface OptionMap<T, Source extends ValueSource<T> = ValueSource<T>> {
  value: Source;
  label: keyof T | ((item: T) => string);
  description?: keyof T | ((item: T) => string | undefined);
  icon?: (item: T) => IconSource | undefined;
  disabled?: keyof T | ((item: T) => boolean);
  keywords?: (item: T) => readonly string[];
}

/** An option made by `toOptions`: it keeps the record it was made from as `item`. */
export type RecordOption<T, V extends OptionValue> = OptionItem<V> & { item: T };

type Made<T, Source> = RecordOption<T, ValueOf<T, Source> & OptionValue>;

function read<T>(item: T, source: keyof T | ((item: T) => unknown) | undefined): unknown {
  if (source === undefined) return undefined;
  return typeof source === "function" ? source(item) : item[source];
}

// A number or a flag is written as it reads. Anything that is not text has none of its own.
function text(value: unknown): string | undefined {
  if (typeof value === "string") return value;
  return typeof value === "number" || typeof value === "bigint" || typeof value === "boolean"
    ? String(value)
    : undefined;
}

/**
 * Builds the `options` of a chooser from any list of records. A list that has not loaded yet
 * (`null`, `undefined`) gives no options.
 *
 * With `group`, records that name the same group are gathered under it, groups in the order
 * they first appear. A record that names none stays an option of its own, where it stood.
 */
export function toOptions<T, const Source extends ValueSource<T>>(
  items: readonly T[] | null | undefined,
  map: OptionMap<T, Source> & { group?: undefined },
): Made<T, Source>[];
export function toOptions<T, const Source extends ValueSource<T>>(
  items: readonly T[] | null | undefined,
  map: OptionMap<T, Source> & { group: keyof T | ((item: T) => string | undefined) },
): (Made<T, Source> | OptionGroup<Made<T, Source>>)[];
export function toOptions<T, const Source extends ValueSource<T>>(
  items: readonly T[] | null | undefined,
  map: OptionMap<T, Source> & { group?: keyof T | ((item: T) => string | undefined) },
): (Made<T, Source> | OptionGroup<Made<T, Source>>)[] {
  const result: (Made<T, Source> | OptionGroup<Made<T, Source>>)[] = [];
  const groups = new Map<string, Made<T, Source>[]>();
  for (const item of items ?? []) {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the map's own types say what each field reads
    const option = {
      value: read(item, map.value),
      label: text(read(item, map.label)) ?? "",
      description: text(read(item, map.description)),
      icon: map.icon?.(item),
      disabled: read(item, map.disabled) === true ? true : undefined,
      keywords: map.keywords?.(item),
      item,
    } as Made<T, Source>;
    const group = text(read(item, map.group));
    if (group === undefined) {
      result.push(option);
      continue;
    }
    let members = groups.get(group);
    if (!members) {
      members = [];
      groups.set(group, members);
      result.push({ label: group, options: members });
    }
    members.push(option);
  }
  return result;
}

/** One option as a collection sees it. */
export interface CollectionItem<V extends OptionValue, O extends OptionItem<OptionValue>> {
  /** The option's `value`. Unique in the collection. */
  key: V;
  /** Its place in the collection, counted over every group. */
  index: number;
  /** Plain text: the option's `label`. */
  text: string;
  disabled: boolean;
  /** The option as it was given; a bare value as `{ value, label }`. */
  option: O;
}

/** A run of items: the options of one group, or options that stand outside any group. */
export interface CollectionSection<V extends OptionValue, O extends OptionItem<OptionValue>> {
  /** The group's label. Undefined for options outside a group. */
  label: string | undefined;
  /** The place of the section in the collection, for ids. */
  index: number;
  items: CollectionItem<V, O>[];
}

export interface Collection<V extends OptionValue, O extends OptionItem<OptionValue>> {
  /** Every item, in order. */
  items: CollectionItem<V, O>[];
  sections: CollectionSection<V, O>[];
}

type AnyOption = OptionItem<OptionValue>;
type AnySection = CollectionSection<OptionValue, AnyOption>;

function isGroup(entry: OptionEntry): entry is OptionGroup<OptionValue | AnyOption> {
  return typeof entry === "object" && "options" in entry && !("value" in entry);
}

function collect(
  options: readonly OptionEntry[],
  component: string,
): Collection<OptionValue, AnyOption> {
  const items: CollectionItem<OptionValue, AnyOption>[] = [];
  const sections: AnySection[] = [];
  const seen = new Set<OptionValue>();
  const add = (entry: OptionValue | AnyOption, section: AnySection): void => {
    const option = typeof entry === "object" ? entry : { value: entry, label: String(entry) };
    if (seen.has(option.value)) {
      if (DEV) {
        console.warn(
          `[@privaty/ui] ${component}: more than one option has the value ` +
            `${JSON.stringify(option.value)}. The first is used.`,
        );
      }
      return;
    }
    seen.add(option.value);
    // A section is listed once it holds something.
    if (section.items.length === 0) {
      section.index = sections.length;
      sections.push(section);
    }
    const item = {
      key: option.value,
      index: items.length,
      text: option.label,
      disabled: option.disabled === true,
      option,
    };
    items.push(item);
    section.items.push(item);
  };
  // The options that stand outside a group, between two groups or around them.
  let loose: AnySection | undefined;
  for (const entry of options) {
    if (isGroup(entry)) {
      loose = undefined;
      const section = { label: entry.label, index: 0, items: [] };
      for (const option of entry.options) add(option, section);
    } else {
      loose ??= { label: undefined, index: 0, items: [] };
      add(entry, loose);
    }
  }
  return { items, sections };
}

/**
 * Turns an `options` prop into the flat, ordered list a collection works with, and the same
 * items by group for rendering. The first option with a value wins; a later one with the same
 * value is left out, with a warning in development. A group with no options is left out.
 */
export function normalizeOptions<E>(
  options: readonly (E & OptionEntry)[],
  component: string,
): Collection<OptionValueOf<E>, OptionOf<E>> {
  // What a value and an option are follows from the type of the entries, which TypeScript
  // cannot carry through code that handles any entry.
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  return collect(options, component) as Collection<OptionValueOf<E>, OptionOf<E>>;
}
