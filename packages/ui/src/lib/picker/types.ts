import type { Snippet } from "svelte";
import type { ClassValue, HTMLAttributes } from "svelte/elements";
import type { CalendarDayArgs } from "../calendar/types.js";
import type { CalendarMode } from "../calendar/units.js";
import type { DateInputDetail, SegmentedClasses } from "../date-input/types.js";
import type { IsoDate, IsoMonth } from "../dates/types.js";
import type { FieldContractProps, FieldRecipe } from "../field/types.js";
import type { IconSource, Placement, Presentation } from "../types.js";

// What the pickers share: a field that is typed in segments, a button at its end, and a popup
// that the button opens, beside the box or as a sheet.

export type PickerCloseReason =
  | "trigger"
  | "escape"
  | "outside-press"
  | "focus-out"
  | "close-button"
  | "select"
  | "swipe";

export interface PickerChangeDetail {
  reason: PickerCloseReason;
}

/** The argument of a picker's `footer` snippet. */
export interface PickerFooterArgs {
  /** Closes the popup: for a Done button. */
  close: () => void;
}

export interface PickerClasses extends SegmentedClasses {
  button?: ClassValue | null;
  popup?: ClassValue | null;
  footer?: ClassValue | null;
  today?: ClassValue | null;
  clearAction?: ClassValue | null;
}

/** The props of a picker's popup. */
export interface PickerPopupOptions {
  /** Bindable. A function binding can refuse a close. */
  open?: boolean;
  /** Default `bottom-start`. */
  placement?: Placement;
  /** The gap to the box in pixels. Default: `--ui-popup-offset`. */
  offset?: number;
  flip?: boolean;
  shift?: boolean;
  /** Default 8. */
  viewportPadding?: number;
  /** Default false: the popup is as wide as what is in it. */
  matchAnchorWidth?: boolean;
  /** `auto`: a sheet on a compact viewport. */
  presentation?: Presentation;
  closeOnEscape?: boolean;
  closeOnOutsidePress?: boolean;
  /** Closes when keyboard focus leaves both the field and the popup. Default true. */
  closeOnFocusOut?: boolean;
  /** Closes when a value is chosen in the popup. Default true. */
  closeOnSelect?: boolean;
  /** Keeps the popup in the page while closed, hidden and inert. */
  keepMounted?: boolean;
  /** Under what the popup holds. Pair `closeOnSelect={false}` with a Done button here. */
  footer?: Snippet<[PickerFooterArgs]>;
  /** Fires for a change the user caused, never for one made through `open`. */
  onopenchange?: (open: boolean, detail: PickerChangeDetail) => void;
}

/** Internal: an action in the footer of a picker's popup. */
export interface PickerAction {
  text: string;
  class?: string;
  disabled?: boolean;
  run: () => void;
}

/**
 * What every picker with a calendar in its popup takes: a date, a month or a week. `value`,
 * `min` and `max` are written in the format of what it picks. Every attribute it does not
 * know goes to the group that holds the segments.
 */
export interface CalendarPickerBase
  extends
    Omit<HTMLAttributes<HTMLDivElement>, "class" | "children" | "id">,
    FieldContractProps,
    PickerPopupOptions {
  /** Bindable. `null` until every segment is filled; `undefined` is read as `null`. */
  value?: string | null;
  /** What a form reset returns to, which may be `null`. Default: the value it mounted with. */
  defaultValue?: string | null;
  /**
   * The earliest value. The calendar does not offer what lies before it; typed, such a value
   * is reported `unavailable`.
   */
  min?: string;
  /** The latest value. */
  max?: string;
  /**
   * Rules out further days, the same way. A week is ruled out by its Monday and a month by
   * its first day.
   */
  isDateDisabled?: (date: IsoDate) => boolean;
  /** Shows a clear button while anything is filled in. Default: unless `required`. */
  clearable?: boolean;
  /** The value is submitted under this name by a hidden input, as it is written. */
  name?: string;
  /** The id of the form the control belongs to, when it does not stand inside it. */
  form?: string;
  /** At the start of the box. */
  icon?: IconSource;
  /** Content before the segments. It replaces `icon`. */
  leading?: Snippet;
  /** Content after the segments, before the buttons. */
  trailing?: Snippet;
  /**
   * Bindable. The month the popup shows; in a month picker its year is the year on display.
   * The popup opens on the month of the value, else of today.
   */
  visibleMonth?: IsoMonth;
  /** The day marked as today. Default: the current date. */
  today?: IsoDate;
  /** Adds an action under the calendar that picks today, this week or this month. */
  todayButton?: boolean;
  /** Fires when the value changes, by typing and by a pick. */
  onvaluechange?: (value: string | null, detail: DateInputDetail) => void;
  /** Fires when the control is left or `Enter` is pressed, if something changed; at once for a pick. */
  onvaluecommit?: (value: string | null, detail: DateInputDetail) => void;
  /** Fires when the user goes to another month in the popup. */
  onvisiblemonthchange?: (month: IsoMonth, detail: Record<string, never>) => void;
  class?: ClassValue | null;
  classes?: PickerClasses;
  /** The group that holds the segments. */
  ref?: HTMLDivElement | null;
}

/** Internal: the default props a calendar picker reads from config. */
export interface CalendarPickerDefaults {
  labelPlacement?: FieldContractProps["labelPlacement"];
  size?: FieldContractProps["size"];
  clearable?: boolean;
  placement?: Placement;
  offset?: number;
  closeOnEscape?: boolean;
  closeOnOutsidePress?: boolean;
  closeOnFocusOut?: boolean;
  closeOnSelect?: boolean;
  keepMounted?: boolean;
  todayButton?: boolean;
  weekNumbers?: boolean;
  fixedWeeks?: boolean;
  firstDayOfWeek?: number;
}

/** Internal: the classes of a picker, from `useRecipe`. */
export interface PickerRecipe {
  root: FieldRecipe["root"];
  part: (part: keyof PickerClasses, instance?: ClassValue | null) => string;
}

/** Internal: what makes a calendar picker the one it is. Read once, as it is created. */
export interface CalendarPickerSetup {
  mode: Exclude<CalendarMode, "range">;
  /** The `data-ui` name: `date-picker`. */
  name: string;
  /** The name of the component, for warnings. */
  component: string;
  recipe: PickerRecipe;
  defaults: () => CalendarPickerDefaults | undefined;
  labels: () => { open: string; today: string; clear: string };
}

/** Internal: the props of the component the three calendar pickers are. */
export interface CalendarPickerProps extends CalendarPickerBase {
  setup: CalendarPickerSetup;
  weekNumbers?: boolean;
  fixedWeeks?: boolean;
  firstDayOfWeek?: number;
  day?: Snippet<[CalendarDayArgs]>;
}
