import { afterEach, describe, expect, it, vi } from "vitest";
import { page as browser, userEvent } from "vitest/browser";
import { cleanup } from "vitest-browser-svelte";
import { pickerPage, surface, type Changed, type Opened } from "../picker/picker.fixture.js";
import { nameOf, parts, pointerAway, silence } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";

afterEach(async () => {
  vi.restoreAllMocks();
  cleanup();
  await browser.viewport(1000, 700);
  await pointerAway();
});

const kind = "time-picker";
const text = (row: Element | null | undefined): string => row?.textContent.trim() ?? "";
/** The time of the row that has focus. */
const at = (): string => text(document.activeElement?.closest('[role="option"]'));
const rows = (): HTMLElement[] => parts(document.body, "time-picker.option");
const chosen = (): string[] =>
  rows()
    .filter((row) => row.getAttribute("aria-selected") === "true")
    .map((one) => text(one));
const row = (time: string): HTMLElement => rows().find((one) => text(one) === time) as HTMLElement;

describe("TimePicker, the list", () => {
  it("is a listbox of the day's times, named as the field is, that the button opens", async () => {
    const page = await pickerPage({ kind, initial: "14:30" });
    const button = page.button();
    expect(
      ["aria-haspopup", "aria-expanded", "aria-label"].map((name) => button.getAttribute(name)),
    ).toEqual(["listbox", "false", "Open time list"]);
    await page.open();
    const list = page.piece("time-picker.listbox");
    expect([list.getAttribute("role"), nameOf(list)]).toEqual(["listbox", "Opens at"]);
    expect([button.getAttribute("aria-controls"), button.getAttribute("aria-expanded")]).toEqual([
      list.id,
      "true",
    ]);
    expect(page.piece("time-picker.popup").getAttribute("role")).toBeNull();
    expect([rows().length, text(rows().at(0)), text(rows().at(-1))]).toEqual([
      48,
      "00:00",
      "23:30",
    ]);
    await expect.poll(at).toBe("14:30");
    expect([
      chosen(),
      rows()
        .filter((one) => one.tabIndex === 0)
        .map((one) => text(one)),
    ]).toEqual([["14:30"], ["14:30"]]);
    expect(row("14:30").querySelector("svg")).not.toBeNull();
    // The row it starts on can be seen.
    const [box, focused] = [list, row("14:30")].map((element) => element.getBoundingClientRect());
    expect(focused?.top).toBeGreaterThanOrEqual(box?.top ?? 0);
    expect(focused?.bottom).toBeLessThanOrEqual(box?.bottom ?? 0);
  });
});

describe("TimePicker, what the list holds", () => {
  it("starts on the time nearest a value that is off the step, and selects nothing", async () => {
    const page = await pickerPage({ kind, initial: "14:10", open: true });
    await expect.poll(at).toBe("14:00");
    expect([chosen(), page.value()]).toEqual([[], "14:10"]);
  });

  it("lists what its bounds and its step leave, written as the field writes a time", async () => {
    const control = { min: "08:00", max: "10:00", step: 60, hourCycle: 12 } as const;
    const page = await pickerPage({ kind, control, initial: "09:00", open: true });
    await expect.poll(at).toBe(page.shown());
    expect([rows().length, chosen()]).toEqual([3, [page.shown()]]);
  });

  it("warns about a step that makes a list of hundreds", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    await pickerPage({ kind, control: { step: 1 } });
    expect(warn.mock.calls.flat().join(" ")).toContain("1440 times");
  });
});

describe("TimePicker, the keyboard in the list", () => {
  it("moves with the arrows and the page keys, to the ends, and stops there", async () => {
    const page = await pickerPage({ kind, initial: "14:30", open: true });
    await expect.poll(at).toBe("14:30");
    await userEvent.keyboard("{ArrowDown}");
    expect([at(), "keyboard" in page.piece("time-picker.listbox").dataset]).toEqual([
      "15:00",
      true,
    ]);
    await userEvent.keyboard("{PageUp}");
    expect(at()).toBe("10:00");
    await userEvent.keyboard("{Home}{ArrowUp}");
    expect(at()).toBe("00:00");
    await userEvent.keyboard("{End}{ArrowDown}{PageDown}");
    expect([
      at(),
      rows()
        .filter((one) => one.tabIndex === 0)
        .map((one) => text(one)),
    ]).toEqual(["23:30", ["23:30"]]);
    expect([page.value(), page.isOpen()]).toEqual(["14:30", true]);
  });

  it("goes to a time by typing how it is written", async () => {
    await pickerPage({ kind, initial: "14:30", open: true });
    await expect.poll(at).toBe("14:30");
    await userEvent.keyboard("09");
    expect(at()).toBe("09:00");
  });
});

describe("TimePicker, choosing with the keyboard", () => {
  it("chooses with Enter: the time is settled, and focus is back in the field", async () => {
    const onvaluechange = vi.fn<Changed>();
    const onvaluecommit = vi.fn<Changed>();
    const onopenchange = vi.fn<Opened>();
    const control = { onvaluechange, onvaluecommit, onopenchange };
    const page = await pickerPage({ kind, control, initial: "14:30" });
    await page.type("{Alt>}{ArrowDown}{/Alt}", "minute");
    await expect.poll(at).toBe("14:30");
    await userEvent.keyboard("{ArrowDown}{Enter}");
    await expect.poll(page.isOpen).toBe(false);
    expect([page.value(), page.shown()]).toEqual(["15:00", "15:00"]);
    expect(onvaluechange.mock.calls.map(([value]) => value)).toEqual(["15:00"]);
    expect(onvaluecommit.mock.calls.map(([value]) => value)).toEqual(["15:00"]);
    expect(onopenchange.mock.lastCall).toEqual([false, { reason: "select" }]);
    await expect.poll(page.focused).toBe("minute");
  });

  it("writes a time with seconds where the field has them", async () => {
    const page = await pickerPage({
      kind,
      control: { granularity: "second" },
      initial: "09:00:00",
      open: true,
    });
    await expect.poll(at).toBe("09:00:00");
    await userEvent.keyboard("{ArrowDown}{Enter}");
    expect(page.value()).toBe("09:30:00");
  });
});

describe("TimePicker, the pointer and the field", () => {
  it("takes a press on a time in place of what was half typed, and stays open if told to", async () => {
    const page = await pickerPage({ kind, control: { closeOnSelect: false } });
    await page.type("1");
    expect(page.value()).toBeNull();
    await page.open();
    await userEvent.click(row("09:30"));
    expect([page.value(), page.shown(), page.isOpen(), chosen()]).toEqual([
      "09:30",
      "09:30",
      true,
      ["09:30"],
    ]);
  });

  it("gives the row under a pointer that moves the focus, without a ring", async () => {
    const page = await pickerPage({ kind, initial: "14:30", open: true });
    await expect.poll(at).toBe("14:30");
    await userEvent.keyboard("{ArrowDown}");
    // The first place the pointer is seen at is no move.
    await userEvent.hover(row("13:30"));
    await userEvent.hover(row("14:00"));
    await expect.poll(at).toBe("14:00");
    expect("keyboard" in page.piece("time-picker.listbox").dataset).toBe(false);
  });

  it("shows a time that is typed into the field while it is open", async () => {
    const page = await pickerPage({ kind, initial: "14:30", open: true });
    await expect.poll(at).toBe("14:30");
    await userEvent.click(page.segment("hour"));
    await userEvent.keyboard("0900");
    await expect.poll(chosen).toEqual(["09:00"]);
    expect(page.isOpen()).toBe(true);
  });
});

describe("TimePicker, as a sheet", () => {
  it("keeps its list in a sheet named by the label, with rows a finger can hit", async () => {
    await browser.viewport(390, 700);
    const page = await pickerPage({ kind, initial: "14:30" });
    await page.open();
    const sheet = surface() as HTMLElement;
    expect([sheet.dataset.ui, sheet.getAttribute("role"), nameOf(sheet)]).toEqual([
      "sheet",
      "dialog",
      "Opens at",
    ]);
    const list = page.piece("time-picker.listbox");
    expect([list.getAttribute("role"), nameOf(list), sheet.contains(list)]).toEqual([
      "listbox",
      "Opens at",
      true,
    ]);
    await expect.poll(at).toBe("14:30");
    // The sheet's body scrolls, and has the row it starts on in view.
    const [body, focused] = [page.piece("sheet.body"), row("14:30")].map((element) =>
      element.getBoundingClientRect(),
    );
    expect(focused?.height).toBeGreaterThanOrEqual(44);
    expect(focused?.top).toBeGreaterThanOrEqual(body?.top ?? 0);
    expect(focused?.bottom).toBeLessThanOrEqual(body?.bottom ?? 0);
    await userEvent.click(page.piece("time-picker.clear-action"));
    await expect.poll(page.isOpen).toBe(false);
    expect(page.value()).toBeNull();
  });
});
