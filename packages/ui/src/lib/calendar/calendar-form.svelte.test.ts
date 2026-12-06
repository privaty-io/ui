import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { lengthAt } from "../positioning/anchor-to.js";
import { pointerAway, silence } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { calendarPage } from "./calendar.fixture.js";

afterEach(async () => {
  vi.restoreAllMocks();
  await pointerAway();
});

const press = (page: { container: HTMLElement }, type: string): Promise<void> =>
  userEvent.click(page.container.querySelector(`button[type="${type}"]`) as HTMLElement);

describe("Calendar, in a form", () => {
  it.for([
    ["date", "2026-03-07", '[["when","2026-03-07"]]'],
    ["week", "2026-W10", '[["when","2026-W10"]]'],
    ["month", "2026-03", '[["when","2026-03"]]'],
    ["date", null, '[["when",""]]'],
  ] as const)("submits a %s as %s", async ([mode, initial, sent]) => {
    const page = await calendarPage({ calendar: { mode, name: "when" }, initial, form: true });
    await press(page, "submit");
    expect(page.submitted()).toBe(sent);
  });

  it("submits the two ends of a range, and an open end as nothing", async () => {
    const page = await calendarPage({
      calendar: { mode: "range", startName: "from", endName: "to" },
      initial: { start: "2026-03-10", end: null },
      form: true,
    });
    await press(page, "submit");
    expect(page.submitted()).toBe('[["from","2026-03-10"],["to",""]]');
    await userEvent.click(page.cell("2026-03-12"));
    await press(page, "submit");
    expect(page.submitted()).toBe('[["from","2026-03-10"],["to","2026-03-12"]]');
  });

  it("returns to where it started when the form is reset, and shows it", async () => {
    const page = await calendarPage({
      calendar: { name: "when" },
      initial: "2026-03-07",
      form: true,
    });
    await page.press("{PageDown}{PageDown}{Enter}");
    expect([page.value(), page.view()]).toEqual(["2026-05-07", "2026-05"]);
    await press(page, "reset");
    await expect.poll(page.value).toBe("2026-03-07");
    await expect.poll(page.view).toBe("2026-03");
    const other = await calendarPage({
      calendar: { name: "when", defaultValue: "2026-01-01" },
      initial: "2026-03-07",
      form: true,
    });
    await press(other, "reset");
    await expect.poll(other.value).toBe("2026-01-01");
  });
});

describe("Calendar, its states", () => {
  it("takes no focus and submits nothing while disabled", async () => {
    const page = await calendarPage({
      calendar: { name: "when", disabled: true },
      initial: "2026-03-07",
      form: true,
    });
    expect(page.container.querySelectorAll("[data-unit][tabindex]")).toHaveLength(0);
    expect(page.control().getAttribute("aria-disabled")).toBe("true");
    page.cell("2026-03-09").click();
    expect(page.value()).toBe("2026-03-07");
    await press(page, "submit");
    expect(page.submitted()).toBe("[]");
  });

  it("can be looked through and not changed while read-only", async () => {
    const page = await calendarPage({
      calendar: { name: "when", readonly: true },
      initial: "2026-03-07",
      form: true,
    });
    expect(page.grids().at(0)?.getAttribute("aria-readonly")).toBe("true");
    await page.press("{PageDown}{Enter}");
    expect([page.at(), page.view(), page.value()]).toEqual(["2026-04-07", "2026-04", "2026-03-07"]);
    await press(page, "submit");
    expect(page.submitted()).toBe('[["when","2026-03-07"]]');
  });

  it("says required in its name, and ignores a bound it cannot read", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const page = await calendarPage({ calendar: { required: true, min: "March" } });
    expect(page.container.querySelector('[data-ui="field.required-text"]')).not.toBeNull();
    expect(page.cell("2026-03-01").hasAttribute("tabindex")).toBe(true);
    expect(warn.mock.calls.flat().join(" ")).toContain("`min`");
  });
});

describe("Calendar, its size", () => {
  it.for([false, true])(
    "fits a narrow box without scrolling sideways, week numbers %s",
    async (weekNumbers) => {
      const page = await calendarPage({ calendar: { weekNumbers }, class: "w-[15rem]" });
      const control = page.control();
      expect(control.scrollWidth).toBeLessThanOrEqual(control.clientWidth);
      expect(control.getBoundingClientRect().width).toBeLessThanOrEqual(240);
      const cell = page.cell("2026-03-18").getBoundingClientRect();
      const height = lengthAt(control, "var(--ui-control-height)");
      expect(cell.width).toBeGreaterThanOrEqual(24);
      expect(cell.width).toBeLessThan(height);
      expect(cell.height).toBeCloseTo(height, 0);
    },
  );

  it("has cells of the hit target where a finger chooses", async () => {
    const page = await calendarPage();
    expect(page.control().className).toContain(
      "pointer-coarse:[--calendar-cell:max(var(--ui-hit-target),",
    );
  });
});

describe("Calendar, focus from a script", () => {
  it("takes it on the element with the field's id, and passes it on to the cell the keys are on", async () => {
    const onfocus = vi.fn<() => void>();
    const page = await calendarPage({ calendar: { id: "when", onfocus }, initial: "2026-03-07" });
    const target = page.container.querySelector<HTMLElement>("#when");
    expect([target, target?.tabIndex]).toEqual([page.control(), -1]);
    target?.focus();
    expect(document.activeElement).toBe(page.cell("2026-03-07"));
    expect(onfocus).toHaveBeenCalledOnce();
  });
});
