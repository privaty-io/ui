import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { page as browser, userEvent } from "vitest/browser";
import { cleanup } from "vitest-browser-svelte";
import { weekOf, weekRange } from "../dates/math.js";
import { surface, type Opened } from "../picker/picker.fixture.js";
import {
  announced,
  announcerReady,
  nameOf,
  pointerAway,
  silence,
} from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { focused, rangePage, type Changed } from "./date-range-picker.fixture.js";
import type { DateRangePreset } from "./types.js";

beforeAll(announcerReady);

afterEach(async () => {
  vi.restoreAllMocks();
  cleanup();
  await browser.viewport(1000, 700);
  await pointerAway();
});

const march = { start: "2026-03-07", end: "2026-03-12" };
const quarter = { start: "2026-01-01", end: "2026-03-31" };
const whole = { incomplete: false, unavailable: false };
const presets: DateRangePreset[] = [
  { label: "This week", range: (today) => weekRange(weekOf(today)) },
  { label: "Q1", range: quarter },
  { label: "June", range: { start: "2026-06-01", end: "2026-06-30" } },
];

describe("DateRangePicker, the calendar", () => {
  it("opens on the start's month, with two months, and the range shown", async () => {
    const page = await rangePage({ initial: march });
    await page.open();
    await expect.poll(focused).toBe("2026-03-07");
    const popup = page.piece("date-range-picker.popup");
    expect([popup.getAttribute("role"), nameOf(popup)]).toEqual(["dialog", "Stay"]);
    expect(page.pieces("calendar.month").length).toBe(2);
    expect(page.selected()).toEqual(
      ["07", "08", "09", "10", "11", "12"].map((day) => `2026-03-${day}`),
    );
    expect(page.cell("2026-04-15").dataset.outside).toBeUndefined();
  });

  it("takes a first pick and a second, puts them in order, and closes", async () => {
    const onvaluechange = vi.fn<Changed>();
    const onvaluecommit = vi.fn<Changed>();
    const onopenchange = vi.fn<Opened>();
    const control = { onvaluechange, onvaluecommit, onopenchange };
    const page = await rangePage({ control, initial: march });
    await page.type("{Alt>}{ArrowDown}{/Alt}", "end", "month");
    await expect.poll(focused).toBe("2026-03-07");
    await userEvent.click(page.cell("2026-03-20"));
    const open = { start: "2026-03-20", end: null };
    expect([page.value(), page.shown()]).toEqual([open, "20/03/2026 \u2013 dd/mm/yyyy"]);
    expect(onvaluechange.mock.calls).toEqual([[open, { incomplete: true, unavailable: false }]]);
    expect([onvaluecommit.mock.calls.length, page.isOpen()]).toEqual([0, true]);
    await userEvent.click(page.cell("2026-03-16"));
    const picked = { start: "2026-03-16", end: "2026-03-20" };
    await expect.poll(page.isOpen).toBe(false);
    expect(page.value()).toEqual(picked);
    expect(onvaluecommit.mock.calls).toEqual([[picked, whole]]);
    expect(onopenchange.mock.lastCall).toEqual([false, { reason: "select" }]);
    await expect.poll(focused).toBe("end month");
    expect(announced()).toContain("Selected 16 March 2026 to 20 March 2026");
  });
});

describe("DateRangePicker, an open end and the field", () => {
  it("leaves an open end where it is when it is closed after the first pick", async () => {
    const page = await rangePage({ initial: march, open: true });
    await expect.poll(focused).toBe("2026-03-07");
    await userEvent.keyboard("{ArrowRight}{Enter}{Escape}");
    await expect.poll(page.isOpen).toBe(false);
    expect(page.value()).toEqual({ start: "2026-03-08", end: null });
  });

  it("shows a range that is typed into the field while it is open", async () => {
    const page = await rangePage({ initial: march, open: true });
    await page.type("0104202603042026");
    await expect.poll(page.selected).toEqual(["2026-04-01", "2026-04-02", "2026-04-03"]);
    expect([page.isOpen(), page.cell("2026-04-01").dataset.outside]).toEqual([true, undefined]);
  });
});

describe("DateRangePicker, presets", () => {
  it("lists them before the calendar, marks the one that is the value, and takes one", async () => {
    const onvaluecommit = vi.fn<Changed>();
    const page = await rangePage({
      control: { presets, max: "2026-05-31", onvaluecommit },
      initial: { start: "2026-03-16", end: "2026-03-22" },
      open: true,
    });
    const group = page.piece("date-range-picker.presets");
    expect([group.getAttribute("role"), group.getAttribute("aria-label")]).toEqual([
      "group",
      "Presets",
    ]);
    const buttons = page.pieces("date-range-picker.preset") as HTMLButtonElement[];
    expect(
      buttons.map((button) => [
        button.textContent.trim(),
        button.getAttribute("aria-current"),
        button.disabled,
      ]),
    ).toEqual([
      ["This week", "true", false],
      ["Q1", null, false],
      ["June", null, true],
    ]);
    expect(group.getBoundingClientRect().right).toBeLessThanOrEqual(
      page.piece("calendar.control").getBoundingClientRect().left,
    );
    await userEvent.click(buttons.at(1) as HTMLElement);
    await expect.poll(page.isOpen).toBe(false);
    expect(page.value()).toEqual(quarter);
    expect(onvaluecommit.mock.calls).toEqual([[quarter, whole]]);
  });
});

describe("DateRangePicker, as a sheet", () => {
  it("has one month, its presets in a row over it, and a clear action", async () => {
    await browser.viewport(390, 700);
    const page = await rangePage({ control: { presets }, initial: march });
    await page.open();
    const sheet = surface() as HTMLElement;
    expect([sheet.dataset.ui, nameOf(sheet)]).toEqual(["sheet", "Stay"]);
    expect(page.pieces("calendar.month").length).toBe(1);
    const [first, second] = page
      .pieces("date-range-picker.preset")
      .map((button) => button.getBoundingClientRect());
    expect(second?.left).toBeGreaterThanOrEqual(first?.right ?? 0);
    expect(first?.bottom).toBeLessThanOrEqual(
      page.piece("calendar.control").getBoundingClientRect().top,
    );
    await userEvent.click(page.piece("date-range-picker.clear-action"));
    await expect.poll(page.isOpen).toBe(false);
    expect(page.value()).toEqual({ start: null, end: null });
  });
});

describe("DateRangePicker, a name", () => {
  it("is warned about: a range is submitted under two", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    await rangePage({ control: { name: "stay" } as object });
    expect(warn.mock.calls.flat().join(" ")).toContain("startName");
  });
});
