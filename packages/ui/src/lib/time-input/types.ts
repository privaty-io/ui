import type { Snippet } from "svelte";
import type { ClassValue, HTMLAttributes } from "svelte/elements";
import type { SegmentedClasses } from "../date-input/types.js";
import type { IsoTime } from "../dates/types.js";
import type { FieldContractProps } from "../field/types.js";
import type { SegmentedDetail } from "../segments/types.js";
import type { HourCycle, IconSource, TimeGranularity } from "../types.js";

export type TimeInputDetail = SegmentedDetail;

export type TimeInputClasses = SegmentedClasses;

/**
 * A time of day, typed as the locale writes one. Every attribute it does not know goes to
 * the group that holds the segments.
 */
export interface TimeInputProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "class" | "children" | "id">, FieldContractProps {
  /**
   * Bindable. Written as `HH:mm`, or `HH:mm:ss` with seconds. `null` until every segment is
   * filled; `undefined` is read as `null`.
   */
  value?: IsoTime | null;
  /** What a form reset returns to, which may be `null`. Default: the value it mounted with. */
  defaultValue?: IsoTime | null;
  /** The smallest unit shown and written. Default `minute`. */
  granularity?: TimeGranularity;
  /** With a day period, or on 24 hours. Default: as the locale writes a time. */
  hourCycle?: HourCycle;
  /** Minutes. How far an arrow key moves the minute. It does not limit typing. Default `1`. */
  step?: number;
  /** The earliest time. It does not limit typing: a time before it is reported `unavailable`. */
  min?: IsoTime;
  /** The latest time. Earlier than `min`, the two are a span over midnight. */
  max?: IsoTime;
  /** Shows a clear button while anything is filled in. Default: unless `required`. */
  clearable?: boolean;
  /** The value is submitted under this name by a hidden input. */
  name?: string;
  /** The id of the form the control belongs to, when it does not stand inside it. */
  form?: string;
  /** At the start of the box. */
  icon?: IconSource;
  /** Content before the segments. It replaces `icon`. */
  leading?: Snippet;
  /** Content after the segments. */
  trailing?: Snippet;
  /** Fires when the value changes: a time is complete, is edited, or is complete no more. */
  onvaluechange?: (value: IsoTime | null, detail: TimeInputDetail) => void;
  /** Fires when the control is left or `Enter` is pressed, if something changed, and on clear. */
  onvaluecommit?: (value: IsoTime | null, detail: TimeInputDetail) => void;
  class?: ClassValue | null;
  classes?: TimeInputClasses;
  /** The group that holds the segments. */
  ref?: HTMLDivElement | null;
}
