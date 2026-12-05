import type { Snippet } from "svelte";
import type { ClassValue, HTMLAttributes } from "svelte/elements";
import type { OptionFilter } from "../collection/filter.js";
import type { ChooserPopupClasses, EmptyArgs, OptionArgs } from "../collection/listbox.js";
import type { OptionEntry, OptionOf, OptionValueOf } from "../collection/types.js";
import type { FieldContractProps, FieldPartClasses } from "../field/types.js";
import type { IconSource, Placement, Presentation } from "../types.js";

export type MultiSelectCloseReason =
  | "trigger"
  | "escape"
  | "outside-press"
  | "focus-out"
  | "close-button"
  | "select"
  | "swipe";

export interface MultiSelectOpenDetail {
  reason: MultiSelectCloseReason;
}

/** What a change did: one option more, one fewer, or none at all. */
export type MultiSelectAction = "select" | "deselect" | "clear";

export interface MultiSelectChangeDetail<O> {
  /** The option that was chosen or given up; `null` when everything was cleared. */
  option: O | null;
  action: MultiSelectAction;
}

/** The argument of the `tag` snippet. */
export interface MultiSelectTagArgs<O> {
  option: O;
}

/** The argument of the `footer` snippet. */
export interface MultiSelectFooterArgs {
  /** Closes the list. What was chosen stays chosen. */
  close: () => void;
}

export interface MultiSelectClasses extends FieldPartClasses, ChooserPopupClasses {
  control?: ClassValue | null;
  trigger?: ClassValue | null;
  leading?: ClassValue | null;
  placeholder?: ClassValue | null;
  tags?: ClassValue | null;
  overflow?: ClassValue | null;
  clear?: ClassValue | null;
  chevron?: ClassValue | null;
}

// Redefined here, part of the field contract, or the component's own.
type OmittedAttributes = "class" | "children" | "id" | "role";

/**
 * Several options from a list that opens on demand: `Select` with a list of values. The box
 * shows a tag for each on one line, and a count of those that do not fit. `E` is the type of an
 * entry of `options`, as on `Select`. Every attribute it does not know goes to the trigger.
 */
export interface MultiSelectProps<E = OptionEntry>
  extends Omit<HTMLAttributes<HTMLElement>, OmittedAttributes>, FieldContractProps {
  /** Options, groups of options, and bare values. */
  options: readonly (E & OptionEntry)[];
  /**
   * Bindable. The values of the chosen options, in the order they were chosen; `undefined` is
   * read as none. Every change writes a new list. A value that matches no option is kept and
   * submitted, and has no tag.
   */
  value?: OptionValueOf<E>[];
  /** What a form reset returns to. Default: the value it mounted with. */
  defaultValue?: readonly OptionValueOf<E>[];
  /** With it, one hidden input for each value submits `String(value)` under this name. */
  name?: string;
  /** The id of the form the hidden inputs belong to, when they stand outside that form. */
  form?: string | null;
  /** Shown while nothing is chosen. Default: `labels.multiSelect.placeholder`. */
  placeholder?: string;
  /** An icon at the start of the box. */
  icon?: IconSource;
  /** Content at the start of the box, in place of the icon. */
  leading?: Snippet;
  /** Shows the button that removes every choice. Default `true`. */
  clearable?: boolean;
  /** Adds a search field at the top of the list. Default `false`. */
  searchable?: boolean;
  /** Bindable. The search text. Kept while options are chosen, emptied when the list closes. */
  query?: string;
  /** How `query` narrows the list. `false`: not here, because the options come per query. */
  filter?: OptionFilter<OptionOf<E>>;
  /** Options are on their way: the list shows a loading row after what it has. */
  loading?: boolean;

  /** Bindable. A function binding can refuse a change. */
  open?: boolean;
  /** Default `bottom-start`. */
  placement?: Placement;
  /** The gap to the box in pixels. Default: `--ui-popup-offset`. */
  offset?: number;
  flip?: boolean;
  shift?: boolean;
  /** Default 8. */
  viewportPadding?: number;
  /** Default `true`: the list is at least as wide as the box. */
  matchAnchorWidth?: boolean;
  /** Default `auto`: a sheet on a compact viewport. */
  presentation?: Presentation;
  closeOnEscape?: boolean;
  closeOnOutsidePress?: boolean;
  /** Closes when keyboard focus leaves both the list and the box. Default `true`. */
  closeOnFocusOut?: boolean;
  /** Closes the list after each choice, as a `Select` does. Default `false`. */
  closeOnSelect?: boolean;
  /** Keeps the list in the page while closed, hidden and inert. */
  keepMounted?: boolean;

  /** The content of a row, in place of the option's icon, label and description. */
  option?: Snippet<[OptionArgs<OptionOf<E>>]>;
  /** The content of a tag in the box, in place of the option's icon and label. */
  tag?: Snippet<[MultiSelectTagArgs<OptionOf<E>>]>;
  /** The message when there is nothing to list. */
  empty?: Snippet<[EmptyArgs]>;
  /** An area that stays under the list: "Select all", "Done". */
  footer?: Snippet<[MultiSelectFooterArgs]>;

  /** Fires when the user chooses an option, gives one up, or clears them all. */
  onvaluechange?: (value: OptionValueOf<E>[], detail: MultiSelectChangeDetail<OptionOf<E>>) => void;
  /** Fires together with `onvaluechange`: a choice has no state in between. */
  onvaluecommit?: (value: OptionValueOf<E>[], detail: MultiSelectChangeDetail<OptionOf<E>>) => void;
  /** Fires for a change the user caused, never for one made through `open`. */
  onopenchange?: (open: boolean, detail: MultiSelectOpenDetail) => void;
  /** Fires when the search text changes. Fetch options from here when `filter` is `false`. */
  onquerychange?: (query: string, detail: Record<string, never>) => void;
  class?: ClassValue | null;
  classes?: MultiSelectClasses;
  /**
   * Bindable. The trigger: a `<div>` with the combobox role, or a `<button>` when the select
   * is `searchable`.
   */
  ref?: HTMLElement | null;
}
