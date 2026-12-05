import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { byId, nameOf, parts, pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { calendarPage, type Changed, type Viewed } from "./calendar.fixture.js";

afterEach(async () => {
  vi.restoreAllMocks();
  await pointerAway();
});

describe("Calendar", () => {
  it("is a group that its label names, around a grid of days that take focus", async () => {
    const page = await calendarPage({
      calendar: { id: "day", description: "Any day.", error: "Too early.", weekNumbers: true },
      initial: "2026-03-07",
    });
    const control = page.control();
    expect([control.id, control.getAttribute("role")]).toEqual(["day", "group"]);
    expect(nameOf(control)).toBe("Day");
    const described = control.getAttribute("aria-describedby")?.split(" ") ?? [];
    expect(described.map((id) => byId(id)?.textContent)).toEqual(["Too early.", "Any day."]);
    const [grid] = page.grids();
    expect(grid?.getAttribute("role")).toBe("grid");
    expect(nameOf(grid ?? null)).toBe("March 2026");
    expect(byId(grid?.getAttribute("aria-describedby"))?.textContent).toBe("Too early.");
    const headers = parts(page.container, "calendar.weekday");
    expect(headers.map((header) => header.getAttribute("role"))).toContain("columnheader");
    expect(headers.at(1)?.getAttribute("aria-label")).toBe("Monday");
    const weeks = parts(page.container, "calendar.week-number");
    expect([weeks.at(0)?.getAttribute("role"), weeks.at(0)?.getAttribute("aria-label")]).toEqual([
      "rowheader",
      "Week 9, 2026",
    ]);
    const cell = page.cell("2026-03-07");
    expect([cell.getAttribute("role"), cell.parentElement?.getAttribute("role")]).toEqual([
      "gridcell",
      "row",
    ]);
    // With a comma or without: the browsers do not agree on British English.
    // Its name is its content: VoiceOver reads what a cell holds after an `aria-label`. The
    // number that is seen is in the name already, and hidden from it.
    expect(cell.hasAttribute("aria-label")).toBe(false);
    expect(cell.querySelector(".sr-only")?.textContent).toMatch(/^Saturday,? 7 March 2026$/u);
    expect(cell.querySelector('[aria-hidden="true"]')?.textContent).toBe("7");
    expect([cell.getAttribute("aria-selected"), cell.tabIndex]).toEqual(["true", 0]);
    expect(page.cell("2026-03-08").getAttribute("aria-selected")).toBe("false");
    expect(page.cell("2026-03-18").getAttribute("aria-current")).toBe("date");
    expect(page.container.querySelectorAll('[data-unit][tabindex="0"]')).toHaveLength(1);
  });
});

describe("Calendar, a pick", () => {
  it("chooses the day that is pressed, and says so once", async () => {
    const onvaluechange = vi.fn<Changed>();
    const onvaluecommit = vi.fn<Changed>();
    const page = await calendarPage({ calendar: { onvaluechange, onvaluecommit } });
    expect([page.value(), page.at()]).toEqual([null, "2026-03-18"]);
    await userEvent.click(page.cell("2026-03-07"));
    expect([page.value(), page.at()]).toEqual(["2026-03-07", "2026-03-07"]);
    expect(page.selected()).toEqual(["2026-03-07"]);
    expect(document.activeElement).toBe(page.active());
    await userEvent.click(page.cell("2026-03-07"));
    expect(onvaluechange.mock.calls).toEqual([["2026-03-07", {}]]);
    expect(onvaluecommit.mock.calls).toEqual([["2026-03-07", {}]]);
  });

  it("goes to the month of a day of its neighbour that is chosen", async () => {
    const page = await calendarPage();
    await userEvent.click(page.cell("2026-04-02"));
    expect([page.value(), page.view()]).toEqual(["2026-04-02", "2026-04"]);
    expect(nameOf(page.grids().at(0) ?? null)).toBe("April 2026");
    expect(document.activeElement).toBe(page.cell("2026-04-02"));
  });
});

describe("Calendar, the month on display", () => {
  it("binds the month both ways, and reports only where the user went", async () => {
    const onvisiblemonthchange = vi.fn<Viewed>();
    const page = await calendarPage({ calendar: { onvisiblemonthchange }, initial: "2026-03-07" });
    expect([page.view(), page.bound()]).toEqual(["2026-03", ""]);
    page.show("2026-08");
    await expect.poll(() => nameOf(page.grids().at(0) ?? null)).toBe("August 2026");
    // The keyboard is on the same day of the month that is shown, and nothing is chosen.
    expect([page.at(), page.value()]).toEqual(["2026-08-07", "2026-03-07"]);
    page.set("2027-01-15");
    await expect.poll(page.view).toBe("2027-01");
    expect(onvisiblemonthchange).not.toHaveBeenCalled();
    await userEvent.click(page.container.querySelector('[data-ui="calendar.next"]') as HTMLElement);
    expect([page.view(), page.at()]).toEqual(["2027-02", "2027-02-15"]);
    expect(onvisiblemonthchange.mock.calls).toEqual([["2027-02", {}]]);
  });

  it("jumps with the selects of the header, which know the bounds", async () => {
    const page = await calendarPage({
      calendar: { min: "2025-11-10", max: "2026-05-20" },
      initial: "2026-03-07",
    });
    const month = page.container.querySelector('[data-ui="calendar.month-select"]');
    const year = page.container.querySelector('[data-ui="calendar.year-select"]');
    await userEvent.click(year as HTMLElement);
    const years = [...page.container.querySelectorAll('[role="option"]')];
    expect(years.map((option) => option.textContent.trim())).toEqual(["2025", "2026"]);
    await userEvent.click(years.at(0) as HTMLElement);
    // March 2025 lies before the bound: the view stops on the first month that has a day.
    await expect.poll(page.view).toBe("2025-11");
    await userEvent.click(month as HTMLElement);
    const months = [...page.container.querySelectorAll('[role="option"]')];
    const enabled = months.filter((option) => option.getAttribute("aria-disabled") !== "true");
    expect(enabled.map((option) => option.textContent.trim())).toEqual(["November", "December"]);
    await userEvent.click(enabled.at(1) as HTMLElement);
    await expect.poll(page.view).toBe("2025-12");
  });
});

describe("Calendar, a step at a bound", () => {
  it("keeps a step button that has reached a bound in the page, with its focus", async () => {
    const page = await calendarPage({ calendar: { max: "2026-04-20" } });
    const next = page.container.querySelector('[data-ui="calendar.next"]') as HTMLButtonElement;
    await userEvent.click(next);
    expect([page.view(), next.getAttribute("aria-disabled"), next.disabled]).toEqual([
      "2026-04",
      "true",
      false,
    ]);
    await userEvent.click(next, { force: true });
    expect([page.view(), document.activeElement]).toEqual(["2026-04", next]);
  });
});
