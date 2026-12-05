import type { Snippet } from "svelte";
import type { ClassValue } from "svelte/elements";
import type { Overlay } from "../layers/overlay.svelte.js";
import type { AnchorPositionOptions } from "../positioning/compute.js";
import type { Size } from "../types.js";
import type { ListState } from "./list-state.svelte.js";
import type { CollectionItem, CollectionSection } from "./options.js";
import type { OptionItem, OptionValue } from "./types.js";

// What the choosers with a popup list share: `Select`, `MultiSelect` and `Combobox`.

/** The argument of the `option` snippet of a chooser with a popup list. */
export interface OptionArgs<O> {
  /** The option as it was given; a bare value as `{ value, label }`. */
  option: O;
  selected: boolean;
  /** Whether the keyboard highlight is on it. */
  active: boolean;
  disabled: boolean;
  /** What the list is narrowed by, for marking it in the row. */
  query: string;
}

/** The argument of the `empty` snippet. */
export interface EmptyArgs {
  /** What was searched for, or an empty string when there are no options at all. */
  query: string;
}

/** The parts of the popup that every chooser has, for `classes`. */
export interface ChooserPopupClasses {
  popup?: ClassValue | null;
  /** The box around the search field. */
  searchBox?: ClassValue | null;
  search?: ClassValue | null;
  /** The button that empties the search field. */
  searchClear?: ClassValue | null;
  listbox?: ClassValue | null;
  group?: ClassValue | null;
  groupLabel?: ClassValue | null;
  option?: ClassValue | null;
  optionCheck?: ClassValue | null;
  loading?: ClassValue | null;
  empty?: ClassValue | null;
  footer?: ClassValue | null;
  clearAction?: ClassValue | null;
}

/** Internal: the classes of those parts, from the chooser's `useRecipe`. */
export interface ChooserRecipe {
  part: (part: keyof ChooserPopupClasses, instance?: ClassValue | null) => string;
}

/** Internal: the props of the list of options in a chooser's popup. */
export interface OptionListProps<V extends OptionValue, O extends OptionItem<OptionValue>> {
  /** The `data-ui` name of the chooser: `select`. */
  name: string;
  list: ListState<V, O>;
  sections: readonly CollectionSection<V, O>[];
  recipe: ChooserRecipe;
  classes: ChooserPopupClasses | undefined;
  size: Size | undefined;
  /** In a sheet: rows as tall as a finger needs, and the sheet's body does the scrolling. */
  sheet: boolean;
  /** Several can be chosen, and the list says so. */
  multiple: boolean;
  selected: (item: CollectionItem<V, O>) => boolean;
  /** What the list is narrowed by. The matching parts of a label are marked. */
  query: string;
  option: Snippet<[OptionArgs<O>]> | undefined;
  empty: Snippet<[EmptyArgs]> | undefined;
  /** The message when there is nothing to list. */
  emptyText: string;
  /** No message at all. */
  quiet?: boolean;
  loading: boolean;
  loadingText: string;
  /** What names the list: the id of the field's label, or a text. */
  labelledBy: string | undefined;
  label: string | undefined;
  /**
   * The list takes focus itself and says which row is active: in a sheet with no search
   * field, where the trigger behind it cannot.
   */
  focusable: boolean;
  onchoose: (item: CollectionItem<V, O>) => void;
  onkeydown: (event: KeyboardEvent) => void;
}

/** Internal: the props of the search field at the top of a chooser's popup. */
export interface ChooserSearchProps<V extends OptionValue, O extends OptionItem<OptionValue>> {
  /** The `data-ui` name of the chooser: `select`. */
  name: string;
  list: ListState<V, O>;
  recipe: ChooserRecipe;
  classes: ChooserPopupClasses | undefined;
  size: Size | undefined;
  /** The text. Written by the consumer of this component from `onquery`. */
  value: string;
  /** The name of the field. */
  label: string;
  /** The id of what names it, in place of `label`. */
  labelledBy?: string;
  /** Default: a button that empties the text, while there is any. */
  clear?: SearchClear;
  onquery: (query: string) => void;
  onkeydown: (event: KeyboardEvent) => void;
  /** Bindable. The `<input>`. */
  ref?: HTMLInputElement | null;
}

/** What the button in the field at the top of a popup does, where it is not the field's own. */
export interface SearchClear {
  label: string;
  shown: boolean;
  run: () => void;
}

/**
 * Internal: what the popup of a chooser is drawn from. A `Chooser` is one, and `Combobox`,
 * whose text is typed in its box, has another.
 */
export interface PopupSource<V extends OptionValue, O extends OptionItem<OptionValue>> {
  readonly overlay: Overlay;
  readonly list: ListState<V, O>;
  readonly popupId: string;
  /** Whether the list is open as a sheet. */
  readonly sheet: boolean;
  /** Whether the popup has a field at its top. */
  readonly searchable: boolean;
  /** The field at its top. Written by the popup. */
  search: HTMLInputElement | null;
  /** The options as the list shows them. */
  readonly shown: { sections: readonly CollectionSection<V, O>[] };
  /** The text of the field at the top, as the user changed it. */
  setQuery: (query: string) => void;
  searchKey: (event: KeyboardEvent) => void;
  listKey: (event: KeyboardEvent) => void;
  choose: (item: CollectionItem<V, O>) => void;
}

/** Internal: the props of the popup of a chooser, with everything in it. */
export interface ChooserPopupProps<
  V extends OptionValue,
  O extends OptionItem<OptionValue>,
> extends AnchorPositionOptions {
  chooser: PopupSource<V, O>;
  /** The `data-ui` name of the chooser: `select`. */
  name: string;
  /** The field's label: the heading of the sheet. */
  title: string | Snippet | undefined;
  /** What names the list, and the popup where it is a dialog: the id of the field's label. */
  labelledBy: string | undefined;
  /** The field's `aria-label`, which names them in its place. */
  label: string | undefined;
  recipe: ChooserRecipe;
  classes: ChooserPopupClasses | undefined;
  size: Size | undefined;
  multiple?: boolean;
  selected: (item: CollectionItem<V, O>) => boolean;
  /** The text of the field at the top, and what the list is narrowed by. */
  query: string;
  /** What the list is narrowed by, where that is not all of `query`. */
  narrowedBy?: string;
  /** Nothing is said of a list with nothing in it: where any text will do. */
  quiet?: boolean;
  /** The id of what names the field at the top, in place of `labels.search`. */
  searchLabelledBy?: string;
  searchClear?: SearchClear;
  loading: boolean;
  /** The strings of the chooser, from config. */
  labels: { search: string; empty: string; noMatches: string; loading: string };
  option: Snippet<[OptionArgs<O>]> | undefined;
  empty: Snippet<[EmptyArgs]> | undefined;
  /** In a sheet: what comes first in the footer, before the consumer's own. */
  action?: Snippet;
  footer?: Snippet;
}
