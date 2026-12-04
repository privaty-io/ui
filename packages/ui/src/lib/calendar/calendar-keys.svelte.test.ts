import { afterEach, describe, expect, it } from "vitest";
import { pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { calendarPage } from "./calendar.fixture.js";

afterEach(pointerAway);

const weekend = (day: string): boolean => ["2026-03-21", "2026-03-22"].includes(day);

describe("Calendar, the keys of a grid of days", () => {
  it.for([
    ["{ArrowLeft}", "2026-03-17"],
    ["{ArrowRight}", "2026-03-19"],
    ["{ArrowUp}", "2026-03-11"],
    ["{ArrowDown}", "2026-03-25"],
    ["{Home}", "2026-03-16"],
    ["{End}", "2026-03-22"],
    ["{PageUp}", "2026-02-18"],
    ["{PageDown}", "2026-04-18"],
    ["{Shift>}{PageUp}{/Shift}", "2025-03-18"],
    ["{Shift>}{PageDown}{/Shift}", "2027-03-18"],
  ] as const)("%s moves the keyboard, with the focus, and chooses nothing", async ([keys, to]) => {
    const page = await calendarPage();
    await page.press(keys);
    expect(page.at()).toBe(to);
    expect(document.activeElement).toBe(page.cell(to));
    expect([page.value(), page.view()]).toEqual([null, to.slice(0, 7)]);
  });

  it.for(["{Enter}", " "])("chooses the day the keyboard is on with %j", async (key) => {
    const page = await calendarPage();
    await page.press(`{ArrowRight}${key}`);
    expect(page.value()).toBe("2026-03-19");
  });

  it("lands on the last day of a shorter month, and goes back to the day it came from", async () => {
    const page = await calendarPage({ initial: "2026-01-31" });
    await page.press("{PageDown}");
    expect(page.at()).toBe("2026-02-28");
    const next = page.container.querySelector('[data-ui="calendar.previous"]') as HTMLElement;
    next.click();
    await expect.poll(page.at).toBe("2026-01-28");
  });

  it("never drops a key or the focus, however many months go by", async () => {
    const page = await calendarPage();
    await page.press("{PageDown}".repeat(30));
    expect(page.at()).toBe("2028-09-18");
    expect(document.activeElement).toBe(page.active());
  });
});

describe("Calendar, the keys at a bound and on a day that is ruled out", () => {
  it("stops on a bound, and reaches no day beyond it", async () => {
    const page = await calendarPage({ calendar: { min: "2026-03-10", max: "2026-03-24" } });
    await page.press("{PageUp}");
    expect(page.at()).toBe("2026-03-10");
    await page.press("{ArrowLeft}{Home}");
    expect(page.at()).toBe("2026-03-10");
    await page.press("{Shift>}{PageDown}{/Shift}");
    expect(page.at()).toBe("2026-03-24");
    const beyond = page.cell("2026-03-09");
    expect([beyond.hasAttribute("tabindex"), beyond.getAttribute("aria-disabled")]).toEqual([
      false,
      "true",
    ]);
    beyond.click();
    expect(page.value()).toBeNull();
  });

  it("keeps the focus when the cell it stood in is out of bounds in the next month", async () => {
    // The last row of March is where April's last days stand, past the bound.
    const page = await calendarPage({ calendar: { max: "2026-04-10" }, initial: "2026-03-31" });
    await page.press("{ArrowDown}");
    await expect.poll(page.at).toBe("2026-04-07");
    expect(document.activeElement).toBe(page.active());
    await page.press("{ArrowUp}");
    await expect.poll(page.at).toBe("2026-03-31");
    expect(document.activeElement).toBe(page.active());
  });

  it("reaches a day that is ruled out, says so, and does not choose it", async () => {
    const page = await calendarPage({
      calendar: { isDateDisabled: weekend },
      initial: "2026-03-21",
    });
    const ruled = page.cell("2026-03-22");
    expect([ruled.getAttribute("aria-disabled"), ruled.tabIndex]).toEqual(["true", -1]);
    // The value that was set on such a day is still shown.
    expect(page.selected()).toEqual(["2026-03-21"]);
    await page.press("{ArrowRight}{Enter}");
    expect([page.at(), page.value()]).toEqual(["2026-03-22", "2026-03-21"]);
    expect(document.activeElement).toBe(ruled);
  });
});

describe("Calendar, the first day of its rows", () => {
  it("starts its rows on the day that is asked for, and numbers them by their Thursday", async () => {
    const page = await calendarPage({ calendar: { firstDayOfWeek: 7, weekNumbers: true } });
    await page.press("{Home}");
    expect(page.at()).toBe("2026-03-15");
    const row = page.active()?.parentElement;
    expect(row?.querySelector('[data-ui="calendar.week-number"]')?.textContent.trim()).toBe("12");
    const american = await calendarPage({ locale: "en-US" });
    await american.press("{End}");
    expect(american.at()).toBe("2026-03-21");
  });
});
