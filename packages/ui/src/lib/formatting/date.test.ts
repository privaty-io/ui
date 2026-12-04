import { describe, expect, it } from "vitest";
import { written } from "./date.fixture.js";
import {
  formatDate,
  formatDateRange,
  formatDateTime,
  formatMonth,
  formatTime,
  formatWeek,
} from "./date.js";
import {
  dateSegments,
  dayPeriods,
  kindsOf,
  localeHourCycle,
  monthSegments,
  segmentLimits,
  timeSegments,
  weekSegments,
} from "./segments.js";

const spaces = /[\u00A0\u202F]/gu;
const plain = (text: string): string => text.replaceAll(spaces, " ");
const layout = (parts: ReturnType<typeof dateSegments>): string =>
  parts.map((part) => (part.kind === "literal" ? part.text : `{${part.kind}}`)).join("");

describe("dates and times as text", () => {
  it.for(written)(
    "writes %s the way the table says, which a browser is held to",
    ([, write, text]) => {
      expect(write()).toBe(text);
    },
  );

  it("honors the hour cycle that is asked for", () => {
    expect(formatTime("14:30", { locale: "en-US", hourCycle: 24 })).toBe("14:30");
    expect(plain(formatTime("14:30", { locale: "en-GB", hourCycle: 12 }))).toBe("2:30 pm");
    expect(plain(formatTime("00:05", { locale: "en-US" }))).toBe("12:05 AM");
  });

  it("writes a week by the label, and a range with what its ends share written once", () => {
    expect(formatWeek("2026-W12")).toBe("Week 12, 2026");
    expect(
      formatWeek("2026-W12", { label: (week, year) => `uge ${String(week)}, ${String(year)}` }),
    ).toBe("uge 12, 2026");
    const range = plain(formatDateRange("2026-03-03", "2026-03-07", { locale: "en-US" }));
    expect(range.replaceAll(/\s*\u2013\s*/gu, "-")).toBe("Mar 3-7, 2026");
  });

  it("shows the same date whatever the time zone of the machine", () => {
    const zoned = new Intl.DateTimeFormat("en-US", { timeZone: "Pacific/Kiritimati" });
    expect(zoned.format(Date.UTC(2026, 2, 7, 23))).toBe("3/8/2026");
    expect(formatDate("2026-03-07", { locale: "en-US" })).toBe("3/7/2026");
  });

  it.for([
    ["a date", formatDate("2026-02-30"), formatDate(null), formatDate("")],
    ["a time", formatTime("25:00"), formatTime(null), formatTime("noon")],
    ["a date-time", formatDateTime("2026-03-07"), formatDateTime(null), formatDateTime("x")],
    ["a month", formatMonth("2026-13"), formatMonth(null), formatMonth("")],
    ["a week", formatWeek("2025-W53"), formatWeek(null), formatWeek("")],
    ["a range", formatDateRange("2026-03-03", null), formatDateRange(null, null), ""],
  ] as const)("writes %s that is empty or malformed as nothing", ([, ...texts]) => {
    expect(texts).toEqual(["", "", ""]);
  });
});

describe("the segments of a format", () => {
  it.for([
    ["da", "{day}.{month}.{year}"],
    ["en-US", "{month}/{day}/{year}"],
    ["en-GB", "{day}/{month}/{year}"],
    ["de", "{day}.{month}.{year}"],
    ["sv", "{year}-{month}-{day}"],
    ["ja", "{year}/{month}/{day}"],
  ] as const)("orders and separates a date as %s does", ([locale, expected]) => {
    expect(layout(dateSegments(locale))).toBe(expected);
  });

  it("orders month and year, and a time with its hour cycle", () => {
    expect(layout(monthSegments("en-US"))).toBe("{month}/{year}");
    expect(layout(monthSegments("sv"))).toBe("{year}-{month}");
    expect(plain(layout(timeSegments({ locale: "en-US" })))).toBe("{hour}:{minute} {dayPeriod}");
    expect(layout(timeSegments({ locale: "en-GB" }))).toBe("{hour}:{minute}");
    expect(layout(timeSegments({ locale: "da", granularity: "second" }))).toBe(
      "{hour}.{minute}.{second}",
    );
    expect(kindsOf(timeSegments({ locale: "ja" }))).toEqual(["hour", "minute"]);
    expect(kindsOf(timeSegments({ locale: "ko" }))).toEqual(["dayPeriod", "hour", "minute"]);
  });

  it("takes the hour cycle from the locale, and from the override", () => {
    expect(["da", "en-US", "en-GB", "de", "ja"].map((locale) => localeHourCycle(locale))).toEqual([
      24, 12, 24, 24, 24,
    ]);
    expect(kindsOf(timeSegments({ locale: "da", hourCycle: 12 }))).toContain("dayPeriod");
    expect(kindsOf(timeSegments({ locale: "en-US", hourCycle: 24 }))).toEqual(["hour", "minute"]);
    expect(dayPeriods("en-US")).toEqual(["AM", "PM"]);
    expect(dayPeriods("ja")).toEqual(["午前", "午後"]);
  });

  it("lays a week out by its pattern, in either order", () => {
    expect(layout(weekSegments("Week {week}, {year}"))).toBe("Week {week}, {year}");
    expect(kindsOf(weekSegments("{year} v. {week}"))).toEqual(["year", "week"]);
    expect(kindsOf(weekSegments("Uge"))).toEqual(["week", "year"]);
  });

  it("says how far each segment runs and how many digits fill it", () => {
    expect(segmentLimits("day")).toEqual({ min: 1, max: 31, digits: 2 });
    expect(segmentLimits("year")).toEqual({ min: 1, max: 9999, digits: 4 });
    expect(segmentLimits("hour")).toEqual({ min: 0, max: 23, digits: 2 });
    expect(segmentLimits("hour", 12)).toEqual({ min: 1, max: 12, digits: 2 });
    expect(segmentLimits("dayPeriod").digits).toBe(0);
  });
});
