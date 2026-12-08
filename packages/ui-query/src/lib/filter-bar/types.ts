import type { LabelPlacement, Size } from "@privaty/ui";
import type { Snippet } from "svelte";
import type { ClassValue, HTMLAttributes } from "svelte/elements";
import type { AnyQueryState } from "../state/types.js";

export interface FilterBarClasses {
  search?: ClassValue | null;
  preset?: ClassValue | null;
  chips?: ClassValue | null;
  chip?: ClassValue | null;
  add?: ClassValue | null;
  count?: ClassValue | null;
  clear?: ClassValue | null;
  extra?: ClassValue | null;
  editor?: ClassValue | null;
  editorField?: ClassValue | null;
  editorOperator?: ClassValue | null;
  editorValue?: ClassValue | null;
  editorFooter?: ClassValue | null;
}

/** A quick search, presets and the conditions of a query state as chips, with their editor. */
export interface FilterBarProps extends Omit<HTMLAttributes<HTMLDivElement>, "class"> {
  /** The state the bar shows and changes. Its definition says what can be filtered by. */
  queryState: AnyQueryState;
  /** The fields the editor offers, in this order. Default: every field with an operator. */
  fields?: readonly string[];
  /** The name each field is shown by. A field without one shows its own. */
  fieldLabels?: Partial<Record<string, string>>;
  /**
   * The text of a value, in a chip and as the label of an allowed value. Nothing for a value
   * the bar is to word itself.
   */
  formatValue?: (field: string, value: string | number | boolean) => string | undefined;
  /** Shows the quick search. Default: the state has search fields. */
  search?: boolean;
  /** Of the three controls in the editor. Default `"floating"`. */
  editorLabelPlacement?: LabelPlacement;
  /** Of every control in the bar. */
  size?: Size;
  disabled?: boolean;
  /** More controls, after the bar's own. */
  children?: Snippet;
  class?: ClassValue | null;
  classes?: FilterBarClasses;
  ref?: HTMLDivElement | null;
}
