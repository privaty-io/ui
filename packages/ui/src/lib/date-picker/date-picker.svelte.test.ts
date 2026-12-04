import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { cleanup } from "vitest-browser-svelte";
import { pickerPage, surface, type Changed, type Opened } from "../picker/picker.fixture.js";
import { byId, nameOf, pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";

afterEach(async () => {
  vi.restoreAllMocks();
  cleanup();
  await pointerAway();
});

describe("DatePicker, closed", () => {
  it("is a date field with a button at its end that says what it opens", async () => {
    const page = await pickerPage({ initial: "2026-03-07" });
    expect(page.shown()).toBe("07/03/2026");
    const button = page.button();
    expect(
      ["aria-label", "aria-haspopup", "aria-expanded", "aria-controls", "type"].map((name) =>
        button.getAttribute(name),
      ),
    ).toEqual(["Open calendar", "dialog", "false", null, "button"]);
    expect(surface()).toBeNull();
    expect(page.segments().map((segment) => segment.getAttribute("aria-keyshortcuts"))).toEqual(
      Array.from({ length: 3 }, () => "Backspace Delete Alt+ArrowDown"),
    );
    expect("open" in page.root().dataset).toBe(false);
  });

  it("has two tab stops: the segments, then the button", async () => {
    const page = await pickerPage({ initial: "2026-03-07" });
    await page.type("{Tab}");
    expect(document.activeElement).toBe(page.button());
    await userEvent.tab();
    expect(document.activeElement?.textContent).toBe("After");
  });

  it("does not open because the field is pressed or typed into", async () => {
    const page = await pickerPage();
    await userEvent.click(page.group());
    await userEvent.keyboard("07032026{ArrowDown}");
    expect([page.value(), page.isOpen()]).toEqual(["2025-03-07", false]);
  });

  it.for([
    [{ readonly: true }, "true", false],
    [{ disabled: true }, null, true],
  ] as const)("has a button that opens nothing with %j", async ([control, marked, disabled]) => {
    const page = await pickerPage({ control, initial: "2026-03-07" });
    const button = page.button() as HTMLButtonElement;
    expect([button.getAttribute("aria-disabled"), button.disabled]).toEqual([marked, disabled]);
    await userEvent.click(button, { force: true });
    if (!disabled) await page.type("{Alt>}{ArrowDown}{/Alt}");
    expect(page.isOpen()).toBe(false);
    expect(page.segment("day").getAttribute("aria-keyshortcuts") ?? "").not.toContain("Alt");
  });
});

describe("DatePicker, opening", () => {
  it("opens a dialog named as the field is, with focus on the day of the value", async () => {
    const page = await pickerPage({ initial: "2026-05-20" });
    await page.open();
    const popup = page.piece("date-picker.popup");
    expect(popup).toBe(surface());
    expect([popup.getAttribute("role"), popup.dataset.presentation]).toEqual(["dialog", "popover"]);
    expect(nameOf(popup)).toBe("Born");
    expect(nameOf(page.piece("calendar.control"))).toBe("Born");
    expect(page.button().getAttribute("aria-controls")).toBe(popup.id);
    expect(byId(popup.id)).toBe(popup);
    expect([page.at(), page.selected()]).toEqual(["2026-05-20", ["2026-05-20"]]);
    expect("open" in page.root().dataset).toBe(true);
  });

  it("starts on today while the field is empty or not complete", async () => {
    const page = await pickerPage();
    await page.type("12");
    await page.open();
    expect([page.at(), page.selected()]).toEqual(["2026-03-18", []]);
  });

  it("opens for Alt+ArrowDown in a segment, and gives focus back to that segment", async () => {
    const onopenchange = vi.fn<Opened>();
    const page = await pickerPage({ control: { onopenchange }, initial: "2026-05-20" });
    await page.type("{Alt>}{ArrowDown}{/Alt}", "year");
    await expect.poll(page.at).toBe("2026-05-20");
    expect(page.value()).toBe("2026-05-20");
    await userEvent.keyboard("{ArrowRight}{Escape}");
    await expect.poll(page.focused).toBe("year");
    expect([page.isOpen(), page.value()]).toEqual([false, "2026-05-20"]);
    expect(onopenchange.mock.calls).toEqual([
      [true, { reason: "trigger" }],
      [false, { reason: "escape" }],
    ]);
  });
});

describe("DatePicker, closing and opening again", () => {
  it("closes for Alt+ArrowUp as for Escape, and for the button", async () => {
    const page = await pickerPage({ open: true });
    await userEvent.keyboard("{Alt>}{ArrowUp}{/Alt}");
    await expect.poll(page.isOpen).toBe(false);
    await expect.poll(page.focused).toBe("day");
    await page.open();
    await userEvent.click(page.button());
    expect(page.isOpen()).toBe(false);
  });

  it("opens on the month of the value again, wherever it was left", async () => {
    const page = await pickerPage({ initial: "2026-05-20" });
    await page.open();
    await userEvent.click(page.piece("calendar.next"));
    await expect.poll(() => page.cell("2026-06-20").dataset.outside).toBeUndefined();
    await userEvent.keyboard("{Escape}");
    await page.open();
    expect(page.at()).toBe("2026-05-20");
  });
});

describe("DatePicker, picking", () => {
  it("writes the day that is pressed, settles it, closes and returns to the field", async () => {
    const onvaluechange = vi.fn<Changed>();
    const onvaluecommit = vi.fn<Changed>();
    const onopenchange = vi.fn<Opened>();
    const page = await pickerPage({ control: { onvaluechange, onvaluecommit, onopenchange } });
    await page.type("12");
    await page.open();
    await userEvent.click(page.cell("2026-03-27"));
    const detail = { incomplete: false, unavailable: false };
    expect([page.value(), page.shown()]).toEqual(["2026-03-27", "27/03/2026"]);
    expect(onvaluechange.mock.calls).toEqual([["2026-03-27", detail]]);
    expect(onvaluecommit.mock.calls).toEqual([["2026-03-27", detail]]);
    expect(onopenchange.mock.lastCall).toEqual([false, { reason: "select" }]);
    // The segment the typing had moved on to.
    await expect.poll(page.focused).toBe("month");
    expect(surface()).toBeNull();
  });

  it("picks with the keyboard, and closes for the day that is chosen already", async () => {
    const onvaluecommit = vi.fn<Changed>();
    const page = await pickerPage({
      control: { onvaluecommit },
      initial: "2026-05-20",
      open: true,
    });
    await userEvent.keyboard("{ArrowDown}{Enter}");
    expect([page.value(), page.isOpen()]).toEqual(["2026-05-27", false]);
    await page.type("{Alt>}{ArrowDown}{/Alt}");
    await expect.poll(page.at).toBe("2026-05-27");
    await userEvent.keyboard(" ");
    expect([page.value(), page.isOpen(), onvaluecommit.mock.calls.length]).toEqual([
      "2026-05-27",
      false,
      1,
    ]);
  });
});

describe("DatePicker, its options and its bounds", () => {
  it("stays open with closeOnSelect off, and has a Today action that picks today", async () => {
    const page = await pickerPage({ control: { closeOnSelect: false, todayButton: true } });
    await page.open();
    await userEvent.click(page.cell("2026-03-27"));
    expect([page.value(), page.isOpen()]).toEqual(["2026-03-27", true]);
    const today = page.piece("date-picker.today");
    expect([today.textContent.trim(), today.closest('[data-ui="date-picker.footer"]')]).toEqual([
      "Today",
      page.piece("date-picker.footer"),
    ]);
    await userEvent.click(today);
    expect([page.value(), page.selected()]).toEqual(["2026-03-18", ["2026-03-18"]]);
  });

  it("offers nothing outside the bounds, today included", async () => {
    const control = { min: "2026-03-20", max: "2026-03-25", todayButton: true };
    const page = await pickerPage({ control, initial: "2026-03-22", open: true });
    expect(
      ["2026-03-19", "2026-03-20", "2026-03-25", "2026-03-26"].map((day) =>
        page.cell(day).getAttribute("aria-disabled"),
      ),
    ).toEqual(["true", null, null, "true"]);
    expect((page.piece("date-picker.today") as HTMLButtonElement).disabled).toBe(true);
    await userEvent.click(page.cell("2026-03-19"), { force: true });
    expect([page.value(), page.isOpen()]).toEqual(["2026-03-22", true]);
  });
});
