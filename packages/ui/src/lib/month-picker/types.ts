import type {
  CalendarPickerBase,
  PickerChangeDetail,
  PickerClasses,
  PickerCloseReason,
  PickerFooterArgs,
} from "../picker/types.js";

export type MonthPickerCloseReason = PickerCloseReason;
export type MonthPickerChangeDetail = PickerChangeDetail;
export type MonthPickerClasses = PickerClasses;
export type MonthPickerFooterArgs = PickerFooterArgs;

/**
 * A month of a year, typed as month and year or picked in a grid of the year's twelve months.
 * `value`, `min` and `max` are ISO months, `YYYY-MM`. Every attribute it does not know goes
 * to the group that holds the segments.
 */
export type MonthPickerProps = CalendarPickerBase;

/** The props config may set for every month picker. */
export const monthPickerDefaultable = [
  "labelPlacement",
  "size",
  "clearable",
  "placement",
  "offset",
  "closeOnEscape",
  "closeOnOutsidePress",
  "closeOnFocusOut",
  "closeOnSelect",
  "keepMounted",
  "todayButton",
] as const satisfies readonly (keyof MonthPickerProps)[];
