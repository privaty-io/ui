import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { parts, pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { calendarPage } from "./calendar.fixture.js";

afterEach(pointerAway);

describe("Calendar, weeks", () => {
  it("is a list of rows that start on Monday whatever the locale, each an ISO week", async () => {
    const page = await calendarPage({
      calendar: { mode: "week" },
      initial: "2026-W10",
      locale: "en-US",
    });
    const [list] = page.grids();
    expect(list?.getAttribute("role")).toBe("listbox");
    const row = page.cell("2026-03-02");
    expect([row.getAttribute("role"), row.getAttribute("aria-selected"), row.tabIndex]).toEqual([
      "option",
      "true",
      0,
    ]);
    expect(row.getAttribute("aria-label")).toMatch(/^Week 10, 2026, March 2\s*\u2013\s*8, 2026$/u);
    expect(row.querySelector('[data-ui="calendar.week-number"]')?.textContent.trim()).toBe("10");
    const days = [...row.querySelectorAll('[data-ui="calendar.cell"]')];
    expect(days.map((day) => day.textContent.trim())).toEqual(["2", "3", "4", "5", "6", "7", "8"]);
    expect(days.every((day) => day.getAttribute("aria-hidden") === "true")).toBe(true);
    const header = page.container.querySelector('[data-ui="calendar.weekdays"]');
    expect(header?.getAttribute("aria-hidden")).toBe("true");
    expect(header?.textContent).toMatch(/Wk\s+Mon/u);
  });

  it("chooses the week of the row that is pressed, anywhere on it", async () => {
    const page = await calendarPage({ calendar: { mode: "week" }, initial: null });
    expect(page.at()).toBe("2026-03-16");
    const day = page.cell("2026-03-23").querySelectorAll('[data-ui="calendar.cell"]').item(3);
    await userEvent.click(day);
    expect([page.value(), page.selected()]).toEqual(["2026-W13", ["2026-03-23"]]);
  });
});

describe("Calendar, the keys of a list of weeks", () => {
  it.for([
    ["{ArrowDown}", "2026-03-23", "2026-03"],
    ["{ArrowUp}", "2026-03-09", "2026-03"],
    ["{Home}", "2026-02-23", "2026-03"],
    ["{End}", "2026-03-30", "2026-03"],
    ["{PageDown}", "2026-04-13", "2026-04"],
    ["{PageUp}", "2026-02-16", "2026-02"],
    ["{Shift>}{PageDown}{/Shift}", "2027-03-15", "2027-03"],
    ["{ArrowRight}", "2026-03-16", "2026-03"],
  ] as const)("%s moves the keyboard to another row", async ([keys, to, view]) => {
    const page = await calendarPage({ calendar: { mode: "week" }, initial: null });
    await page.press(keys);
    expect([page.at(), page.view(), page.value()]).toEqual([to, view, null]);
    expect(document.activeElement).toBe(page.cell(to));
  });

  it("keeps to its bounds, which are weeks, and is ruled out by its Monday", async () => {
    const page = await calendarPage({
      calendar: {
        mode: "week",
        min: "2026-W11",
        max: "2026-W13",
        isDateDisabled: (day) => day === "2026-03-23",
      },
      initial: null,
    });
    await page.press("{PageUp}");
    expect(page.at()).toBe("2026-03-09");
    expect(page.cell("2026-03-02").hasAttribute("tabindex")).toBe(false);
    await page.press("{PageDown}{Enter}");
    expect([page.at(), page.value()]).toEqual(["2026-03-23", null]);
    expect(page.cell("2026-03-23").getAttribute("aria-disabled")).toBe("true");
  });
});

describe("Calendar, months", () => {
  it("is a grid of the twelve months of a year, named by the year", async () => {
    const page = await calendarPage({ calendar: { mode: "month" }, initial: "2026-05" });
    const [grid] = page.grids();
    expect([grid?.getAttribute("role"), grid?.getAttribute("aria-label")]).toEqual([
      "grid",
      "2026",
    ]);
    expect(parts(page.container, "calendar.row")).toHaveLength(4);
    const cells = parts(page.container, "calendar.cell");
    expect(cells).toHaveLength(12);
    const may = page.cell("2026-05-01");
    expect([
      may.getAttribute("role"),
      may.getAttribute("aria-label"),
      may.textContent.trim(),
    ]).toEqual(["gridcell", "May 2026", "May"]);
    expect(may.querySelector('[aria-hidden="true"]')?.textContent).toBe("May");
    expect([may.getAttribute("aria-selected"), may.tabIndex]).toEqual(["true", 0]);
    expect(page.cell("2026-03-01").getAttribute("aria-current")).toBe("date");
    expect(page.container.querySelector('[data-ui="calendar.month-select"]')).toBeNull();
    expect(page.container.querySelector('[data-ui="calendar.weekdays"]')).toBeNull();
  });

  it.for([
    ["{ArrowRight}", "2026-06-01"],
    ["{ArrowLeft}", "2026-04-01"],
    ["{ArrowDown}", "2026-08-01"],
    ["{ArrowUp}", "2026-02-01"],
    ["{Home}", "2026-01-01"],
    ["{End}", "2026-12-01"],
    ["{PageDown}", "2027-05-01"],
    ["{ArrowUp}{ArrowUp}", "2025-11-01"],
  ] as const)("%s moves the keyboard to another month", async ([keys, to]) => {
    const page = await calendarPage({ calendar: { mode: "month" }, initial: "2026-05" });
    await page.press(keys);
    expect([page.at(), page.view()?.slice(0, 4)]).toEqual([to, to.slice(0, 4)]);
    expect(document.activeElement).toBe(page.cell(to));
  });
});

describe("Calendar, a month and its bounds", () => {
  it("chooses a month, and steps by years within its bounds", async () => {
    const page = await calendarPage({
      calendar: { mode: "month", min: "2026-03", max: "2027-02" },
      initial: null,
    });
    await userEvent.click(page.cell("2026-09-01"));
    expect(page.value()).toBe("2026-09");
    expect(page.cell("2026-02-01").getAttribute("aria-disabled")).toBe("true");
    const previous = page.container.querySelector('[data-ui="calendar.previous"]') as HTMLElement;
    const next = page.container.querySelector('[data-ui="calendar.next"]') as HTMLElement;
    expect([previous.getAttribute("aria-label"), previous.getAttribute("aria-disabled")]).toEqual([
      "Previous year",
      "true",
    ]);
    await userEvent.click(next);
    // September is past the bound in 2027: the keyboard is on the last month that is not.
    expect([page.view()?.slice(0, 4), page.at()]).toEqual(["2027", "2027-02-01"]);
  });
});
