import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { cleanup } from "vitest-browser-svelte";
import { pickerPage, type Changed } from "../picker/picker.fixture.js";
import { pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";

afterEach(async () => {
  vi.restoreAllMocks();
  cleanup();
  await pointerAway();
});

const month = { kind: "month-picker" } as const;

describe("MonthPicker, the field", () => {
  it.for([
    ["en-GB", "mm/yyyy", ["month", "year"]],
    ["en-US", "mm/yyyy", ["month", "year"]],
    ["sv", "yyyy-mm", ["year", "month"]],
    ["ja", "yyyy/mm", ["year", "month"]],
  ] as const)("under %s is laid out as %s", async ([locale, shown, kinds]) => {
    const page = await pickerPage({ ...month, locale });
    expect(page.shown()).toBe(shown);
    expect(page.segments().map((segment) => segment.dataset.segment)).toEqual(kinds);
  });

  it("takes a month and a year, and names the month it holds", async () => {
    const page = await pickerPage(month);
    // No month starts with a three: it is whole, and the year is next.
    await page.type("3");
    expect([page.value(), page.focused()]).toEqual([null, "year"]);
    await userEvent.keyboard("26");
    await userEvent.tab();
    expect([page.value(), page.shown()]).toEqual(["2026-03", "03/2026"]);
    const segment = page.segment("month");
    expect(
      ["aria-label", "aria-valuetext", "aria-valuemax"].map((name) => segment.getAttribute(name)),
    ).toEqual(["Month", "March", "12"]);
  });
});

describe("MonthPicker, keys, the clipboard and bounds", () => {
  it.for([
    ["month", "{ArrowUp}", "2026-04"],
    ["month", "{PageDown}", "2025-12"],
    ["month", "{End}", "2026-12"],
    ["year", "{PageUp}", "2036-03"],
  ] as const)("in the %s, %s gives %s", async ([into, keys, value]) => {
    const page = await pickerPage({
      ...month,
      initial: into === "month" && keys === "{PageDown}" ? "2025-03" : "2026-03",
    });
    await page.type(keys, into);
    expect(page.value()).toBe(value);
  });

  it.for([
    ["2027-07", "2027-07"],
    ["11/2027", "2027-11"],
    ["2027-07-14T09:30", "2027-07"],
    ["July", "2026-03"],
  ] as const)("reads a pasted %j as %s", async ([text, value]) => {
    const page = await pickerPage({ ...month, initial: "2026-03" });
    page.paste(text);
    await expect.poll(page.value).toBe(value);
  });

  it("reports a month its bounds rule out, and submits what it holds", async () => {
    const onvaluechange = vi.fn<Changed>();
    const control = { min: "2026-02", max: "2026-06", name: "period", onvaluechange };
    const page = await pickerPage({ ...month, control, initial: "2026-03", form: true });
    await page.type("{End}", "month");
    expect(onvaluechange.mock.lastCall).toEqual([
      "2026-12",
      { incomplete: false, unavailable: true },
    ]);
    expect("unavailable" in page.root().dataset).toBe(true);
    await userEvent.keyboard("{Enter}");
    expect(page.submitted()).toBe('[["period","2026-12"]]');
  });
});

describe("MonthPicker, the popup", () => {
  it("opens on the year of the value, with focus on its month among twelve", async () => {
    const page = await pickerPage({ ...month, initial: "2027-08" });
    expect(page.button().getAttribute("aria-label")).toBe("Open month picker");
    await page.open();
    expect(page.piece("month-picker.popup").getAttribute("role")).toBe("dialog");
    expect([page.at(), page.selected()]).toEqual(["2027-08-01", ["2027-08-01"]]);
    expect(page.container.querySelectorAll("[data-unit]")).toHaveLength(12);
    expect(page.piece("calendar").dataset.mode).toBe("month");
  });

  it("picks the month that is pressed, and this month from its footer", async () => {
    const onvaluecommit = vi.fn<Changed>();
    const control = { todayButton: true, onvaluecommit };
    const page = await pickerPage({ ...month, control });
    await page.open();
    expect(page.at()).toBe("2026-03-01");
    await userEvent.click(page.cell("2026-11-01"));
    expect([page.value(), page.isOpen(), page.shown()]).toEqual(["2026-11", false, "11/2026"]);
    await page.open();
    const today = page.piece("month-picker.today");
    expect(today.textContent.trim()).toBe("This month");
    await userEvent.click(today);
    expect(page.value()).toBe("2026-03");
    expect(onvaluecommit.mock.calls.map(([value]) => value)).toEqual(["2026-11", "2026-03"]);
  });

  it("offers no month outside its bounds, and goes a year on with its keys", async () => {
    const page = await pickerPage({ ...month, control: { max: "2027-02" }, initial: "2026-11" });
    await page.open();
    await userEvent.keyboard("{ArrowDown}");
    await expect.poll(page.at).toBe("2027-02-01");
    expect(page.cell("2027-03-01").getAttribute("aria-disabled")).toBe("true");
    await userEvent.keyboard("{Enter}");
    expect(page.value()).toBe("2027-02");
  });
});
