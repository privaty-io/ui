import { afterEach, describe, expect, it, vi } from "vitest";
import { page as browser, userEvent } from "vitest/browser";
import { cleanup } from "vitest-browser-svelte";
import { pickerPage, surface, type Changed, type Opened } from "../picker/picker.fixture.js";
import { nameOf, pointerAway, px } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";

afterEach(async () => {
  vi.restoreAllMocks();
  cleanup();
  await browser.viewport(1000, 700);
  await pointerAway();
});

const july = (): HTMLElement | undefined =>
  [...document.querySelectorAll<HTMLElement>('[role="option"]')].find(
    (option) => option.textContent.trim() === "July",
  );

describe("DatePicker, the field beside its popup", () => {
  it("stays open while the field is typed into, and shows what is typed", async () => {
    const onvaluecommit = vi.fn<Changed>();
    const page = await pickerPage({ control: { onvaluecommit }, open: true });
    await userEvent.click(page.segment("day"));
    await userEvent.keyboard("07052027");
    // The calendar follows a frame later.
    await expect.poll(page.selected).toEqual(["2027-05-07"]);
    expect([page.isOpen(), page.value()]).toEqual([true, "2027-05-07"]);
    // Between the field and its popup nothing was left, so nothing is settled yet.
    page.cell("2027-05-07").focus();
    expect(onvaluecommit).not.toHaveBeenCalled();
    // The button after the field stands under the popup: focus is given to it.
    page.container.querySelector<HTMLElement>('[data-test="after"]')?.focus();
    await expect.poll(page.isOpen).toBe(false);
    expect(onvaluecommit.mock.calls.map(([value]) => value)).toEqual(["2027-05-07"]);
  });

  it("closes when Tab leaves the popup, and goes on from the button", async () => {
    const onopenchange = vi.fn<Opened>();
    const page = await pickerPage({ control: { onopenchange }, initial: "2026-05-20", open: true });
    await expect.poll(page.at).toBe("2026-05-20");
    await userEvent.tab();
    await expect.poll(page.isOpen).toBe(false);
    expect(document.activeElement?.textContent).toBe("After");
    expect(onopenchange.mock.lastCall).toEqual([false, { reason: "focus-out" }]);
  });

  it("stays open while a select of the calendar's header is used", async () => {
    const page = await pickerPage({ initial: "2026-05-20", open: true });
    await userEvent.click(page.piece("calendar.month-select"));
    await expect.poll(july).toBeDefined();
    await userEvent.click(july() as HTMLElement);
    await expect.poll(() => page.cell("2026-07-15").dataset.outside).toBeUndefined();
    expect([page.isOpen(), page.value()]).toEqual([true, "2026-05-20"]);
  });

  it("closes when the field can no longer be changed", async () => {
    const page = await pickerPage({ initial: "2026-05-20", open: true });
    await page.update({ control: { readonly: true } });
    await expect.poll(page.isOpen).toBe(false);
    expect(surface()).toBeNull();
  });
});

describe("DatePicker, as a sheet", () => {
  it("is a modal sheet with the label as its heading, and the calendar as wide as it", async () => {
    await browser.viewport(390, 700);
    const page = await pickerPage({ initial: "2026-05-20" });
    await page.open();
    const sheet = surface() as HTMLElement;
    expect([sheet.dataset.ui, sheet.getAttribute("aria-modal"), nameOf(sheet)]).toEqual([
      "sheet",
      "true",
      "Born",
    ]);
    const popup = page.piece("date-picker.popup");
    expect([popup.getAttribute("role"), sheet.contains(popup)]).toEqual([null, true]);
    expect(page.at()).toBe("2026-05-20");
    const body = page.piece("sheet.body");
    const control = page.piece("calendar.control");
    const inner = body.clientWidth - 2 * px(getComputedStyle(body).paddingLeft);
    expect(Math.abs(control.getBoundingClientRect().width - inner)).toBeLessThan(1);
    const cells = ["2026-05-18", "2026-05-24"].map((day) => page.cell(day).getBoundingClientRect());
    expect(
      Math.abs((cells.at(1)?.right ?? 0) - control.getBoundingClientRect().right),
    ).toBeLessThan(1);
    expect(cells.at(0)?.width).toBeGreaterThan(44);
    expect(cells.at(0)?.height).toBeGreaterThanOrEqual(44);
  });

  it("offers to clear in its footer, and gives focus back when it is closed", async () => {
    const page = await pickerPage({ control: { presentation: "sheet" }, initial: "2026-05-20" });
    await page.type("{Alt>}{ArrowDown}{/Alt}", "month");
    await expect.poll(page.at).toBe("2026-05-20");
    await userEvent.click(page.piece("sheet.close"));
    await expect.poll(page.focused).toBe("month");
    await page.open();
    const clear = page.piece("date-picker.clear-action");
    expect([clear.textContent.trim(), clear.closest('[data-ui="sheet.footer"]') !== null]).toEqual([
      "Clear",
      true,
    ]);
    await userEvent.click(clear);
    await expect.poll(page.isOpen).toBe(false);
    expect([page.value(), page.shown()]).toEqual([null, "dd/mm/yyyy"]);
  });
});

describe("DatePicker, in a form", () => {
  it("submits one date, whatever is done in the calendar, and resets to its default", async () => {
    const control = { name: "born", defaultValue: "1990-05-17" };
    const page = await pickerPage({ control, initial: "2026-03-07", form: true });
    await page.open();
    await userEvent.keyboard("{PageDown}{Enter}");
    expect([page.value(), page.submitted()]).toEqual(["2026-04-07", ""]);
    await page.press("submit");
    expect(page.submitted()).toBe('[["born","2026-04-07"]]');
    await page.press("reset");
    await expect.poll(page.value).toBe("1990-05-17");
    await page.type("{Enter}");
    expect(page.submitted()).toBe('[["born","1990-05-17"]]');
  });
});
