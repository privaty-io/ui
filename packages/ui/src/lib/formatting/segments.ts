import type { HourCycle, TimeGranularity } from "../types.js";
import { dateFormat } from "./date.js";
import { contextLocale } from "./locale.js";

// How a locale lays out a date or a time that is typed in segments: which segments, in which
// order, and what stands between them. Read off what `Intl` writes; nothing is listed here.

export type SegmentKind =
  | "day"
  | "month"
  | "year"
  | "week"
  | "hour"
  | "minute"
  | "second"
  | "dayPeriod";

/** One piece of a segmented format: a segment to fill in, or the text between two. */
export type SegmentPart =
  | { kind: SegmentKind; text?: undefined }
  | { kind: "literal"; text: string };

export interface SegmentLimits {
  min: number;
  max: number;
  /** How many digits fill it. None for the day period, which is no number. */
  digits: number;
}

const limits: Record<SegmentKind, SegmentLimits> = {
  day: { min: 1, max: 31, digits: 2 },
  month: { min: 1, max: 12, digits: 2 },
  year: { min: 1, max: 9999, digits: 4 },
  week: { min: 1, max: 53, digits: 2 },
  hour: { min: 0, max: 23, digits: 2 },
  minute: { min: 0, max: 59, digits: 2 },
  second: { min: 0, max: 59, digits: 2 },
  dayPeriod: { min: 0, max: 1, digits: 0 },
};

/** The widest range a segment can have. A control narrows it by what the others hold. */
export function segmentLimits(kind: SegmentKind, hourCycle: HourCycle = 24): SegmentLimits {
  if (kind === "hour" && hourCycle === 12) return { min: 1, max: 12, digits: 2 };
  return limits[kind];
}

const kinds = new Set<string>(Object.keys(limits));

function isKind(type: string): type is SegmentKind {
  return kinds.has(type);
}

function partsOf(format: Intl.DateTimeFormat, at: number): SegmentPart[] {
  const parts: SegmentPart[] = [];
  for (const part of format.formatToParts(at)) {
    if (isKind(part.type)) parts.push({ kind: part.type });
    else if (part.type === "literal") parts.push({ kind: "literal", text: part.value });
  }
  return parts;
}

const sample = Date.UTC(2026, 10, 22, 15, 45, 30);

/** Day, month and year as the locale orders them, all numeric. */
export function dateSegments(locale: string | undefined = contextLocale()): SegmentPart[] {
  return partsOf(dateFormat({ locale, year: "numeric", month: "2-digit", day: "2-digit" }), sample);
}

/** Month and year as the locale orders them in a date. */
export function monthSegments(locale: string | undefined = contextLocale()): SegmentPart[] {
  return partsOf(dateFormat({ locale, year: "numeric", month: "2-digit" }), sample);
}

/** 12 or 24, as the locale writes a time. */
export function localeHourCycle(locale: string | undefined = contextLocale()): HourCycle {
  const cycle = dateFormat({ locale, hour: "numeric" }).resolvedOptions().hourCycle;
  return cycle === "h11" || cycle === "h12" ? 12 : 24;
}

export interface TimeSegmentOptions {
  locale?: string;
  hourCycle?: HourCycle;
  granularity?: TimeGranularity;
}

/** Hour, minute, and where they apply second and day period, as the locale orders them. */
export function timeSegments(options: TimeSegmentOptions = {}): SegmentPart[] {
  const locale = options.locale ?? contextLocale();
  const hourCycle = options.hourCycle ?? localeHourCycle(locale);
  const second = options.granularity === "second" ? ({ second: "2-digit" } as const) : {};
  const format = dateFormat({ locale, hourCycle, hour: "2-digit", minute: "2-digit", ...second });
  return partsOf(format, sample);
}

/** The locale's two day periods, the one before noon first. */
export function dayPeriods(locale: string | undefined = contextLocale()): [string, string] {
  const format = dateFormat({ locale, hourCycle: 12, hour: "numeric" });
  const read = (hour: number): string =>
    format.formatToParts(Date.UTC(2026, 0, 1, hour)).find((part) => part.type === "dayPeriod")
      ?.value ?? (hour < 12 ? "AM" : "PM");
  return [read(1), read(13)];
}

const placeholder = /\{(week|year)\}/gu;

/**
 * Week and year as a pattern lays them out: "Week {week}, {year}". `Intl` has no format for
 * a week, so the pattern is a label from config.
 */
export function weekSegments(pattern: string): SegmentPart[] {
  const parts: SegmentPart[] = [];
  let from = 0;
  for (const match of pattern.matchAll(placeholder)) {
    if (match.index > from) parts.push({ kind: "literal", text: pattern.slice(from, match.index) });
    parts.push({ kind: match[1] === "week" ? "week" : "year" });
    from = match.index + match[0].length;
  }
  if (from < pattern.length) parts.push({ kind: "literal", text: pattern.slice(from) });
  const found = new Set(parts.map((part) => part.kind));
  // A pattern that lost a placeholder in translation still gives a field that can be filled.
  if (!found.has("week")) parts.push({ kind: "week" });
  if (!found.has("year")) parts.push({ kind: "year" });
  return parts;
}

/** The kinds of the segments of a format, in its order. */
export function kindsOf(parts: readonly SegmentPart[]): SegmentKind[] {
  return parts.flatMap((part) => (part.kind === "literal" ? [] : [part.kind]));
}
