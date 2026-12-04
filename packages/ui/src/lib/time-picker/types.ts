import type { ClassValue } from "svelte/elements";
import type { SegmentedClasses } from "../date-input/types.js";
import type { PickerChangeDetail, PickerCloseReason, PickerPopupOptions } from "../picker/types.js";
import type { TimeInputProps } from "../time-input/types.js";

export type TimePickerCloseReason = PickerCloseReason;
export type TimePickerChangeDetail = PickerChangeDetail;

export interface TimePickerClasses extends SegmentedClasses {
  button?: ClassValue | null;
  popup?: ClassValue | null;
  listbox?: ClassValue | null;
  option?: ClassValue | null;
  optionCheck?: ClassValue | null;
  footer?: ClassValue | null;
  clearAction?: ClassValue | null;
}

/**
 * A time of day, typed as in a `TimeInput` or chosen from a list of times that a button at the
 * end of the box opens. Every attribute it does not know goes to the group that holds the
 * segments.
 */
export interface TimePickerProps
  extends Omit<TimeInputProps, "classes" | "step">, Omit<PickerPopupOptions, "footer"> {
  /**
   * Minutes from one time of the list to the next, counted from `min`. It is also how far an
   * arrow key moves the minute in the field. Default `30`.
   */
  step?: number;
  classes?: TimePickerClasses;
}

/** One time of the list: its value, and how the field would write it. */
export interface TimeOption {
  value: string;
  text: string;
}

/** The props config may set for every time picker. */
export const timePickerDefaultable = [
  "labelPlacement",
  "size",
  "clearable",
  "hourCycle",
  "granularity",
  "step",
  "placement",
  "offset",
  "matchAnchorWidth",
  "closeOnEscape",
  "closeOnOutsidePress",
  "closeOnFocusOut",
  "closeOnSelect",
  "keepMounted",
] as const satisfies readonly (keyof TimePickerProps)[];
