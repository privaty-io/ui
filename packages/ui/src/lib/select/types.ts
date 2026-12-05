import type { Snippet } from "svelte";
import type { ClassValue, HTMLAttributes } from "svelte/elements";
import type { OptionFilter } from "../collection/filter.js";
import type { ChooserPopupClasses, EmptyArgs, OptionArgs } from "../collection/listbox.js";
import type { OptionEntry, OptionOf, OptionValueOf } from "../collection/types.js";
import type { FieldContractProps, FieldPartClasses } from "../field/types.js";
import type { IconSource, Placement, Presentation } from "../types.js";

export type SelectCloseReason =
  | "trigger"
  | "escape"
  | "outside-press"
  | "focus-out"
  | "close-button"
  | "select"
  | "swipe";

export interface SelectOpenDetail {
  reason: SelectCloseReason;
}

export interface SelectChangeDetail<O> {
  /** The option that was chosen; `null` when the select was emptied. */
  option: O | null;
}

/** The argument of the `selection` snippet. */
export interface SelectionArgs<O> {
  option: O;
}

/** The argument of the `footer` snippet. */
export interface SelectFooterArgs {
  /** Closes the list without changing the value. */
  close: () => void;
}

export interface SelectClasses extends FieldPartClasses, ChooserPopupClasses {
  control?: ClassValue | null;
  trigger?: ClassValue | null;
  leading?: ClassValue | null;
  value?: ClassValue | null;
  clear?: ClassValue | null;
  chevron?: ClassValue | null;
}

// Redefined here, part of the field contract, or the component's own.
type OmittedAttributes = "class" | "children" | "id" | "role";

/**
 * One option from a list that opens on demand: beside the box, or as a sheet on a compact
 * viewport. `E` is the type of an entry of `options`, and what a value and an option are
 * follows from it: options written in the markup give `string` or `number`, a list declared
 * `as const` or typed gives its own union. Every attribute it does not know goes to the
 * trigger.
 */
export interface SelectProps<E = OptionEntry>
  extends Omit<HTMLAttributes<HTMLElement>, OmittedAttributes>, FieldContractProps {
  /** Options, groups of options, and bare values. */
  options: readonly (E & OptionEntry)[];
  /**
   * Bindable. The value of the chosen option; `null` while nothing is chosen, which
   * `undefined` is read as. A value that matches no option is kept, and the box shows as empty.
   */
  value?: OptionValueOf<E> | null;
  /** What a form reset returns to, which may be `null`. Default: the value it mounted with. */
  defaultValue?: OptionValueOf<E> | null;
  /** With it, a hidden input submits `String(value)` under this name, or an empty string. */
  name?: string;
  /** The id of the form the hidden input belongs to, when it stands outside that form. */
  form?: string | null;
  /** Shown while nothing is chosen. Default: `labels.select.placeholder`. */
  placeholder?: string;
  /** An icon at the start of the box. */
  icon?: IconSource;
  /** Content at the start of the box, in place of the icon. */
  leading?: Snippet;
  /** Whether the user can go back to nothing chosen. Default: unless `required`. */
  clearable?: boolean;
  /** Adds a search field at the top of the list. Default `false`. */
  searchable?: boolean;
  /** Bindable. The search text. Emptied when the list closes. */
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
  /** Keeps the list in the page while closed, hidden and inert. */
  keepMounted?: boolean;

  /** The content of a row, in place of the option's icon, label and description. */
  option?: Snippet<[OptionArgs<OptionOf<E>>]>;
  /** What the box shows for the chosen option, in place of its icon and label. */
  selection?: Snippet<[SelectionArgs<OptionOf<E>>]>;
  /** The message when there is nothing to list. */
  empty?: Snippet<[EmptyArgs]>;
  /** An area that stays under the list: a "Create new" action. */
  footer?: Snippet<[SelectFooterArgs]>;

  /** Fires when the user chooses an option or empties the select. */
  onvaluechange?: (value: OptionValueOf<E> | null, detail: SelectChangeDetail<OptionOf<E>>) => void;
  /** Fires together with `onvaluechange`. */
  onvaluecommit?: (value: OptionValueOf<E> | null, detail: SelectChangeDetail<OptionOf<E>>) => void;
  /** Fires for a change the user caused, never for one made through `open`. */
  onopenchange?: (open: boolean, detail: SelectOpenDetail) => void;
  /** Fires when the search text changes. Fetch options from here when `filter` is `false`. */
  onquerychange?: (query: string, detail: Record<string, never>) => void;
  class?: ClassValue | null;
  classes?: SelectClasses;
  /**
   * Bindable. The trigger: a `<div>` with the combobox role, or a `<button>` when the select
   * is `searchable`.
   */
  ref?: HTMLElement | null;
}
