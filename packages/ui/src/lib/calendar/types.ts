import type { Snippet } from "svelte";
import type { ClassValue, HTMLAttributes } from "svelte/elements";
import type { CalendarDay, DateRange, IsoDate, IsoMonth, IsoWeek } from "../dates/types.js";
import type { FieldContractProps, FieldPartClasses } from "../field/types.js";
import type { CalendarMode } from "./units.js";

export type { CalendarMode } from "./units.js";

/** What a calendar's value is in each mode. Empty is `null`, and a range with both ends `null`. */
export interface CalendarValues {
  date: IsoDate | null;
  range: DateRange;
  week: IsoWeek | null;
  month: IsoMonth | null;
}

/** A bound is written in the format of the value. */
export interface CalendarBounds {
  date: IsoDate;
  range: IsoDate;
  week: IsoWeek;
  month: IsoMonth;
}

/** The argument of the `day` snippet. */
export interface CalendarDayArgs {
  day: CalendarDay;
  selected: boolean;
  /** Whether it is the cell the keyboard is on. */
  active: boolean;
  inRange: boolean;
  rangeStart: boolean;
  rangeEnd: boolean;
}

/** The parts of the panel, which the pickers have in their popup as well. */
export interface CalendarPanelClasses {
  header?: ClassValue | null;
  previous?: ClassValue | null;
  next?: ClassValue | null;
  monthSelect?: ClassValue | null;
  yearSelect?: ClassValue | null;
  months?: ClassValue | null;
  month?: ClassValue | null;
  title?: ClassValue | null;
  grid?: ClassValue | null;
  weekdays?: ClassValue | null;
  weekday?: ClassValue | null;
  week?: ClassValue | null;
  row?: ClassValue | null;
  weekNumber?: ClassValue | null;
  cell?: ClassValue | null;
}

export interface CalendarClasses extends FieldPartClasses, CalendarPanelClasses {
  control?: ClassValue | null;
}

/**
 * A calendar that is always visible, for choosing a day, a range of days, an ISO week or a
 * month. `M` is its mode, and the value and the bounds follow from it. Every attribute it does
 * not know goes to the panel, which is the group that the label names.
 */
export interface CalendarProps<M extends CalendarMode = "date">
  extends
    Omit<HTMLAttributes<HTMLDivElement>, "class" | "children" | "id" | "role">,
    FieldContractProps {
  /** What is chosen. It is read once: a calendar keeps the mode it was created with. */
  mode?: M;
  /** Bindable. Empty is `null`, which `undefined` is read as; a range is empty at both ends. */
  value?: CalendarValues[M];
  /** What a form reset returns to. Default: the value it mounted with. */
  defaultValue?: CalendarValues[M];
  /**
   * Bindable. The month on display, and with two months the first of them. Default: the month
   * of the value, else of today. In `month` mode its year is the year on display.
   */
  visibleMonth?: IsoMonth;
  /** Month panels side by side, where there is room for two. `date` and `range` mode only. */
  months?: 1 | 2;
  /** The first value that can be chosen, in the format of the value. */
  min?: CalendarBounds[M];
  /** The last value that can be chosen. */
  max?: CalendarBounds[M];
  /**
   * Rules out further days. A week is ruled out by its Monday and a month by its first day.
   * Such a day can still be reached with the keyboard; one outside the bounds cannot.
   */
  isDateDisabled?: (date: IsoDate) => boolean;
  /** The column of ISO week numbers. Default `false`; always there in `week` mode. */
  weekNumbers?: boolean;
  /** Six rows whatever the month, so the height stays. Default `true`. */
  fixedWeeks?: boolean;
  /** The ISO weekday the rows start on, 1 for Monday. Default: the locale's. Not in `week` mode. */
  firstDayOfWeek?: number;
  /** The day marked as today. Default: the current date, marked once the page has hydrated. */
  today?: IsoDate;
  /** With it, a hidden input submits the value under this name. Not in `range` mode. */
  name?: string;
  /** `range` mode: the names the two dates are submitted under. */
  startName?: string;
  endName?: string;
  /** The id of the form the calendar belongs to, when it does not stand inside it. */
  form?: string;
  /** The content of a day's cell. Not in `month` mode. */
  day?: Snippet<[CalendarDayArgs]>;
  /** Fires for every pick, the first of a range included. */
  onvaluechange?: (value: CalendarValues[M], detail: Record<string, never>) => void;
  /** Fires with the change, and in `range` mode only when both ends are there. */
  onvaluecommit?: (value: CalendarValues[M], detail: Record<string, never>) => void;
  /** Fires when the user goes to another month. */
  onvisiblemonthchange?: (month: IsoMonth, detail: Record<string, never>) => void;
  class?: ClassValue | null;
  classes?: CalendarClasses;
  /** The root. */
  ref?: HTMLDivElement | null;
}
