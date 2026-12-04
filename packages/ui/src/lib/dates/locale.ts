import { contextLocale } from "../formatting/locale.js";

// What a locale says about a calendar. Everything comes from `Intl`; nothing is listed here.

type NameStyle = "long" | "short" | "narrow";

interface WeekInfo {
  firstDay?: number;
}

/**
 * The ISO weekday a week starts on in a locale: Monday is 1, Sunday is 7. Monday where the
 * platform cannot say.
 */
export function firstDayOfWeek(locale: string | undefined = contextLocale()): number {
  try {
    const subject = new Intl.Locale(locale ?? new Intl.DateTimeFormat().resolvedOptions().locale);
    // The standard made it a method. Engines had it as a getter first.
    const asked = subject as Intl.Locale & { getWeekInfo?: () => WeekInfo; weekInfo?: WeekInfo };
    const first = (asked.getWeekInfo?.() ?? asked.weekInfo)?.firstDay;
    return typeof first === "number" && first >= 1 && first <= 7 ? first : 1;
  } catch {
    return 1;
  }
}

const formats = new Map<string, Intl.DateTimeFormat>();

function formatOf(locale: string | undefined, options: Intl.DateTimeFormatOptions) {
  const key = `${locale ?? ""}|${JSON.stringify(options)}`;
  let format = formats.get(key);
  if (!format) {
    format = new Intl.DateTimeFormat(locale, { ...options, calendar: "gregory", timeZone: "UTC" });
    if (formats.size < 100) formats.set(key, format);
  }
  return format;
}

/** Twelve names, January first, as the locale writes a month that stands alone. */
export function monthNames(
  locale: string | undefined = contextLocale(),
  style: NameStyle = "long",
): string[] {
  const format = formatOf(locale, { month: style });
  return Array.from({ length: 12 }, (_, month) => format.format(Date.UTC(2021, month, 1)));
}

/** Seven names in the order of a grid's columns. `weekStart` is an ISO weekday. */
export function weekdayNames(
  locale: string | undefined = contextLocale(),
  style: NameStyle = "long",
  weekStart: number = firstDayOfWeek(locale),
): string[] {
  const format = formatOf(locale, { weekday: style });
  // 1 February 2021 was a Monday.
  return Array.from({ length: 7 }, (_, index) =>
    format.format(Date.UTC(2021, 1, 1 + ((weekStart - 1 + index) % 7))),
  );
}
