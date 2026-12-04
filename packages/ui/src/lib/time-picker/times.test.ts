import { describe, expect, it } from "vitest";
import { nearestTime, timeNow, timesBetween } from "./times.js";

describe("the times of a list", () => {
  it("cover the day every half hour when nothing says otherwise", () => {
    const times = timesBetween();
    expect([times.length, times.at(0), times.at(1), times.at(-1)]).toEqual([
      48,
      "00:00",
      "00:30",
      "23:30",
    ]);
  });

  it.for([
    [{ min: "08:00", max: "11:00", step: 60 }, ["08:00", "09:00", "10:00", "11:00"]],
    // Counted from `min`, and never past `max`.
    [{ min: "08:15", max: "10:00" }, ["08:15", "08:45", "09:15", "09:45"]],
    // A `max` before `min` is on the next day.
    [{ min: "22:30", max: "01:00", step: 60 }, ["22:30", "23:30", "00:30"]],
    [{ min: "09:00", max: "09:30", seconds: true }, ["09:00:00", "09:30:00"]],
    [{ min: "23:00", step: 45 }, ["23:00", "23:45"]],
    [{ min: "12:00", max: "12:00" }, ["12:00"]],
  ] as const)("from %j are %j", ([options, times]) => {
    expect(timesBetween(options)).toEqual(times);
  });

  it.for([0, -5, Number.NaN, 0.5])("take a step of %s for half an hour", (step) => {
    expect(timesBetween({ step }).length).toBe(48);
  });

  it("are as many as the day has minutes at a step of one", () => {
    expect(timesBetween({ step: 1.9 }).length).toBe(1440);
  });
});

describe("the time nearest to one", () => {
  const times = ["00:00", "09:00", "09:30", "10:00"];

  it.for([
    ["09:10", 1],
    ["09:20:59", 2],
    ["14:00", 3],
    // Round the clock: ten to midnight is nearer midnight than ten in the morning.
    ["23:50", 0],
    [null, -1],
    ["soon", -1],
  ] as const)("to %s is at %i", ([time, index]) => {
    expect(nearestTime(times, time)).toBe(index);
  });

  it("is none in a list of none", () => {
    expect(nearestTime([], "09:00")).toBe(-1);
  });

  it("reads the clock of this machine", () => {
    expect(timeNow(new Date(2026, 2, 18, 7, 5))).toBe("07:05");
  });
});
