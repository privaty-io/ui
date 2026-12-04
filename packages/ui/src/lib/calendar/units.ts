import {
  formatIsoDate,
  formatIsoMonth,
  parseIsoDate,
  parseIsoMonth,
  parseIsoWeek,
} from "../dates/iso.js";
import {
  addDays,
  addMonths,
  addMonthsToDate,
  clampDate,
  daysInMonth,
  monthOf,
  monthRange,
  weekOf,
  weekRange,
  weekday,
} from "../dates/math.js";
import type { IsoDate, IsoMonth } from "../dates/types.js";

// What a calendar chooses is a unit: a day, an ISO week or a month. Whatever the unit, the
// calendar counts in dates: a week is its Monday and a month its first day, and the bounds are
// the first day of the lower one and the last day of the upper one.

export type CalendarMode = "date" | "range" | "week" | "month";

export interface Bounds {
  min?: IsoDate;
  max?: IsoDate;
}

/** The first day of the unit a date is in. */
export function unitStart(mode: CalendarMode, date: IsoDate): IsoDate {
  if (mode === "week") return weekRange(weekOf(date)).start;
  if (mode === "month") return monthRange(monthOf(date)).start;
  return date;
}

/** The last day of the unit a date is in. */
export function unitEnd(mode: CalendarMode, date: IsoDate): IsoDate {
  if (mode === "week") return weekRange(weekOf(date)).end;
  if (mode === "month") return monthRange(monthOf(date)).end;
  return date;
}

/** The unit a date is in, as the mode writes its value. */
export function unitValue(mode: CalendarMode, date: IsoDate): string {
  if (mode === "week") return weekOf(date);
  return mode === "month" ? monthOf(date) : date;
}

function span(mode: CalendarMode, value: string): { start: IsoDate; end: IsoDate } | null {
  if (mode === "week") return parseIsoWeek(value) ? weekRange(value) : null;
  if (mode === "month") return parseIsoMonth(value) ? monthRange(value) : null;
  return parseIsoDate(value) ? { start: value, end: value } : null;
}

/** The first day of a value or a bound of the mode, or `null` for one that cannot be read. */
export function valueStart(mode: CalendarMode, value: string | null | undefined): IsoDate | null {
  return value === null || value === undefined ? null : (span(mode, value)?.start ?? null);
}

/** The bounds as dates. One that cannot be read is left out, and named in `malformed`. */
export function boundsOf(
  mode: CalendarMode,
  min: string | null | undefined,
  max: string | null | undefined,
): Bounds & { malformed: string[] } {
  const lower = min === null || min === undefined ? undefined : span(mode, min);
  const upper = max === null || max === undefined ? undefined : span(mode, max);
  const malformed = [lower === null ? "min" : "", upper === null ? "max" : ""].filter(Boolean);
  return { min: lower?.start, max: upper?.end, malformed };
}

/** A date brought inside the bounds, as the first day of its unit. */
export function clampUnit(mode: CalendarMode, date: IsoDate, bounds: Bounds): IsoDate {
  return unitStart(mode, clampDate(date, bounds.min, bounds.max));
}

/** Whether no day of the unit is inside the bounds. */
export function outOfBounds(mode: CalendarMode, date: IsoDate, bounds: Bounds): boolean {
  if (bounds.min !== undefined && unitEnd(mode, date) < bounds.min) return true;
  return bounds.max !== undefined && unitStart(mode, date) > bounds.max;
}

/** The month `count` months from another. */
export function shiftMonth(month: IsoMonth, count: number): IsoMonth {
  const parts = parseIsoMonth(month);
  if (!parts) return "";
  const moved = addMonths(parts.year, parts.month, count);
  return formatIsoMonth(moved.year, moved.month);
}

/** How many month panels a mode can have: a week that two months share would be there twice. */
export function panelsOf(mode: CalendarMode, months: number): 1 | 2 {
  return months === 2 && (mode === "date" || mode === "range") ? 2 : 1;
}

/** Whether a view shows the unit that starts on `date`. */
export function shows(mode: CalendarMode, view: IsoMonth, panels: number, date: IsoDate): boolean {
  if (mode === "month") return date.slice(0, 4) === view.slice(0, 4);
  const first = monthRange(view).start;
  const last = monthRange(shiftMonth(view, panels - 1)).end;
  // A week is shown by a month it has a day in.
  return unitEnd(mode, date) >= first && date <= last;
}

/** The view that shows `date`, moved no further from `view` than it has to be. */
export function reveal(
  mode: CalendarMode,
  view: IsoMonth,
  panels: number,
  date: IsoDate,
): IsoMonth {
  if (shows(mode, view, panels, date)) return view;
  const month = monthOf(date);
  return month > view ? shiftMonth(month, 1 - panels) : month;
}

/**
 * The unit a view has in the place of one it does not show: the same day of the month, or the
 * same month of the year. Going back to the earlier view gives the earlier unit again.
 */
export function intoView(
  mode: CalendarMode,
  view: IsoMonth,
  panels: number,
  date: IsoDate,
): IsoDate {
  if (shows(mode, view, panels, date)) return date;
  const from = parseIsoDate(date);
  const to = parseIsoMonth(view);
  if (!from || !to) return date;
  if (mode === "month") return formatIsoDate(to.year, from.month, 1);
  const day = Math.min(from.day, daysInMonth(to.year, to.month));
  return unitStart(mode, formatIsoDate(to.year, to.month, day));
}

/** The view a calendar may be on: a month the bounds have a day in. */
export function clampView(view: IsoMonth, bounds: Bounds): IsoMonth {
  if (bounds.min !== undefined && view < monthOf(bounds.min)) return monthOf(bounds.min);
  if (bounds.max !== undefined && view > monthOf(bounds.max)) return monthOf(bounds.max);
  return view;
}

export interface MoveContext {
  mode: CalendarMode;
  /** The first day of the active unit. */
  active: IsoDate;
  view: IsoMonth;
  /** ISO weekday the rows start on. */
  firstDayOfWeek: number;
  /** Whether the text runs from the right, which turns the horizontal arrows around. */
  rtl?: boolean;
  shiftKey?: boolean;
}

export interface Move {
  date: IsoDate;
  /** The view the move asks for. Without it the view only follows a unit it does not show. */
  view?: IsoMonth;
}

type Mover = (context: MoveContext) => Move | null;

const sideways =
  (step: number): Mover =>
  ({ mode, active, rtl }) => {
    const count = rtl === true ? -step : step;
    if (mode === "week") return null;
    return { date: mode === "month" ? addMonthsToDate(active, count) : addDays(active, count) };
  };

const upright =
  (step: number): Mover =>
  ({ mode, active }) => ({
    date: mode === "month" ? addMonthsToDate(active, step * 3) : addDays(active, step * 7),
  });

// The edges of what the grid has in a row: the days of a week, the weeks of the month on
// display, or the months of the year on display.
const edge =
  (end: boolean): Mover =>
  ({ mode, active, view, firstDayOfWeek }) => {
    if (mode === "month") return { date: `${view.slice(0, 4)}-${end ? "12" : "01"}-01` };
    if (mode === "week") return { date: end ? monthRange(view).end : monthRange(view).start };
    const start = addDays(active, -((weekday(active) - firstDayOfWeek + 7) % 7));
    return { date: end ? addDays(start, 6) : start };
  };

const page =
  (step: number): Mover =>
  ({ mode, active, view, shiftKey }) => {
    const count = step * (shiftKey === true || mode === "month" ? 12 : 1);
    if (mode !== "week") return { date: addMonthsToDate(active, count) };
    // A week belongs to two months at times. The one on display is the one that is left.
    const first = monthRange(view).start;
    const date = addMonthsToDate(active < first ? first : active, count);
    return { date, view: monthOf(date) };
  };

const movers: Record<string, Mover> = {
  ArrowLeft: sideways(-1),
  ArrowRight: sideways(1),
  ArrowUp: upright(-1),
  ArrowDown: upright(1),
  Home: edge(false),
  End: edge(true),
  PageUp: page(-1),
  PageDown: page(1),
};

/** Where a key leads from the active unit, or `null` for a key that moves nothing. */
export function moveBy(key: string, context: MoveContext): Move | null {
  const move = movers[key]?.(context) ?? null;
  return move === null || move.date === "" ? null : move;
}
