import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { segmentedPage, type Changed } from "../segments/segmented.fixture.js";
import { pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { coarsePointer } from "../truncate/truncate.fixture.js";

afterEach(async () => {
  vi.restoreAllMocks();
  await pointerAway();
});

const twelve = { kind: "time", locale: "en-US" } as const;
const day = { kind: "time" } as const;

describe("TimeInput, on twelve hours", () => {
  it("has a segment for the day period, which is a spinbutton of two values", async () => {
    const page = await segmentedPage({ ...twelve, initial: "15:45" });
    expect(page.shown()).toMatch(/^03:45\sPM$/u);
    const period = page.segment("day-period");
    expect(
      ["role", "aria-valuemin", "aria-valuemax", "aria-valuenow", "aria-valuetext"].map((name) =>
        period.getAttribute(name),
      ),
    ).toEqual(["spinbutton", "0", "1", "1", "PM"]);
    expect([period.getAttribute("aria-label"), period.getAttribute("inputmode")]).toEqual([
      "AM/PM",
      "none",
    ]);
    const hour = page.segment("hour");
    expect([hour.getAttribute("aria-valuetext"), hour.getAttribute("aria-valuemax")]).toEqual([
      "3 PM",
      "12",
    ]);
    // A number says itself too. VoiceOver reads a percentage of the range otherwise.
    expect(page.segment("minute").getAttribute("aria-valuetext")).toBe("45");
    expect(hour.getAttribute("aria-labelledby")).toContain(`${hour.id} `);
  });

  it.for([
    ["0230p", "14:30"],
    ["230a", "02:30"],
    ["0000a", "00:00"],
    ["1200p", "12:00"],
    ["1159P", "23:59"],
    ["9 05 {ArrowUp}", null],
  ] as const)("reads %s as %s", async ([keys, value]) => {
    const page = await segmentedPage(twelve);
    await page.type(keys);
    // The last row: an empty day period starts from this hour's, whichever that is.
    if (value === null) expect(page.value()).toMatch(/^(09|21):05$/u);
    else expect(page.value()).toBe(value);
  });
});

describe("TimeInput, the day period", () => {
  it("shows midnight and noon as twelve, and switches the period without the hour", async () => {
    const page = await segmentedPage({ ...twelve, initial: "00:00" });
    expect(page.shown()).toMatch(/^12:00\sAM$/u);
    await page.type("{ArrowUp}", "day-period");
    expect([page.value(), page.focused()]).toEqual(["12:00", "day-period"]);
    await userEvent.keyboard("{ArrowDown}{ArrowLeft}{ArrowLeft}{ArrowUp}");
    expect(page.value()).toBe("01:00");
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    // Round the clock face, and still before noon.
    expect(page.value()).toBe("11:00");
  });

  it("switches the period for a tap, where a keyboard has no letters", async () => {
    coarsePointer();
    const page = await segmentedPage({ ...twelve, initial: "09:05" });
    await userEvent.click(page.segment("day-period"));
    expect(page.value()).toBe("21:05");
    await userEvent.click(page.segment("hour"));
    expect(page.value()).toBe("21:05");
  });
});

describe("TimeInput, on twenty-four hours", () => {
  it.for([
    ["0930", "09:30", "minute"],
    ["930", "09:30", "minute"],
    ["2359", "23:59", "minute"],
    ["24", "04:mm", "minute"],
    ["1:6", "01:06", "minute"],
  ] as const)("reads %s as %s", async ([keys, shown, focused]) => {
    const page = await segmentedPage(day);
    await page.type(keys);
    expect([page.shown(), page.focused()]).toEqual([shown, focused]);
  });

  it.for([
    ["10:07", "minute", "{ArrowUp}", "10:15"],
    ["10:07", "minute", "{ArrowDown}", "10:00"],
    ["10:45", "minute", "{ArrowUp}", "10:00"],
    ["10:00", "minute", "{PageDown}", "10:45"],
    ["23:10", "hour", "{ArrowUp}", "00:10"],
    ["10:10", "hour", "{PageUp}", "13:10"],
    ["10:10", "hour", "{End}", "23:10"],
  ] as const)("from %s, in the %s, %s gives %s", async ([initial, into, keys, value]) => {
    const page = await segmentedPage({ ...day, control: { step: 15 }, initial });
    await page.type(keys, into);
    expect(page.value()).toBe(value);
  });

  it("starts an empty hour from this hour, and its minutes from nothing", async () => {
    const page = await segmentedPage(day);
    await page.type("{ArrowUp}{ArrowRight}{ArrowUp}");
    expect(page.value()).toBe(`${String(new Date().getHours()).padStart(2, "0")}:00`);
  });
});

describe("TimeInput, seconds and bounds", () => {
  it("shows a time without seconds with none, and writes them once it is edited", async () => {
    const page = await segmentedPage({
      ...day,
      control: { granularity: "second" },
      initial: "09:05",
    });
    expect(page.shown()).toBe("09:05:00");
    expect(page.value()).toBe("09:05");
    await page.type("{PageUp}", "second");
    expect(page.value()).toBe("09:05:15");
  });

  it("leaves seconds it does not show alone until the time is edited", async () => {
    const onvaluechange = vi.fn<Changed>();
    const page = await segmentedPage({ ...day, control: { onvaluechange }, initial: "09:05:30" });
    expect([page.shown(), page.value()]).toEqual(["09:05", "09:05:30"]);
    await page.type("{ArrowRight}{ArrowLeft}");
    await userEvent.tab();
    expect(onvaluechange).not.toHaveBeenCalled();
    await page.type("{ArrowUp}");
    expect(page.value()).toBe("10:05");
  });

  it("reports a time outside a span that runs over midnight", async () => {
    const page = await segmentedPage({
      ...day,
      control: { min: "22:00", max: "06:00", name: "at" },
      initial: "23:30",
    });
    expect("unavailable" in page.root().dataset).toBe(false);
    await page.type("12");
    expect([page.value(), "unavailable" in page.root().dataset]).toEqual(["12:30", true]);
    expect(page.root().querySelector<HTMLInputElement>('input[type="hidden"]')?.value).toBe(
      "12:30",
    );
  });
});

describe("TimeInput, the clipboard and the locale", () => {
  it.for([
    ["14:30", "en-GB", "14:30"],
    ["2:30 PM", "en-US", "14:30"],
    ["2026-03-07T08:15:40", "en-GB", "08:15"],
    ["half past two", "en-GB", "01:00"],
  ] as const)("reads a pasted %j under %s as %s", async ([text, locale, value]) => {
    const page = await segmentedPage({ kind: "time", locale, initial: "01:00" });
    page.paste(text);
    await expect.poll(page.value).toBe(value);
  });

  it.for([
    ["da", /^hh\.mm$/u],
    ["de", /^hh:mm$/u],
    ["en-US", /^hh:mm\s--$/u],
    ["ko", /^--\shh:mm$/u],
  ] as const)("lays its segments out as %s writes a time", async ([locale, shown]) => {
    const page = await segmentedPage({ kind: "time", locale });
    expect(page.shown()).toMatch(shown);
  });
});
