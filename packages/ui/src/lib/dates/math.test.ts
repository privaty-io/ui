import { afterEach, describe, expect, it, vi } from "vitest";
import { calendarMonth } from "./grid.js";
import {
  addDays,
  addMonths,
  addMonthsToDate,
  clampDate,
  compareDates,
  daysInMonth,
  isDateInRange,
  monthOf,
  monthRange,
  normalizeRange,
  today,
  weekOf,
  weekRange,
  weekday,
} from "./math.js";

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe("date math", () => {
  it("adds days and months across months, years and leap days", () => {
    expect(addDays("2026-02-28", 1)).toBe("2026-03-01");
    expect(addDays("2024-02-28", 1)).toBe("2024-02-29");
    expect(addDays("2026-01-01", -1)).toBe("2025-12-31");
    expect(addDays("2026-03-07", 365)).toBe("2027-03-07");
    expect(addMonths(2026, 11, 3)).toEqual({ year: 2027, month: 2 });
    expect(addMonths(2026, 1, -1)).toEqual({ year: 2025, month: 12 });
    expect(addMonths(2026, 5, -17)).toEqual({ year: 2024, month: 12 });
    expect([daysInMonth(2026, 2), daysInMonth(2024, 2), daysInMonth(2026, 4)]).toEqual([
      28, 29, 30,
    ]);
  });

  it("keeps the day when a month is added, or takes the month's last", () => {
    expect(addMonthsToDate("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonthsToDate("2024-01-31", 1)).toBe("2024-02-29");
    expect(addMonthsToDate("2026-03-31", -1)).toBe("2026-02-28");
    expect(addMonthsToDate("2026-03-15", 12)).toBe("2027-03-15");
  });

  it("names the weekday, the week and the month of a date, and the days of each", () => {
    // 7 March 2026 is a Saturday.
    expect(weekday("2026-03-07")).toBe(6);
    expect([weekday("2026-03-02"), weekday("2026-03-08")]).toEqual([1, 7]);
    expect(weekOf("2026-03-07")).toBe("2026-W10");
    expect(weekOf("2027-01-01")).toBe("2026-W53");
    expect(monthOf("2026-03-07")).toBe("2026-03");
    expect(weekRange("2026-W10")).toEqual({ start: "2026-03-02", end: "2026-03-08" });
    expect(weekRange("2026-W01")).toEqual({ start: "2025-12-29", end: "2026-01-04" });
    expect(monthRange("2024-02")).toEqual({ start: "2024-02-01", end: "2024-02-29" });
  });
});

describe("comparing dates and keeping them in bounds", () => {
  it("compares, clamps and ranges", () => {
    expect([
      compareDates("2026-03-07", "2026-03-08"),
      compareDates("2026-03-07", "2026-03-07"),
      compareDates("2027-01-01", "2026-12-31"),
    ]).toEqual([-1, 0, 1]);
    expect(clampDate("2026-03-07", "2026-03-10", "2026-03-20")).toBe("2026-03-10");
    expect(clampDate("2026-03-27", "2026-03-10", "2026-03-20")).toBe("2026-03-20");
    expect(clampDate("2026-03-15", undefined, null)).toBe("2026-03-15");
    const range = { start: "2026-03-03", end: "2026-03-07" };
    expect(["2026-03-03", "2026-03-07", "2026-03-08"].map((d) => isDateInRange(d, range))).toEqual([
      true,
      true,
      false,
    ]);
    expect(isDateInRange("2030-01-01", { start: "2026-03-03", end: null })).toBe(true);
    expect(isDateInRange("2020-01-01", { start: null, end: "2026-03-03" })).toBe(true);
    expect(normalizeRange({ start: "2026-03-07", end: "2026-03-03" })).toEqual(range);
    expect(normalizeRange({ start: "2026-03-07", end: null })).toEqual({
      start: "2026-03-07",
      end: null,
    });
  });

  it("gives nothing for what it cannot read, or what lies outside the years it knows", () => {
    expect([
      addDays("soon", 1),
      addMonthsToDate("2026-02-30", 1),
      weekOf(""),
      monthOf("x"),
    ]).toEqual(["", "", "", ""]);
    expect(weekday("2026-02-30")).toBeNaN();
    expect(weekRange("2025-W53")).toEqual({ start: "", end: "" });
    expect([addDays("9999-12-31", 1), addDays("0100-01-01", -1)]).toEqual(["", ""]);
  });
});

const answers = (): unknown => [
  addDays("2026-03-28", 2),
  addMonthsToDate("2026-10-31", 1),
  weekOf("2026-03-29"),
  weekday("2026-10-25"),
  weekRange("2026-W44"),
  calendarMonth(2026, 3).weeks.map((week) => [week.iso, week.days[0]?.iso]),
];

describe("the clock and the time zone", () => {
  it("reads today in the machine's zone, or in the one that is named", () => {
    vi.useFakeTimers();
    // Late on 7 March in UTC is already 8 March in Kiritimati, and still 7 March in Honolulu.
    vi.setSystemTime(new Date("2026-03-07T22:30:00Z"));
    expect(today("Pacific/Kiritimati")).toBe("2026-03-08");
    expect(today("Pacific/Honolulu")).toBe("2026-03-07");
    expect(today()).toMatch(/^2026-03-0[78]$/u);
  });

  it("changes no other answer with the machine's time zone", () => {
    vi.stubEnv("TZ", "Pacific/Kiritimati");
    const east = answers();
    vi.stubEnv("TZ", "America/Anchorage");
    expect(new Date(2026, 2, 29).getTimezoneOffset()).toBeGreaterThan(0);
    expect(answers()).toEqual(east);
  });
});
