import { describe, expect, it } from "vitest";
import { pickRange, rangeFlags, rangeOf } from "./selection.js";
import {
  boundsOf,
  clampUnit,
  clampView,
  intoView,
  moveBy,
  outOfBounds,
  panelsOf,
  reveal,
  shows,
  unitValue,
  valueStart,
  type CalendarMode,
} from "./units.js";

const from = (mode: CalendarMode, active: string, view = active.slice(0, 7)) => ({
  mode,
  active,
  view,
  firstDayOfWeek: 1,
});

describe("the units of a calendar", () => {
  it("reads a value and its bounds as dates, in the format of the mode", () => {
    expect(valueStart("date", "2026-03-07")).toBe("2026-03-07");
    expect(valueStart("week", "2026-W10")).toBe("2026-03-02");
    expect(valueStart("month", "2026-03")).toBe("2026-03-01");
    expect([valueStart("week", "2026-03-07"), valueStart("date", null)]).toEqual([null, null]);
    expect(unitValue("week", "2026-03-07")).toBe("2026-W10");
    expect(unitValue("month", "2026-03-07")).toBe("2026-03");
    expect(boundsOf("week", "2026-W10", "2026-W12")).toMatchObject({
      min: "2026-03-02",
      max: "2026-03-22",
    });
    expect(boundsOf("month", "2026-03", "next")).toEqual({
      min: "2026-03-01",
      max: undefined,
      malformed: ["max"],
    });
  });

  it("keeps a unit inside the bounds, and knows the ones that are outside", () => {
    const bounds = boundsOf("date", "2026-03-10", "2026-03-20");
    expect(clampUnit("date", "2026-03-01", bounds)).toBe("2026-03-10");
    expect(clampUnit("week", "2026-04-30", boundsOf("week", undefined, "2026-W12"))).toBe(
      "2026-03-16",
    );
    expect(outOfBounds("date", "2026-03-09", bounds)).toBe(true);
    expect(outOfBounds("week", "2026-03-09", bounds)).toBe(false);
    expect(outOfBounds("month", "2026-04-01", bounds)).toBe(true);
    expect(clampView("2026-01", bounds)).toBe("2026-03");
  });

  it("says what a view shows, and moves it no further than it must", () => {
    expect(shows("date", "2026-03", 1, "2026-04-01")).toBe(false);
    expect(shows("date", "2026-03", 2, "2026-04-30")).toBe(true);
    expect(shows("week", "2026-03", 1, "2026-02-23")).toBe(true);
    expect(shows("week", "2026-03", 1, "2026-04-06")).toBe(false);
    expect(shows("month", "2026-03", 1, "2026-12-01")).toBe(true);
    expect(reveal("date", "2026-03", 2, "2026-06-10")).toBe("2026-05");
    expect(reveal("date", "2026-03", 2, "2026-01-10")).toBe("2026-01");
    expect(reveal("date", "2026-03", 2, "2026-04-10")).toBe("2026-03");
    expect([panelsOf("range", 2), panelsOf("week", 2), panelsOf("month", 2)]).toEqual([2, 1, 1]);
  });

  it("gives a view the same day, week or month in place of one it does not show", () => {
    expect(intoView("date", "2026-02", 1, "2026-03-31")).toBe("2026-02-28");
    expect(intoView("date", "2026-03", 2, "2026-04-30")).toBe("2026-04-30");
    expect(intoView("week", "2026-05", 1, "2026-03-09")).toBe("2026-05-04");
    expect(intoView("month", "2027-01", 1, "2026-03-01")).toBe("2027-03-01");
  });
});

describe("where a key leads", () => {
  it.for([
    ["ArrowLeft", "2026-02-28"],
    ["ArrowRight", "2026-03-02"],
    ["ArrowUp", "2026-02-22"],
    ["ArrowDown", "2026-03-08"],
    ["Home", "2026-02-23"],
    ["End", "2026-03-01"],
    ["PageUp", "2026-02-01"],
    ["PageDown", "2026-04-01"],
  ] as const)("%s from the first of March, a Sunday", ([key, expected]) => {
    expect(moveBy(key, from("date", "2026-03-01"))?.date).toBe(expected);
  });

  it("turns the horizontal arrows around where text runs from the right", () => {
    expect(moveBy("ArrowLeft", { ...from("date", "2026-03-01"), rtl: true })?.date).toBe(
      "2026-03-02",
    );
  });

  it("goes a year with Shift, lands on the last day of a short month, and starts rows anywhere", () => {
    const shifted = { ...from("date", "2024-02-29"), shiftKey: true };
    expect(moveBy("PageDown", shifted)?.date).toBe("2025-02-28");
    expect(moveBy("PageDown", from("date", "2026-01-31"))?.date).toBe("2026-02-28");
    expect(moveBy("Home", { ...from("date", "2026-03-04"), firstDayOfWeek: 7 })?.date).toBe(
      "2026-03-01",
    );
    expect(moveBy("a", from("date", "2026-03-04"))).toBeNull();
  });

  it("moves a week by rows, to the ends of the month on display, and by months", () => {
    expect(moveBy("ArrowDown", from("week", "2026-03-02"))?.date).toBe("2026-03-09");
    expect(moveBy("ArrowLeft", from("week", "2026-03-02"))).toBeNull();
    expect(moveBy("Home", from("week", "2026-03-16"))?.date).toBe("2026-03-01");
    expect(moveBy("End", from("week", "2026-03-16"))?.date).toBe("2026-03-31");
    // The week of 23 February is the first row of March: a month on is April, not March.
    expect(moveBy("PageDown", from("week", "2026-02-23", "2026-03"))).toEqual({
      date: "2026-04-01",
      view: "2026-04",
    });
  });

  it("moves a month by one, by a row of three, to the ends of the year, and by years", () => {
    expect(moveBy("ArrowRight", from("month", "2026-12-01"))?.date).toBe("2027-01-01");
    expect(moveBy("ArrowUp", from("month", "2026-02-01"))?.date).toBe("2025-11-01");
    expect(moveBy("End", from("month", "2026-02-01"))?.date).toBe("2026-12-01");
    expect(moveBy("PageUp", from("month", "2026-02-01"))?.date).toBe("2025-02-01");
  });
});

describe("a range and its picks", () => {
  it("starts with the first pick and is completed by the second, the earlier date first", () => {
    const first = pickRange(rangeOf(null), "2026-03-07");
    expect(first).toEqual({ start: "2026-03-07", end: null });
    expect(pickRange(first, "2026-03-09")).toEqual({ start: "2026-03-07", end: "2026-03-09" });
    expect(pickRange(first, "2026-03-03")).toEqual({ start: "2026-03-03", end: "2026-03-07" });
    expect(pickRange(first, "2026-03-07")).toEqual({ start: "2026-03-07", end: "2026-03-07" });
    expect(pickRange({ start: null, end: "2026-03-07" }, "2026-03-09")).toEqual({
      start: "2026-03-07",
      end: "2026-03-09",
    });
    expect(pickRange({ start: "2026-03-03", end: "2026-03-07" }, "2026-03-20")).toEqual({
      start: "2026-03-20",
      end: null,
    });
  });

  it("says what each day is to the range, and to the one the next pick would make", () => {
    const whole = { start: "2026-03-03", end: "2026-03-07" };
    expect(rangeFlags("2026-03-03", whole, null)).toMatchObject({
      selected: true,
      rangeStart: true,
    });
    expect(rangeFlags("2026-03-05", whole, "2026-03-20")).toMatchObject({
      selected: true,
      inRange: true,
      preview: false,
    });
    expect(rangeFlags("2026-03-08", whole, null).selected).toBe(false);
    const open = { start: "2026-03-07", end: null };
    expect(rangeFlags("2026-03-05", open, "2026-03-03")).toMatchObject({
      selected: false,
      preview: true,
    });
    expect(rangeFlags("2026-03-07", open, null)).toMatchObject({ selected: true, preview: false });
  });
});
