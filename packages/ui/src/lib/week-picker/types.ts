import type { Snippet } from "svelte";
import type { CalendarDayArgs } from "../calendar/types.js";
import type {
  CalendarPickerBase,
  PickerChangeDetail,
  PickerClasses,
  PickerCloseReason,
  PickerFooterArgs,
} from "../picker/types.js";

export type WeekPickerCloseReason = PickerCloseReason;
export type WeekPickerChangeDetail = PickerChangeDetail;
export type WeekPickerClasses = PickerClasses;
export type WeekPickerFooterArgs = PickerFooterArgs;

/**
 * An ISO week, typed as week and year or picked as a row of a calendar. `value`, `min` and
 * `max` are ISO weeks, `YYYY-Www`; the year is the week-numbering year. The calendar always
 * starts its rows on Monday and shows their week numbers. Every attribute it does not know
 * goes to the group that holds the segments.
 */
export interface WeekPickerProps extends CalendarPickerBase {
  /** Six rows whatever the month, so the popup keeps its height. Default `true`. */
  fixedWeeks?: boolean;
  /** The content of a day's cell. */
  day?: Snippet<[CalendarDayArgs]>;
}

/** The props config may set for every week picker. */
export const weekPickerDefaultable = [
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
  "fixedWeeks",
] as const satisfies readonly (keyof WeekPickerProps)[];
