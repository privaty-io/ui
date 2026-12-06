import type { Snippet } from "svelte";
import type { ClassValue, HTMLAttributes } from "svelte/elements";
import type { CalendarDayArgs } from "../calendar/types.js";
import type { SegmentedClasses } from "../date-input/types.js";
import type { DateRange, IsoDate, IsoMonth } from "../dates/types.js";
import type { FieldContractProps } from "../field/types.js";
import type {
  PickerChangeDetail,
  PickerCloseReason,
  PickerFooterArgs,
  PickerPopupOptions,
} from "../picker/types.js";
import type { IconSource } from "../types.js";

export type DateRangePickerCloseReason = PickerCloseReason;
export type DateRangePickerChangeDetail = PickerChangeDetail;
export type DateRangePickerFooterArgs = PickerFooterArgs;

/** A named range, offered beside the calendar. */
export interface DateRangePreset {
  label: string;
  /** A fixed range, or a function of today's date for one that moves with it. */
  range: DateRange | ((today: IsoDate) => DateRange);
}

/** What a range picker says with its value. */
export interface DateRangePickerDetail {
  /** Neither empty nor complete: a date is missing, or half typed. */
  incomplete: boolean;
  /** A date is ruled out by `min`, `max` or `isDateDisabled`. */
  unavailable: boolean;
}

export interface DateRangePickerClasses extends SegmentedClasses {
  start?: ClassValue | null;
  separator?: ClassValue | null;
  end?: ClassValue | null;
  button?: ClassValue | null;
  popup?: ClassValue | null;
  presets?: ClassValue | null;
  preset?: ClassValue | null;
  footer?: ClassValue | null;
  clearAction?: ClassValue | null;
}

/**
 * Two dates, a start and an end, typed in one box or picked in a calendar that a button at
 * the end of the box opens. Every attribute it does not know goes to the group that holds
 * both dates.
 */
export interface DateRangePickerProps
  extends
    Omit<HTMLAttributes<HTMLDivElement>, "class" | "children" | "id">,
    FieldContractProps,
    PickerPopupOptions {
  /**
   * Bindable. Written as a new object on every change. An end is `null` until its segments
   * are filled; `null` and `undefined` are read as a range with neither end.
   */
  value?: DateRange | null;
  /** What a form reset returns to. Default: the value it mounted with. */
  defaultValue?: DateRange;
  /** With it, a hidden input submits the start under this name, as `YYYY-MM-DD`. */
  startName?: string;
  /** The same for the end. Either can be given without the other. */
  endName?: string;
  /** The id of the form the control belongs to, when it does not stand inside it. */
  form?: string;
  /**
   * The earliest date, for both ends. The calendar does not offer what lies before it; typed,
   * such a date is reported `unavailable`.
   */
  min?: IsoDate;
  /** The latest date. */
  max?: IsoDate;
  /** Rules out single dates, the same way. */
  isDateDisabled?: (date: IsoDate) => boolean;
  /** Shows a clear button while anything is filled in. Default: unless `required`. */
  clearable?: boolean;
  /** Month panels in the popup. Default 2; a sheet always has one. */
  months?: 1 | 2;
  /** Named ranges, offered beside the calendar. */
  presets?: readonly DateRangePreset[];
  /** At the start of the box. */
  icon?: IconSource;
  /** Content before the dates. It replaces `icon`. */
  leading?: Snippet;
  /** Content after the dates, before the buttons. */
  trailing?: Snippet;
  /** Bindable. The first month the popup shows. It opens on the start's month, else on today's. */
  visibleMonth?: IsoMonth;
  /** The column of ISO week numbers in the calendar. Default `false`. */
  weekNumbers?: boolean;
  /** Six rows whatever the month, so the popup keeps its height. Default `true`. */
  fixedWeeks?: boolean;
  /** The ISO weekday the rows start on, 1 for Monday. Default: the locale's. */
  firstDayOfWeek?: number;
  /** The day marked as today, and the day a preset's function is given. Default: the current date. */
  today?: IsoDate;
  /** The content of a day's cell. */
  day?: Snippet<[CalendarDayArgs]>;
  /** Fires when either end changes, by typing and by a pick. The first pick reports an open end. */
  onvaluechange?: (value: DateRange, detail: DateRangePickerDetail) => void;
  /**
   * Fires when a range is completed in the calendar, when a preset is chosen, on `Enter`, on
   * clear, and when the control is left with something changed. Both ends are in order then.
   */
  onvaluecommit?: (value: DateRange, detail: DateRangePickerDetail) => void;
  /** Fires when the user goes to another month in the popup. */
  onvisiblemonthchange?: (month: IsoMonth, detail: Record<string, never>) => void;
  class?: ClassValue | null;
  classes?: DateRangePickerClasses;
  /** The group that holds both dates. */
  ref?: HTMLDivElement | null;
}

/** The props config may set for every range picker. */
export const dateRangePickerDefaultable = [
  "labelPlacement",
  "size",
  "clearable",
  "months",
  "placement",
  "offset",
  "closeOnEscape",
  "closeOnOutsidePress",
  "closeOnFocusOut",
  "closeOnSelect",
  "keepMounted",
  "weekNumbers",
  "fixedWeeks",
  "firstDayOfWeek",
] as const satisfies readonly (keyof DateRangePickerProps)[];
