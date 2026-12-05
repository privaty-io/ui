import { describe, expect, it } from "vitest";
import { dateLabels } from "../config/date-labels.js";
import { kindsOf } from "../formatting/segments.js";
import { dateAdapter } from "./date-adapter.js";
import { described } from "./segment-edits.js";
import { timeAdapter, timeUnavailable } from "./time-adapter.js";

const dates = (locale: string, min?: string) =>
  dateAdapter({
    locale: () => locale,
    labels: () => dateLabels.dateInput,
    min: () => min,
    isDateDisabled: () => (date) => date === "2026-03-14",
  });

const times = (locale: string, hourCycle?: 12 | 24, granularity?: "second") =>
  timeAdapter({
    locale: () => locale,
    labels: () => dateLabels.timeInput,
    hourCycle: () => hourCycle,
    granularity: () => granularity,
    step: () => 15,
  });

describe("a date in segments", () => {
  it("is read into numbers and written back, in the order of the locale", () => {
    const adapter = dates("en-US");
    expect(kindsOf(adapter.layout())).toEqual(["month", "day", "year"]);
    expect(adapter.read("2026-03-07")).toEqual({ day: 7, month: 3, year: 2026 });
    expect(adapter.write({ day: 7, month: 3, year: 2026 })).toBe("2026-03-07");
    expect(adapter.read("March")).toEqual({});
    expect(adapter.write({ day: 7, month: 3 })).toBeNull();
    expect(adapter.write({ day: 7, month: 3, year: 26 })).toBeNull();
  });

  it("lowers a day its month does not have, and says the date it made", () => {
    const adapter = dates("en-GB");
    expect(adapter.fix?.({ day: 31, month: 4, year: 2026 })).toEqual({
      parts: { day: 30, month: 4, year: 2026 },
      said: "Changed to 30 April 2026",
    });
    expect(adapter.fix?.({ day: 29, month: 2, year: 2025 })?.parts.day).toBe(28);
    expect(adapter.fix?.({ day: 29, month: 2, year: 2024 })).toBeNull();
  });

  it("steps a day within its month, with February whole while the year is unknown", () => {
    const adapter = dates("en-GB");
    expect(adapter.range("day", {})).toEqual({ min: 1, max: 31 });
    expect(adapter.range("day", { month: 2 }).max).toBe(29);
    expect(adapter.range("day", { month: 2, year: 2025 }).max).toBe(28);
    expect(adapter.range("year", {})).toEqual({ min: 100, max: 9999 });
    expect([adapter.page("day"), adapter.page("month"), adapter.page("year")]).toEqual([7, 3, 10]);
    expect(adapter.spoken?.("month", { month: 3 })).toBe("March");
  });

  it("reports what its bounds rule out, and reads a year of two digits", () => {
    const adapter = dates("en-GB", "2026-03-10");
    expect(
      ["2026-03-09", "2026-03-10", "2026-03-14"].map((date) => adapter.unavailable(date)),
    ).toEqual([true, false, true]);
    expect(adapter.settle?.("year", 95)).toBe(1995);
    expect(adapter.settle?.("day", 7)).toBe(7);
    expect(adapter.paste("7/3/26")).toBe("2026-03-07");
  });
});

describe("a time in segments", () => {
  it.for([
    ["00:00", { hour: 12, minute: 0, second: 0, dayPeriod: 0 }],
    ["12:00", { hour: 12, minute: 0, second: 0, dayPeriod: 1 }],
    ["15:45", { hour: 3, minute: 45, second: 0, dayPeriod: 1 }],
    ["09:05", { hour: 9, minute: 5, second: 0, dayPeriod: 0 }],
  ] as const)("on twelve hours reads %s, and writes it back", ([value, parts]) => {
    const adapter = times("en-US");
    expect(kindsOf(adapter.layout())).toEqual(["hour", "minute", "dayPeriod"]);
    expect(adapter.read(value)).toEqual(parts);
    expect(adapter.write(parts)).toBe(value);
  });

  it("writes seconds only where they are shown, and nothing without a day period", () => {
    expect(times("en-GB").write({ hour: 9, minute: 5, second: 30 })).toBe("09:05");
    expect(times("en-GB", 24, "second").write({ hour: 9, minute: 5, second: 30 })).toBe("09:05:30");
    expect(times("en-GB", 24, "second").write({ hour: 9, minute: 5 })).toBeNull();
    expect(times("en-US").write({ hour: 9, minute: 5 })).toBeNull();
    expect(kindsOf(times("da", 24, "second").layout())).toEqual(["hour", "minute", "second"]);
  });

  it("knows the day period by its letter, and says the hour with it", () => {
    const adapter = times("en-US");
    expect(["a", "P", "x"].map((char) => adapter.letter?.("dayPeriod", char))).toEqual([
      0,
      1,
      undefined,
    ]);
    expect(adapter.letter?.("hour", "a")).toBeUndefined();
    expect(adapter.shown?.("dayPeriod", 1)).toBe("PM");
    expect(adapter.spoken?.("hour", { hour: 3, dayPeriod: 1 })).toBe("3 PM");
    expect(adapter.settle?.("hour", 0)).toBe(12);
    expect(times("en-GB").settle?.("hour", 0)).toBe(0);
    expect([adapter.step("minute"), adapter.step("hour"), adapter.page("hour")]).toEqual([
      15, 1, 3,
    ]);
  });

  it("is out of bounds outside a span, which may run over midnight", () => {
    expect(timeUnavailable("07:59", "08:00", "16:00")).toBe(true);
    expect(timeUnavailable("16:00", "08:00", "16:00")).toBe(false);
    expect(timeUnavailable("23:30", "22:00", "06:00")).toBe(false);
    expect(timeUnavailable("12:00", "22:00", "06:00")).toBe(true);
    expect(timeUnavailable("05:59:59", "22:00", "06:00")).toBe(false);
    expect(timeUnavailable("12:00")).toBe(false);
  });
});

describe("what a segment says its value is", () => {
  it("is the adapter's words, the number itself, the digits typed so far, or that it is empty", () => {
    const day = times("en-GB", 24);
    expect(described(day, "hour", { hour: 19, minute: 5 }, null).spoken).toBe("19");
    expect(described(day, "minute", { hour: 19 }, null).spoken).toBe(dateLabels.timeInput.empty);
    expect(described(day, "minute", { hour: 19 }, { kind: "minute", digits: "4" }).spoken).toBe(
      "4",
    );
    expect(described(times("en-US"), "hour", { hour: 3, dayPeriod: 1 }, null).spoken).toBe("3 PM");
    // On twelve hours with no day period yet, the hour is still a number that is said.
    expect(described(times("en-US"), "hour", { hour: 7 }, null).spoken).toBe("7");
    expect(described(dates("en-US"), "month", { month: 3 }, null).spoken).toBe("March");
    expect(described(dates("en-US"), "year", { year: 2026 }, null).spoken).toBe("2026");
  });
});
