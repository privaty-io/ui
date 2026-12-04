import type { Snippet } from "svelte";
import type { ClassValue } from "svelte/elements";
import type { IsoMonth } from "../dates/types.js";
import type { Size } from "../types.js";
import type { CalendarState } from "./calendar-state.svelte.js";
import type { CalendarDayArgs, CalendarPanelClasses } from "./types.js";

/** The classes of a part of the panel, from the recipe of whoever draws it. */
export type CalendarPart = (
  part: keyof CalendarPanelClasses,
  instance?: ClassValue | null,
) => string;

/** Internal: what the header, the grids and the panel are handed. */
export interface CalendarPanelProps {
  calendar: CalendarState;
  part: CalendarPart;
  classes?: CalendarPanelClasses;
  /** The size of the field, for the selects of the header. */
  size?: Size;
  weekNumbers?: boolean;
  fixedWeeks?: boolean;
  day?: Snippet<[CalendarDayArgs]>;
  /** The id of the field's error, which every grid is described by. */
  describedBy?: string;
}

/** Internal: one month of the panel. */
export interface CalendarMonthProps extends CalendarPanelProps {
  month: IsoMonth;
  /** The id of the element that names the grid. */
  titleId: string;
}
