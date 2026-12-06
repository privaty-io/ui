import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { cleanup } from "vitest-browser-svelte";
import { pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { focused, rangePage, type Changed } from "./date-range-picker.fixture.js";

afterEach(async () => {
  vi.restoreAllMocks();
  cleanup();
  await pointerAway();
});

const march = { start: "2026-03-07", end: "2026-03-12" };
const whole = { incomplete: false, unavailable: false };

describe("DateRangePicker, the field", () => {
  it("is one group of two dates, each named for what it is, with one tab stop", async () => {
    const page = await rangePage({ control: { error: "Too long." } });
    expect(page.shown()).toBe("dd/mm/yyyy \u2013 dd/mm/yyyy");
    const label = page.root().querySelector("label") as HTMLElement;
    const [input, start, end] = [page.input(), page.group("start"), page.group("end")];
    expect([input.getAttribute("role"), input.getAttribute("aria-labelledby")]).toEqual([
      "group",
      label.id,
    ]);
    expect([start, end].map((group) => group.getAttribute("aria-label"))).toEqual([
      "Start date",
      "End date",
    ]);
    expect(start.getAttribute("aria-labelledby")).toBe(`${start.id} ${label.id}`);
    const day = page.segment("end", "day");
    expect([day.getAttribute("aria-label"), day.getAttribute("aria-labelledby")]).toEqual([
      "Day, End date",
      `${day.id} ${label.id}`,
    ]);
    expect(page.segments().map((segment) => segment.tabIndex)).toEqual([0, -1, -1, -1, -1, -1]);
    const error = page.root().querySelector('[data-ui="field.error"]') as HTMLElement;
    expect(page.segments().map((segment) => segment.getAttribute("aria-describedby"))).toEqual([
      error.id,
      ...Array.from({ length: 5 }, () => null),
    ]);
    expect(page.piece("date-range-picker.separator").getAttribute("aria-hidden")).toBe("true");
  });
});

describe("DateRangePicker, typing across two dates", () => {
  it("is typed through from the start into the end, and reports an end that is missing", async () => {
    const onvaluechange = vi.fn<Changed>();
    const page = await rangePage({ control: { onvaluechange } });
    await page.type("07032026");
    expect([page.value(), focused()]).toEqual([{ start: "2026-03-07", end: null }, "end day"]);
    expect(onvaluechange.mock.lastCall).toEqual([
      { start: "2026-03-07", end: null },
      { incomplete: true, unavailable: false },
    ]);
    expect("incomplete" in page.root().dataset).toBe(true);
    await userEvent.keyboard("12032026");
    expect([page.value(), page.shown()]).toEqual([march, "07/03/2026 \u2013 12/03/2026"]);
    expect(onvaluechange.mock.lastCall).toEqual([march, whole]);
    expect(["incomplete" in page.root().dataset, "filled" in page.root().dataset]).toEqual([
      false,
      true,
    ]);
  });

  it("crosses from one date to the other with the arrows, and with Backspace", async () => {
    const page = await rangePage({ initial: { start: "2026-03-07", end: null } });
    await page.type("{ArrowRight}", "start", "year");
    expect(focused()).toBe("end day");
    expect(page.segments().map((segment) => segment.tabIndex)).toEqual([-1, -1, -1, 0, -1, -1]);
    await userEvent.keyboard("{ArrowLeft}");
    expect(focused()).toBe("start year");
    await userEvent.keyboard("{ArrowRight}{Backspace}");
    expect([focused(), page.value()]).toEqual(["start year", { start: "2026-03-07", end: null }]);
  });

  it("has two tab stops: the dates, then the button", async () => {
    const page = await rangePage({ initial: march });
    await page.type("{Tab}", "end", "month");
    expect(document.activeElement).toBe(page.button());
    await userEvent.tab({ shift: true });
    expect(focused()).toBe("end month");
  });
});

describe("DateRangePicker, settling", () => {
  it("keeps two dates as they are typed, and puts them in order when it is left", async () => {
    const onvaluechange = vi.fn<Changed>();
    const onvaluecommit = vi.fn<Changed>();
    const page = await rangePage({ control: { onvaluechange, onvaluecommit } });
    await page.type("1203202607032026");
    expect(page.value()).toEqual({ start: "2026-03-12", end: "2026-03-07" });
    expect(onvaluecommit).not.toHaveBeenCalled();
    await userEvent.tab();
    await userEvent.tab();
    expect([page.value(), page.shown()]).toEqual([march, "07/03/2026 \u2013 12/03/2026"]);
    expect(onvaluechange.mock.lastCall).toEqual([march, whole]);
    expect(onvaluecommit.mock.calls).toEqual([[march, whole]]);
  });

  it("empties both dates with its clear button, and says so once", async () => {
    const onvaluechange = vi.fn<Changed>();
    const onvaluecommit = vi.fn<Changed>();
    const page = await rangePage({ control: { onvaluechange, onvaluecommit }, initial: march });
    await userEvent.click(page.piece("date-range-picker.clear"));
    const empty = { start: null, end: null };
    expect([page.value(), focused()]).toEqual([empty, "start day"]);
    expect(onvaluechange.mock.calls).toEqual([[empty, whole]]);
    expect(onvaluecommit.mock.calls).toEqual([[empty, whole]]);
    expect(page.container.querySelector('[data-ui="date-range-picker.clear"]')).toBeNull();
  });
});

describe("DateRangePicker, the clipboard and bounds", () => {
  it.for([
    ["2026-04-01", "end", { start: "2026-03-07", end: "2026-04-01" }],
    ["2026-04-01", "start", { start: "2026-04-01", end: "2026-03-12" }],
    ["2026-04-01/2026-04-09", "end", { start: "2026-04-01", end: "2026-04-09" }],
    ["2026-04-01T10:30", "end", { start: "2026-03-07", end: "2026-04-01" }],
    ["01/04/2026 \u2013 09/04/2026", "start", { start: "2026-04-01", end: "2026-04-09" }],
    ["sometime in April", "start", march],
  ] as const)("reads a pasted %j, in the %s, as %j", async ([text, end, value]) => {
    const onvaluechange = vi.fn<Changed>();
    const page = await rangePage({ control: { onvaluechange }, initial: march });
    page.paste(text, end);
    await expect.poll(page.value).toEqual(value);
    expect(onvaluechange.mock.calls.length).toBe(text.startsWith("some") ? 0 : 1);
  });

  it("copies both dates as they are written, in a form it reads back", async () => {
    const page = await rangePage({ initial: march });
    expect(page.copy()).toBe("07/03/2026 \u2013 12/03/2026");
  });

  it("reports a date its bounds rule out, whichever end it is", async () => {
    const page = await rangePage({ control: { min: "2026-03-05" }, initial: march });
    await page.type("{ArrowDown}{ArrowDown}{ArrowDown}");
    expect([page.value()?.start, "unavailable" in page.root().dataset]).toEqual([
      "2026-03-04",
      true,
    ]);
  });
});

describe("DateRangePicker, in a form and in a narrow box", () => {
  it("submits each end under its own name, in order, and resets to its default", async () => {
    const control = { startName: "from", endName: "to", defaultValue: march };
    const page = await rangePage({ control, form: true });
    await page.type("1504202601042026{Enter}");
    expect(page.submitted()).toBe('[["from","2026-04-01"],["to","2026-04-15"]]');
    await page.press("reset");
    await expect.poll(page.value).toEqual(march);
    await page.type("{Delete}", "end", "day");
    await page.press("submit");
    expect(page.submitted()).toBe('[["from","2026-03-07"],["to",""]]');
  });

  it("puts the end under the start where both do not fit, and grows", async () => {
    const wide = await rangePage({ initial: march });
    const height = wide.control().getBoundingClientRect().height;
    cleanup();
    const page = await rangePage({ initial: march, width: "14rem" });
    const [start, end] = (["start", "end"] as const).map((which) =>
      page.group(which).getBoundingClientRect(),
    );
    expect(end?.top).toBeGreaterThanOrEqual(start?.bottom ?? 0);
    expect(page.control().getBoundingClientRect().height).toBeGreaterThan(height);
    expect(page.control().scrollWidth).toBeLessThanOrEqual(page.control().clientWidth);
  });
});

describe("DateRangePicker, a range that cannot be changed", () => {
  it("takes no focus, and opens nothing, while disabled", async () => {
    const page = await rangePage({ control: { disabled: true }, initial: march });
    expect((page.button() as HTMLButtonElement).disabled).toBe(true);
    expect(page.segments().map((segment) => segment.tabIndex)).toEqual(
      Array.from({ length: 6 }, () => -1),
    );
    expect("disabled" in page.root().dataset).toBe(true);
  });

  it("is read and not changed, by keys or by its calendar, while read-only", async () => {
    const page = await rangePage({ control: { readonly: true }, initial: march });
    await page.type("{ArrowUp}15{Backspace}{Alt>}{ArrowDown}{/Alt}");
    await userEvent.click(page.button(), { force: true });
    expect([page.value(), page.isOpen(), page.button().getAttribute("aria-disabled")]).toEqual([
      march,
      false,
      "true",
    ]);
    expect(page.container.querySelector('[data-ui="date-range-picker.clear"]')).toBeNull();
  });
});
