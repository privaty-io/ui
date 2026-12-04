import { describe, expect, it } from "vitest";
import {
  expandYear,
  parseDateText,
  parseMonthText,
  parseRangeText,
  parseTimeText,
  parseWeekText,
} from "./paste.js";

const today = "2026-12-04";

describe("pasted dates", () => {
  it.for([
    ["2026-03-07", "en-US", "2026-03-07"],
    ["2026-03-07T14:30", "da", "2026-03-07"],
    ["3/7/2026", "en-US", "2026-03-07"],
    ["7/3/2026", "en-GB", "2026-03-07"],
    ["07.03.2026", "da", "2026-03-07"],
    [" 7. 3. 2026 ", "de", "2026-03-07"],
    ["2026/3/7", "ja", "2026-03-07"],
    ["07032026", "da", "2026-03-07"],
    ["7-3-26", "da", "2026-03-07"],
    ["7.3.47", "da", "1947-03-07"],
  ] as const)("reads %j in %s", ([text, locale, expected]) => {
    expect(parseDateText(text, { locale, today })).toBe(expected);
  });

  it.for(["tomorrow", "31/2/2026", "7/3", "1/2/3/4", "", "2026-13-01", "7.3.20266"])(
    "reads %j as nothing",
    (text) => {
      expect(parseDateText(text, { locale: "da", today })).toBeNull();
    },
  );

  it("reads a year of two digits into the hundred years that end twenty years from today", () => {
    expect([46, 47, 0, 99, 26, 7].map((year) => expandYear(year, today))).toEqual([
      2046, 1947, 2000, 1999, 2026, 2007,
    ]);
    expect(expandYear(1987, today)).toBe(1987);
  });
});

describe("pasted months, weeks and times", () => {
  it("reads a month as an ISO month, from a date, and in the locale's order", () => {
    expect(parseMonthText("2026-03", { locale: "en-US" })).toBe("2026-03");
    expect(parseMonthText("2026-03-07", { locale: "en-US" })).toBe("2026-03");
    expect(parseMonthText("2026-03-07T10:00", { locale: "en-US" })).toBe("2026-03");
    expect(parseMonthText("3/2026", { locale: "en-US" })).toBe("2026-03");
    expect(parseMonthText("2026-3", { locale: "sv" })).toBe("2026-03");
    expect(parseMonthText("13/2026", { locale: "en-US" })).toBeNull();
    expect(parseMonthText("March", { locale: "en-US" })).toBeNull();
  });

  it("reads a week as an ISO week, from a date, and in the order of the pattern", () => {
    expect(parseWeekText("2026-W10", ["week", "year"])).toBe("2026-W10");
    expect(parseWeekText("2027-01-01", ["week", "year"])).toBe("2026-W53");
    expect(parseWeekText("2026-03-07T08:00", ["week", "year"])).toBe("2026-W10");
    expect(parseWeekText("Week 10, 2026", ["week", "year"])).toBe("2026-W10");
    expect(parseWeekText("2026 v. 10", ["year", "week"])).toBe("2026-W10");
    expect(parseWeekText("Week 53, 2025", ["week", "year"])).toBeNull();
    expect(parseWeekText("next week", ["week", "year"])).toBeNull();
  });

  it.for([
    ["14:30", "da", undefined, "14:30"],
    ["14:30:15", "da", undefined, "14:30"],
    ["14:30:15", "da", "second", "14:30:15"],
    ["14:30", "da", "second", "14:30:00"],
    ["2026-03-07T09:05", "da", undefined, "09:05"],
    ["14.30", "da", undefined, "14:30"],
    ["2:30 PM", "en-US", undefined, "14:30"],
    ["2:30\u202FPM", "en-US", undefined, "14:30"],
    ["12:05 am", "en-US", undefined, "00:05"],
    ["12:05 p.m.", "en-US", undefined, "12:05"],
    ["午後2:30", "ja", undefined, "14:30"],
    ["9:5", "da", undefined, "09:05"],
  ] as const)("reads the time %j in %s", ([text, locale, granularity, expected]) => {
    expect(parseTimeText(text, { locale, granularity })).toBe(expected);
  });

  it.for(["25:00", "14:75", "noon", "13:00 PM", "1430", "14:30:75", ""])(
    "reads the time %j as nothing",
    (text) => {
      expect(parseTimeText(text, { locale: "en-US", granularity: "second" })).toBeNull();
    },
  );
});

describe("pasted ranges", () => {
  it.for([
    ["2026-03-03/2026-03-07", "en-US"],
    ["2026-03-03T10:00/2026-03-07T12:00", "en-US"],
    ["3/3/2026 \u2013 3/7/2026", "en-US"],
    ["3/3/2026 - 3/7/2026", "en-US"],
    ["03.03.2026-07.03.2026", "da"],
    ["3.3.2026 to 7.3.2026", "da"],
    ["2026-03-03 - 2026-03-07", "sv"],
  ] as const)("reads %j as two dates", ([text, locale]) => {
    expect(parseRangeText(text, { locale, today })).toEqual({
      start: "2026-03-03",
      end: "2026-03-07",
    });
  });

  it("reads one date as one, and anything else as nothing", () => {
    expect(parseRangeText("2026-03-03", { locale: "da" })).toEqual({
      start: "2026-03-03",
      end: undefined,
    });
    expect(parseRangeText("3.3.2026", { locale: "da" })?.start).toBe("2026-03-03");
    expect(parseRangeText("March", { locale: "da" })).toBeNull();
    expect(parseRangeText("3.3.2026 - 31.2.2026", { locale: "da" })).toBeNull();
  });
});
