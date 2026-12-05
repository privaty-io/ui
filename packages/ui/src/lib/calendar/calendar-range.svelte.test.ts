import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import {
  announced,
  announcerReady,
  clearAnnouncements,
  nameOf,
  parts,
  pointerAway,
} from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { calendarPage, type Changed } from "./calendar.fixture.js";

beforeAll(announcerReady);

afterEach(async () => {
  vi.restoreAllMocks();
  clearAnnouncements();
  await pointerAway();
});

const none = { start: null, end: null };
const marked = (page: { container: HTMLElement }, mark: string): (string | undefined)[] =>
  [...page.container.querySelectorAll<HTMLElement>(`[data-unit][data-${mark}]`)].map(
    (cell) => cell.dataset.unit,
  );

describe("Calendar, a range", () => {
  it("starts with the first pick and is complete with the second", async () => {
    const onvaluechange = vi.fn<Changed>();
    const onvaluecommit = vi.fn<Changed>();
    const page = await calendarPage({
      calendar: { mode: "range", onvaluechange, onvaluecommit },
      initial: none,
    });
    expect(page.grids().at(0)?.getAttribute("aria-multiselectable")).toBe("true");
    await userEvent.click(page.cell("2026-03-10"));
    expect(page.value()).toEqual({ start: "2026-03-10", end: null });
    expect(page.selected()).toEqual(["2026-03-10"]);
    expect(page.root().dataset.openRange).toBe("");
    expect(onvaluecommit).not.toHaveBeenCalled();
    await userEvent.click(page.cell("2026-03-12"));
    const whole = { start: "2026-03-10", end: "2026-03-12" };
    expect(page.value()).toEqual(whole);
    expect(page.selected()).toEqual(["2026-03-10", "2026-03-11", "2026-03-12"]);
    expect([marked(page, "range-start"), marked(page, "range-end")]).toEqual([
      ["2026-03-10"],
      ["2026-03-12"],
    ]);
    expect(page.cell("2026-03-10").querySelector(".sr-only")?.textContent).toContain(
      "Start of range",
    );
    expect(page.cell("2026-03-12").querySelector(".sr-only")?.textContent).toContain(
      "End of range",
    );
    expect(onvaluechange).toHaveBeenCalledTimes(2);
    expect(onvaluecommit.mock.calls).toEqual([[whole, {}]]);
    await expect
      .poll(() => announced().at(-1))
      .toMatch(/^Selected 10 March 2026 to 12 March 2026/u);
  });

  it("previews the days to the pointer, and to the keyboard", async () => {
    const page = await calendarPage({
      calendar: { mode: "range" },
      initial: { start: "2026-03-10", end: null },
    });
    expect(marked(page, "preview")).toEqual([]);
    await userEvent.hover(page.cell("2026-03-18"));
    await userEvent.hover(page.cell("2026-03-08"));
    expect(marked(page, "preview")).toEqual(["2026-03-08", "2026-03-09", "2026-03-10"]);
    await pointerAway();
    await page.press("{ArrowRight}{ArrowRight}");
    expect(marked(page, "preview")).toEqual(["2026-03-10", "2026-03-11", "2026-03-12"]);
    expect(page.value()).toEqual({ start: "2026-03-10", end: null });
  });
});

describe("Calendar, the ends of a range", () => {
  it.for([
    ["a day before the start", { start: "2026-03-10", end: null }, "2026-03-03", "2026-03-10"],
    ["the start again", { start: "2026-03-10", end: null }, "2026-03-10", "2026-03-10"],
    [
      "a day after an end that stands alone",
      { start: null, end: "2026-03-10" },
      "2026-03-10",
      "2026-03-14",
    ],
  ] as const)("puts the earlier day first after %s", async ([, initial, start, end]) => {
    const page = await calendarPage({ calendar: { mode: "range" }, initial });
    await userEvent.click(page.cell(start === "2026-03-10" ? end : start));
    expect(page.value()).toEqual({ start, end });
  });

  it("starts anew from a range that is complete", async () => {
    const page = await calendarPage({
      calendar: { mode: "range" },
      initial: { start: "2026-03-10", end: "2026-03-12" },
    });
    await page.press("{ArrowDown}{Enter}");
    expect(page.value()).toEqual({ start: "2026-03-17", end: null });
  });
});

describe("Calendar, two months", () => {
  it("shows the month and the next, moves them together, and has each day in one of them", async () => {
    const page = await calendarPage({
      calendar: { mode: "range", months: 2 },
      initial: { start: "2026-03-30", end: "2026-04-02" },
    });
    await expect
      .poll(() => page.grids().map((grid) => nameOf(grid)))
      .toEqual(["March 2026", "April 2026"]);
    const titles = parts(page.container, "calendar.title");
    expect(titles.map((title) => "hidden" in title.dataset)).toEqual([true, false]);
    // The first of April is a day of March's last row as well. It is chosen in April only.
    expect(page.container.querySelectorAll('[data-unit="2026-04-01"]')).toHaveLength(1);
    expect(page.selected()).toEqual(["2026-03-30", "2026-03-31", "2026-04-01", "2026-04-02"]);
    expect(page.container.querySelectorAll("[data-twin]").length).toBeGreaterThan(0);
    await page.press("{PageDown}");
    // The thirtieth of April is in the second month: the view stays.
    expect([page.at(), page.view()]).toEqual(["2026-04-30", "2026-03"]);
    await page.press("{PageDown}");
    expect([page.at(), page.view()]).toEqual(["2026-05-30", "2026-04"]);
    expect(document.activeElement).toBe(page.active());
  });

  it("shows one month where there is no room for two", async () => {
    const page = await calendarPage({
      calendar: { mode: "range", months: 2 },
      initial: none,
      class: "w-[22rem]",
    });
    await expect.poll(() => page.grids()).toHaveLength(1);
    const wide = await calendarPage({
      calendar: { mode: "range", months: 2 },
      initial: none,
      class: "w-[40rem]",
    });
    await expect.poll(() => wide.grids()).toHaveLength(2);
  });
});
