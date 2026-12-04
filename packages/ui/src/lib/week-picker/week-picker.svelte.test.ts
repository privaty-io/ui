import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { cleanup } from "vitest-browser-svelte";
import { dateLabels } from "../config/date-labels.js";
import { pickerPage, type Changed } from "../picker/picker.fixture.js";
import {
  announced,
  announcerReady,
  clearAnnouncements,
  pointerAway,
} from "../testing/stage.fixture.js";
import "../testing/tailwind.css";

beforeAll(announcerReady);

afterEach(async () => {
  vi.restoreAllMocks();
  cleanup();
  clearAnnouncements();
  await pointerAway();
});

const week = { kind: "week-picker" } as const;

describe("WeekPicker, the field", () => {
  it("is laid out by the pattern of its labels", async () => {
    const page = await pickerPage({ ...week, initial: "2026-W10" });
    expect(page.shown()).toBe("Week 10, 2026");
    expect(page.segments().map((segment) => segment.dataset.segment)).toEqual(["week", "year"]);
    const segment = page.segment("week");
    expect(
      ["aria-label", "aria-valuenow", "aria-valuemax"].map((name) => segment.getAttribute(name)),
    ).toEqual(["Week", "10", "53"]);
    expect(dateLabels.weekPicker.pattern).toBe("Week {week}, {year}");
  });

  it.for([
    ["7", "07", "year"],
    ["5", "05", "week"],
    ["53", "53", "year"],
    ["54", "04", "week"],
  ] as const)("typing %s gives week %s, with focus in the %s", async ([keys, shown, focused]) => {
    const page = await pickerPage(week);
    await page.type(keys);
    expect([page.segment("week").textContent, page.focused()]).toEqual([shown, focused]);
  });

  it("lowers week 53 in a year that has 52, and says so", async () => {
    const page = await pickerPage(week);
    await page.type("532026");
    expect(page.value()).toBe("2026-W53");
    await page.type("{ArrowDown}", "year");
    expect([page.value(), page.shown()]).toEqual(["2025-W52", "Week 52, 2025"]);
    await expect.poll(() => announced()).toContain("Changed to week 52, 2025");
  });
});

describe("WeekPicker, keys and the clipboard", () => {
  it.for([
    ["2025-W52", "week", "{ArrowUp}", "2025-W01"],
    ["2026-W53", "week", "{ArrowUp}", "2026-W01"],
    ["2026-W01", "week", "{ArrowDown}", "2026-W53"],
    ["2026-W10", "week", "{PageUp}", "2026-W14"],
    ["2025-W10", "week", "{End}", "2025-W52"],
    ["2026-W10", "year", "{PageDown}", "2016-W10"],
  ] as const)("from %s, in the %s, %s gives %s", async ([initial, into, keys, value]) => {
    const page = await pickerPage({ ...week, initial });
    await page.type(keys, into);
    expect(page.value()).toBe(value);
  });

  it.for([
    ["2027-W07", "2027-W07"],
    ["Week 9, 2027", "2027-W09"],
    ["2027-01-01", "2026-W53"],
    ["next week", "2026-W10"],
  ] as const)("reads a pasted %j as %s", async ([text, value]) => {
    const page = await pickerPage({ ...week, initial: "2026-W10" });
    page.paste(text);
    await expect.poll(page.value).toBe(value);
  });
});

describe("WeekPicker, the popup", () => {
  it("opens on the month of the week's Thursday, with rows that are chosen whole", async () => {
    // Monday 30 March to Sunday 5 April.
    const page = await pickerPage({ ...week, initial: "2026-W14" });
    expect(page.button().getAttribute("aria-label")).toBe("Open week picker");
    await page.open();
    expect(page.piece("calendar").dataset.mode).toBe("week");
    expect([page.at(), page.selected()]).toEqual(["2026-03-30", ["2026-03-30"]]);
    const row = page.cell("2026-03-30");
    expect([row.getAttribute("role"), row.textContent.includes("14")]).toEqual(["option", true]);
    // April: its first row is this week, and March has gone.
    expect(page.container.querySelector('[data-unit="2026-03-02"]')).toBeNull();
    expect(page.container.querySelectorAll("[data-unit]")).toHaveLength(6);
  });

  it("picks the week of the day that is pressed, and this week from its footer", async () => {
    const onvaluecommit = vi.fn<Changed>();
    const page = await pickerPage({ ...week, control: { todayButton: true, onvaluecommit } });
    await page.open();
    expect(page.at()).toBe("2026-03-16");
    await userEvent.click(page.cell("2026-03-23"), { position: { x: 200, y: 10 } });
    expect([page.value(), page.isOpen(), page.shown()]).toEqual([
      "2026-W13",
      false,
      "Week 13, 2026",
    ]);
    await page.open();
    const today = page.piece("week-picker.today");
    expect(today.textContent.trim()).toBe("This week");
    await userEvent.click(today);
    expect(page.value()).toBe("2026-W12");
    expect(onvaluecommit.mock.calls.map(([value]) => value)).toEqual(["2026-W13", "2026-W12"]);
  });

  it("offers no week outside its bounds, and reports one that is typed", async () => {
    const control = { min: "2026-W11", max: "2026-W13" };
    const page = await pickerPage({ ...week, control, initial: "2026-W12" });
    await page.open();
    expect(
      ["2026-03-02", "2026-03-09", "2026-03-23", "2026-03-30"].map((monday) =>
        page.cell(monday).getAttribute("aria-disabled"),
      ),
    ).toEqual(["true", null, null, "true"]);
    await userEvent.keyboard("{End}{Enter}");
    expect(page.value()).toBe("2026-W13");
    await page.type("{ArrowUp}");
    expect([page.value(), "unavailable" in page.root().dataset]).toEqual(["2026-W14", true]);
  });
});
