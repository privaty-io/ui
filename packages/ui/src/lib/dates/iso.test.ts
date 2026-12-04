import { describe, expect, it } from "vitest";
import {
  formatIsoDate,
  formatIsoDateTime,
  formatIsoMonth,
  formatIsoTime,
  formatIsoWeek,
  isoWeek,
  parseIsoDate,
  parseIsoDateTime,
  parseIsoMonth,
  parseIsoTime,
  parseIsoWeek,
  weeksInYear,
} from "./iso.js";

describe("the ISO parsers and formatters", () => {
  it("round-trip a date, a month, a week, a time and a date-time", () => {
    const date = parseIsoDate("2026-03-07");
    expect(date).toEqual({ year: 2026, month: 3, day: 7 });
    expect(formatIsoDate(2026, 3, 7)).toBe("2026-03-07");
    expect(parseIsoMonth(formatIsoMonth(2026, 3))).toEqual({ year: 2026, month: 3 });
    expect(parseIsoWeek(formatIsoWeek(2026, 10))).toEqual({ weekYear: 2026, week: 10 });
    expect(parseIsoTime(formatIsoTime(14, 30))).toEqual({ hour: 14, minute: 30, second: 0 });
    expect(formatIsoTime(4, 5, 6)).toBe("04:05:06");
    expect(parseIsoTime("04:05:06")).toEqual({ hour: 4, minute: 5, second: 6 });
    expect(parseIsoDateTime(formatIsoDateTime("2026-03-07", "14:30"))).toEqual({
      date: "2026-03-07",
      time: "14:30",
    });
    expect(formatIsoDate(987, 1, 2)).toBe("0987-01-02");
  });

  it.for([
    "2026-02-30",
    "2025-02-29",
    "2026-13-01",
    "2026-00-10",
    "2026-3-7",
    "26-03-07",
    "0099-01-01",
    "2026-03-07T10:00",
    " 2026-03-07",
    "",
    null,
    undefined,
  ])("read %j as no date", (value) => {
    expect(parseIsoDate(value)).toBeNull();
  });
});

describe("ISO values that cannot be read", () => {
  it("read what is malformed or does not exist as nothing, and never throw", () => {
    expect(parseIsoDate("2024-02-29")).not.toBeNull();
    expect([parseIsoMonth("2026-13"), parseIsoMonth("2026-3"), parseIsoMonth("0050-01")]).toEqual([
      null,
      null,
      null,
    ]);
    // 2026 has 53 weeks and 2025 has 52.
    expect(parseIsoWeek("2026-W53")).toEqual({ weekYear: 2026, week: 53 });
    expect([parseIsoWeek("2025-W53"), parseIsoWeek("2026-W00"), parseIsoWeek("2026-10")]).toEqual([
      null,
      null,
      null,
    ]);
    expect([parseIsoTime("24:00"), parseIsoTime("12:60"), parseIsoTime("1:30")]).toEqual([
      null,
      null,
      null,
    ]);
    expect(parseIsoTime("12:30:60")).toBeNull();
    expect([parseIsoDateTime("2026-03-07 14:30"), parseIsoDateTime("2026-02-30T14:30")]).toEqual([
      null,
      null,
    ]);
    expect(parseIsoDateTime("2026-03-07T14:30:15")?.time).toBe("14:30:15");
  });
});

// Another way to the same answer, by the clock of UTC, to check the week numbers against.
function referenceWeek(year: number, month: number, day: number): [number, number] {
  const date = new Date(Date.UTC(year, month - 1, day));
  const weekday = date.getUTCDay() === 0 ? 7 : date.getUTCDay();
  date.setUTCDate(date.getUTCDate() + 4 - weekday);
  const weekYear = date.getUTCFullYear();
  const start = Date.UTC(weekYear, 0, 1);
  return [weekYear, Math.ceil(((date.getTime() - start) / 86_400_000 + 1) / 7)];
}

describe("ISO weeks", () => {
  it("are right around every new year from 2020 to 2035", () => {
    const wrong: string[] = [];
    for (let year = 2020; year <= 2035; year += 1) {
      for (const [month, day] of [...days(12, 22, 31), ...days(1, 1, 10)]) {
        const ours = isoWeek(year, month, day);
        const [weekYear, week] = referenceWeek(year, month, day);
        if (ours.weekYear !== weekYear || ours.week !== week) {
          wrong.push(`${String(year)}-${String(month)}-${String(day)}`);
        }
      }
    }
    expect(wrong).toEqual([]);
    expect(isoWeek(2027, 1, 1)).toEqual({ weekYear: 2026, week: 53 });
    expect(isoWeek(2024, 12, 30)).toEqual({ weekYear: 2025, week: 1 });
  });

  it("number 53 in the long years and 52 in the others", () => {
    const long = Array.from({ length: 16 }, (_, index) => 2020 + index).filter(
      (year) => weeksInYear(year) === 53,
    );
    expect(long).toEqual([2020, 2026, 2032]);
  });
});

function days(month: number, from: number, to: number): [number, number][] {
  return Array.from({ length: to - from + 1 }, (_, index) => [month, from + index]);
}
