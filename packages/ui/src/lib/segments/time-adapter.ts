import type { DateLabels } from "../config/date-labels.js";
import { formatIsoTime, parseIsoTime } from "../dates/iso.js";
import type { IsoTime } from "../dates/types.js";
import { parseTimeText } from "../formatting/paste.js";
import {
  dayPeriods,
  localeHourCycle,
  segmentLimits,
  timeSegments,
  type SegmentKind,
} from "../formatting/segments.js";
import type { HourCycle, TimeGranularity } from "../types.js";
import type { SegmentAdapter, SegmentParts } from "./types.js";

export interface TimeAdapterOptions {
  locale: () => string | undefined;
  labels: () => DateLabels["timeInput"];
  hourCycle?: () => HourCycle | undefined;
  granularity?: () => TimeGranularity | undefined;
  /** Minutes: how far an arrow moves the minute. */
  step?: () => number | undefined;
  min?: () => IsoTime | undefined;
  max?: () => IsoTime | undefined;
}

type TimeKind = "hour" | "minute" | "second" | "dayPeriod";

function isTimeKind(kind: SegmentKind): kind is TimeKind {
  return kind === "hour" || kind === "minute" || kind === "second" || kind === "dayPeriod";
}

const pages: Record<TimeKind, number> = { hour: 3, minute: 15, second: 15, dayPeriod: 1 };

function seconds(time: IsoTime | undefined): number | undefined {
  const parts = time === undefined ? null : parseIsoTime(time);
  return parts ? parts.hour * 3600 + parts.minute * 60 + parts.second : undefined;
}

/** Whether a time is outside its bounds. A `min` after `max` is a span over midnight. */
export function timeUnavailable(time: IsoTime, min?: IsoTime, max?: IsoTime): boolean {
  const at = seconds(time);
  const from = seconds(min);
  const to = seconds(max);
  if (at === undefined) return false;
  if (from !== undefined && to !== undefined && from > to) return at < from && at > to;
  return (from !== undefined && at < from) || (to !== undefined && at > to);
}

// Which of the two day periods a letter means: the first letter that tells them apart, and
// "a" and "p" whatever the locale writes.
function periodOf(char: string, [before, after]: [string, string]): number | undefined {
  const typed = char.toLocaleLowerCase();
  const early = Array.from(before.toLocaleLowerCase());
  const late = Array.from(after.toLocaleLowerCase());
  const at = early.findIndex((letter, index) => letter !== late.at(index));
  if (at >= 0 && typed === early.at(at)) return 0;
  if (at >= 0 && typed === late.at(at)) return 1;
  return typed === "a" ? 0 : typed === "p" ? 1 : undefined;
}

function write(parts: SegmentParts, cycle: HourCycle, withSeconds: boolean): IsoTime | null {
  const { hour, minute, second, dayPeriod } = parts;
  if (typeof hour !== "number" || typeof minute !== "number") return null;
  if (withSeconds && typeof second !== "number") return null;
  if (cycle === 12 && typeof dayPeriod !== "number") return null;
  const hours = cycle === 12 ? (hour % 12) + 12 * (dayPeriod ?? 0) : hour;
  return withSeconds ? formatIsoTime(hours, minute, second ?? 0) : formatIsoTime(hours, minute);
}

/** A time of day, typed as the locale writes one: with a day period or on 24 hours. */
export function timeAdapter(options: TimeAdapterOptions): SegmentAdapter {
  const cycle = (): HourCycle => options.hourCycle?.() ?? localeHourCycle(options.locale());
  const withSeconds = (): boolean => options.granularity?.() === "second";
  const periods = () => dayPeriods(options.locale());
  const read = (value: string | null): SegmentParts => {
    const time = value === null ? null : parseIsoTime(value);
    if (!time) return {};
    const { hour, minute, second } = time;
    if (cycle() === 24) return { hour, minute, second };
    return { hour: hour % 12 || 12, minute, second, dayPeriod: hour >= 12 ? 1 : 0 };
  };
  return {
    layout: () =>
      timeSegments({
        locale: options.locale(),
        hourCycle: cycle(),
        granularity: options.granularity?.(),
      }),
    read,
    write: (parts) => write(parts, cycle(), withSeconds()),
    typed: (kind) => segmentLimits(kind, cycle()),
    range: (kind) => segmentLimits(kind, cycle()),
    start: (kind) => {
      const hour = new Date().getHours();
      if (kind === "hour") return cycle() === 12 ? hour % 12 || 12 : hour;
      return kind === "dayPeriod" && hour >= 12 ? 1 : 0;
    },
    step: (kind) => (kind === "minute" ? Math.max(1, Math.round(options.step?.() ?? 1)) : 1),
    page: (kind) => (isTimeKind(kind) ? pages[kind] : 1),
    // On twelve hours a typed "00" is midnight, which is written 12.
    settle: (kind, value) => (kind === "hour" && cycle() === 12 && value === 0 ? 12 : value),
    label: (kind) => (isTimeKind(kind) ? options.labels()[`${kind}Label`] : ""),
    placeholder: (kind) => (isTimeKind(kind) ? options.labels()[kind] : ""),
    empty: () => options.labels().empty,
    shown: (kind, value) => (kind === "dayPeriod" ? periods().at(value) : undefined),
    spoken: (kind, { hour, dayPeriod }) => {
      const period = typeof dayPeriod === "number" ? periods().at(dayPeriod) : undefined;
      if (kind === "dayPeriod") return period;
      const said = kind === "hour" && typeof hour === "number" && period !== undefined;
      return said ? `${String(hour)} ${period}` : undefined;
    },
    letter: (kind, char) => (kind === "dayPeriod" ? periodOf(char, periods()) : undefined),
    paste: (text) =>
      parseTimeText(text, { locale: options.locale(), granularity: options.granularity?.() }),
    unavailable: (time) => timeUnavailable(time, options.min?.(), options.max?.()),
  };
}
