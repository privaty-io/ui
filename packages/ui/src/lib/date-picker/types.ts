import type { Snippet } from "svelte";
import type { CalendarDayArgs } from "../calendar/types.js";
import type {
  CalendarPickerBase,
  PickerChangeDetail,
  PickerClasses,
  PickerCloseReason,
  PickerFooterArgs,
} from "../picker/types.js";

export type DatePickerCloseReason = PickerCloseReason;
export type DatePickerChangeDetail = PickerChangeDetail;
export type DatePickerClasses = PickerClasses;
export type DatePickerFooterArgs = PickerFooterArgs;

/**
 * A calendar date, typed in segments or picked in a calendar that a button at the end of the
 * box opens. `value`, `min` and `max` are ISO dates, `YYYY-MM-DD`. Every attribute it does not
 * know goes to the group that holds the segments.
 */
export interface DatePickerProps extends CalendarPickerBase {
  /** The column of ISO week numbers in the calendar. Default `false`. */
  weekNumbers?: boolean;
  /** Six rows whatever the month, so the popup keeps its height. Default `true`. */
  fixedWeeks?: boolean;
  /** The ISO weekday the rows start on, 1 for Monday. Default: the locale's. */
  firstDayOfWeek?: number;
  /** The content of a day's cell. */
  day?: Snippet<[CalendarDayArgs]>;
}

/** The props config may set for every date picker. */
export const datePickerDefaultable = [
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
  "weekNumbers",
  "fixedWeeks",
  "firstDayOfWeek",
] as const satisfies readonly (keyof DatePickerProps)[];
