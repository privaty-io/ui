import { describe, expect, it, vi } from "vitest";
import { calendarMonth } from "./grid.js";
import { firstDayOfWeek, monthNames, weekdayNames } from "./locale.js";

describe("calendarMonth", () => {
  it("gives a month as rows of seven days, with the days of its neighbours around it", () => {
    const march = calendarMonth(2026, 3);
    expect([march.year, march.month, march.iso]).toEqual([2026, 3, "2026-03"]);
    // 1 March 2026 is a Sunday: the first row starts on 23 February.
    expect(march.weeks.map((week) => week.days[0]?.iso)).toEqual([
      "2026-02-23",
      "2026-03-02",
      "2026-03-09",
      "2026-03-16",
      "2026-03-23",
      "2026-03-30",
    ]);
    expect(march.weeks.every((week) => week.days.length === 7)).toBe(true);
    expect(march.weeks.map((week) => week.iso)).toEqual([
      "2026-W09",
      "2026-W10",
      "2026-W11",
      "2026-W12",
      "2026-W13",
      "2026-W14",
    ]);
    const first = march.weeks[0]?.days ?? [];
    expect(first.map((day) => day.outside)).toEqual([true, true, true, true, true, true, false]);
    expect(first.at(-1)).toMatchObject({ iso: "2026-03-01", day: 1, month: 3, weekday: 7 });
  });

  it.for([1, 2, 3, 4, 5, 6, 7])(
    "has four to six rows as the month needs, and six when asked, with weeks from day %i",
    (start) => {
      const counts = new Set<number>();
      for (let month = 1; month <= 12 * 12; month += 1) {
        const year = 2015 + Math.floor((month - 1) / 12);
        const index = ((month - 1) % 12) + 1;
        const natural = calendarMonth(year, index, { firstDayOfWeek: start });
        counts.add(natural.weeks.length);
        const inside = natural.weeks.flatMap((week) => week.days).filter((day) => !day.outside);
        expect(inside.map((day) => day.day)).toEqual(inside.map((_, at) => at + 1));
        expect(natural.weeks[0]?.days[0]?.weekday).toBe(start);
        expect(
          calendarMonth(year, index, { firstDayOfWeek: start, fixedWeeks: true }).weeks,
        ).toHaveLength(6);
      }
      expect([...counts].toSorted((a, b) => a - b)).toEqual([4, 5, 6]);
    },
  );
});

describe("the weeks and the bounds of a calendar month", () => {
  it("numbers a row by its Thursday, whatever day the rows start on", () => {
    // Rows from Sunday: the one from 28 December 2025 has 1 January 2026 as its Thursday.
    const january = calendarMonth(2026, 1, { firstDayOfWeek: 7 });
    expect(january.weeks[0]?.days[0]?.iso).toBe("2025-12-28");
    expect(january.weeks[0]).toMatchObject({ week: 1, weekYear: 2026, iso: "2026-W01" });
    expect(january.weeks[1]).toMatchObject({ week: 2, weekYear: 2026 });
  });

  it("marks today, and what the bounds and the function rule out", () => {
    const asked: string[] = [];
    const month = calendarMonth(2026, 3, {
      today: "2026-03-07",
      min: "2026-03-05",
      max: "2026-03-20",
      isDateDisabled: (date) => {
        asked.push(date);
        return date === "2026-03-10";
      },
    });
    const days = month.weeks.flatMap((week) => week.days);
    expect(days.filter((day) => day.today).map((day) => day.iso)).toEqual(["2026-03-07"]);
    const open = days.filter((day) => !day.disabled).map((day) => day.iso);
    expect(open.at(0)).toBe("2026-03-05");
    expect(open.at(-1)).toBe("2026-03-20");
    expect(open).not.toContain("2026-03-10");
    expect(open).toHaveLength(15);
    // The function is asked after the bounds: only about the dates inside them.
    expect(asked).toHaveLength(16);
  });
});

describe("what a locale says about a calendar", () => {
  it("starts the week on Monday in Danish and on Sunday in American English", () => {
    expect(firstDayOfWeek("da")).toBe(1);
    expect(firstDayOfWeek("en-US")).toBe(7);
    expect(firstDayOfWeek("not a locale")).toBe(1);
  });

  it("starts the week on Monday where the platform has no week information", () => {
    const prototype = Intl.Locale.prototype as unknown as { getWeekInfo: () => unknown };
    const asked = vi.spyOn(prototype, "getWeekInfo").mockReturnValue({});
    expect(firstDayOfWeek("en-US")).toBe(1);
    asked.mockRestore();
  });

  it("names the months, January first, and the weekdays in the order of the columns", () => {
    expect(monthNames("en-US").slice(0, 3)).toEqual(["January", "February", "March"]);
    expect(monthNames("da", "short")).toHaveLength(12);
    expect(monthNames("da").at(2)).toBe("marts");
    expect(weekdayNames("en-US", "long", 1)).toEqual([
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
      "Sunday",
    ]);
    expect(weekdayNames("en-US", "short").at(0)).toBe("Sun");
    expect(weekdayNames("da", "narrow", 7)).toHaveLength(7);
  });
});
