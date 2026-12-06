import type { Snippet } from "svelte";
import type { ClassValue, HTMLAttributes } from "svelte/elements";
import type { IsoDate } from "../dates/types.js";
import type { FieldContractProps, FieldPartClasses } from "../field/types.js";
import type { SegmentedDetail } from "../segments/types.js";
import type { IconSource } from "../types.js";

/** What a control that is typed in segments says with its value. */
export type DateInputDetail = SegmentedDetail;

/** The parts of a control that is typed in segments, for `classes`. */
export interface SegmentedClasses extends FieldPartClasses {
  control?: ClassValue | null;
  leading?: ClassValue | null;
  input?: ClassValue | null;
  segment?: ClassValue | null;
  literal?: ClassValue | null;
  trailing?: ClassValue | null;
  clear?: ClassValue | null;
}

export type DateInputClasses = SegmentedClasses;

/**
 * A calendar date, typed as day, month and year in the order of the locale. Every attribute
 * it does not know goes to the group that holds the segments.
 */
export interface DateInputProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "class" | "children" | "id">, FieldContractProps {
  /** Bindable. `null` until every segment is filled; `undefined` is read as `null`. */
  value?: IsoDate | null;
  /** What a form reset returns to, which may be `null`. Default: the value it mounted with. */
  defaultValue?: IsoDate | null;
  /** The earliest date. It does not limit typing: a date before it is reported `unavailable`. */
  min?: IsoDate;
  /** The latest date. */
  max?: IsoDate;
  /** Rules out single dates, the same way. */
  isDateDisabled?: (date: IsoDate) => boolean;
  /** Shows a clear button while anything is filled in. Default: unless `required`. */
  clearable?: boolean;
  /** The value is submitted under this name, as `YYYY-MM-DD`, by a hidden input. */
  name?: string;
  /** The id of the form the control belongs to, when it does not stand inside it. */
  form?: string;
  /** At the start of the box. */
  icon?: IconSource;
  /** Content before the segments. It replaces `icon`. */
  leading?: Snippet;
  /** Content after the segments. */
  trailing?: Snippet;
  /** Fires when the value changes: a date is complete, is edited, or is complete no more. */
  onvaluechange?: (value: IsoDate | null, detail: DateInputDetail) => void;
  /** Fires when the control is left or `Enter` is pressed, if something changed, and on clear. */
  onvaluecommit?: (value: IsoDate | null, detail: DateInputDetail) => void;
  class?: ClassValue | null;
  classes?: DateInputClasses;
  /** The group that holds the segments. */
  ref?: HTMLDivElement | null;
}
