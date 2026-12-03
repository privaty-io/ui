import type { Snippet } from "svelte";
import type { ClassValue } from "svelte/elements";
import type { FieldPartClasses } from "../field/types.js";
import type { CollectionItem } from "./options.js";
import type { OptionItem, OptionValue } from "./types.js";

// What `CheckboxGroup` and `RadioGroup` share: a list of options that are all visible, each a
// native input with a drawn mark and its text.

/** The argument of the `option` snippet of a group of choices. */
export interface ChoiceOptionArgs<O> {
  /** The option as it was given; a bare value as `{ value, label }`. */
  option: O;
  selected: boolean;
  disabled: boolean;
}

/** The parts both groups have, for `classes`. */
export interface ChoiceListClasses extends FieldPartClasses {
  control?: ClassValue | null;
  group?: ClassValue | null;
  groupLabel?: ClassValue | null;
  item?: ClassValue | null;
  input?: ClassValue | null;
  indicator?: ClassValue | null;
  itemIcon?: ClassValue | null;
  itemLabel?: ClassValue | null;
  itemDescription?: ClassValue | null;
}

/** Internal: what the mark of an item is given, for its native input. */
export interface ChoiceMarkArgs<V extends OptionValue, O extends OptionItem<OptionValue>> {
  item: CollectionItem<V, O>;
  /** The id of the input. */
  id: string;
  /** The id of the part that names it. */
  labelledBy: string;
  /** The id of the part that describes it, where there is one. */
  describedBy: string | undefined;
}

/** Internal: the id of the input of the item at `index` in the group with the id `group`. */
export function choiceId(group: string, index: number): string {
  return `${group}-${index}`;
}

export type ChoiceListPart =
  | "group"
  | "groupLabel"
  | "item"
  | "itemIcon"
  | "itemLabel"
  | "itemDescription";

/** Internal: the props of the list both groups render. */
export interface ChoiceListProps<V extends OptionValue, O extends OptionItem<OptionValue>> {
  /** The `data-ui` name of the group: `checkbox-group`. */
  name: string;
  /** The id of the group. The ids of its items start with it. */
  id: string;
  sections: readonly { label: string | undefined; index: number; items: CollectionItem<V, O>[] }[];
  part: (part: ChoiceListPart, instance?: ClassValue | null) => string;
  classes: ChoiceListClasses | undefined;
  selected: (item: CollectionItem<V, O>) => boolean;
  /** Whether an item cannot be chosen: by its own `disabled`, or the group's. */
  disabled: (item: CollectionItem<V, O>) => boolean;
  /** The consumer's content beside the mark, in place of icon, label and description. */
  option: Snippet<[ChoiceOptionArgs<O>]> | undefined;
  /** The native input of an item and the mark drawn for it, in that order. */
  mark: Snippet<[ChoiceMarkArgs<V, O>]>;
}
