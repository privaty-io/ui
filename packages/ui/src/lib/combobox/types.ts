import type { Snippet } from "svelte";
import type { ClassValue, HTMLInputAttributes } from "svelte/elements";
import type { OptionFilter } from "../collection/filter.js";
import type { ChooserPopupClasses, EmptyArgs, OptionArgs } from "../collection/listbox.js";
import type { OptionEntry, OptionOf, OptionValueOf } from "../collection/types.js";
import type { FieldContractProps, FieldPartClasses } from "../field/types.js";
import type { IconSource, Placement, Presentation } from "../types.js";

export type ComboboxCloseReason =
  | "trigger"
  | "escape"
  | "outside-press"
  | "focus-out"
  | "close-button"
  | "select"
  | "swipe";

/**
 * Why the text in the field changed: the user typed or pasted (`input`), an option or the typed
 * text became the value (`select`), the field was emptied (`clear`), or text that could not be
 * kept gave way to what the value shows as (`restore`).
 */
export type ComboboxQueryReason = "input" | "select" | "clear" | "restore";

export interface ComboboxOpenDetail {
  reason: ComboboxCloseReason;
}

export interface ComboboxChangeDetail<O> {
  /** The option that was chosen; `null` when the field was emptied or took text as it was typed. */
  option: O | null;
}

export interface ComboboxQueryDetail {
  reason: ComboboxQueryReason;
}

/** The argument of the `footer` snippet. */
export interface ComboboxFooterArgs {
  /** The text in the field. */
  query: string;
  /** Closes the list without changing the value. */
  close: () => void;
}

export interface ComboboxClasses extends FieldPartClasses, ChooserPopupClasses {
  control?: ClassValue | null;
  leading?: ClassValue | null;
  input?: ClassValue | null;
  clear?: ClassValue | null;
  chevron?: ClassValue | null;
}

// Redefined here, part of the field contract, or the component's own.
type OmittedInputAttributes =
  | "class"
  | "children"
  | "type"
  | "value"
  | "defaultValue"
  | "list"
  | "name"
  | "size"
  | "disabled"
  | "readonly"
  | "required"
  | "placeholder"
  | "id"
  | "role"
  | "checked"
  | "defaultChecked"
  | "popovertarget"
  | "popovertargetaction";

/**
 * A text field that suggests: the user types in the box, and picks from a list that narrows as
 * they type. `E` is the type of an entry of `options`, and what a value and an option are
 * follows from it, as on `Select`. Every attribute it does not know goes to the `<input>`.
 */
export interface ComboboxProps<E = OptionEntry>
  extends Omit<HTMLInputAttributes, OmittedInputAttributes>, FieldContractProps {
  /** Options, groups of options, and bare values. */
  options: readonly (E & OptionEntry)[];
  /**
   * Bindable. The settled choice: the value of the chosen option, or with `freeText` the text
   * that was accepted; `null` while there is none, which `undefined` is read as. It changes
   * when the user chooses, clears or leaves the field, and never while they type.
   */
  value?: OptionValueOf<E> | null;
  /** What a form reset returns to, which may be `null`. Default: the value it mounted with. */
  defaultValue?: OptionValueOf<E> | null;
  /**
   * Bindable. The text in the field, as it is typed. It is the label of the value while
   * nothing else has been typed, and is set to it whenever `value` changes.
   */
  query?: string;
  /**
   * Text that matches no option is the value as it was typed. For options whose value is
   * their label: the values have to be strings. Default `false`.
   */
  freeText?: boolean;
  /** With it, a hidden input submits `String(value)` under this name, or an empty string. */
  name?: string;
  placeholder?: string;
  /** An icon at the start of the box. */
  icon?: IconSource;
  /** Content at the start of the box, in place of the icon. */
  leading?: Snippet;
  /** Whether the user can go back to no value. Default: unless `required`. */
  clearable?: boolean;
  /**
   * How typed text narrows the list. `false`: not here, because the options come per query;
   * fetch them from `onquerychange` when its reason is `input`.
   */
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
  /** Default `auto`: a sheet with a field of its own on a compact viewport. */
  presentation?: Presentation;
  closeOnEscape?: boolean;
  closeOnOutsidePress?: boolean;
  /** Closes when keyboard focus leaves both the list and the box. Default `true`. */
  closeOnFocusOut?: boolean;
  /** Keeps the list in the page while closed, hidden and inert. */
  keepMounted?: boolean;

  /** The content of a row, in place of the option's icon, label and description. */
  option?: Snippet<[OptionArgs<OptionOf<E>>]>;
  /** The message when nothing matches. */
  empty?: Snippet<[EmptyArgs]>;
  /** An area that stays under the list: a "Create" action for what was typed. */
  footer?: Snippet<[ComboboxFooterArgs]>;

  /** Fires when the user chooses an option, empties the field, or leaves text that is taken. */
  onvaluechange?: (
    value: OptionValueOf<E> | null,
    detail: ComboboxChangeDetail<OptionOf<E>>,
  ) => void;
  /** Fires together with `onvaluechange`: the value only ever changes when it is settled. */
  onvaluecommit?: (
    value: OptionValueOf<E> | null,
    detail: ComboboxChangeDetail<OptionOf<E>>,
  ) => void;
  /** Fires for a change the user caused, never for one made through `open`. */
  onopenchange?: (open: boolean, detail: ComboboxOpenDetail) => void;
  /** Fires when the text changes by what the user did, with what that was. */
  onquerychange?: (query: string, detail: ComboboxQueryDetail) => void;
  class?: ClassValue | null;
  classes?: ComboboxClasses;
  /** Bindable. The `<input>`. */
  ref?: HTMLInputElement | null;
}
