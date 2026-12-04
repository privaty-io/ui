import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { segmentedPage, type Changed } from "../segments/segmented.fixture.js";
import { pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";

afterEach(async () => {
  vi.restoreAllMocks();
  await pointerAway();
});

const pad = (value: number): string => String(value).padStart(2, "0");
const weekend = (day: string): boolean => day === "2026-03-14";

describe("DateInput, the keys of a segment", () => {
  it.for([
    ["2026-12-31", "day", "{ArrowUp}", "2026-12-01"],
    ["2026-12-31", "month", "{ArrowUp}", "2026-01-31"],
    ["2026-03-01", "day", "{ArrowDown}", "2026-03-31"],
    ["2026-12-15", "day", "{PageUp}", "2026-12-22"],
    ["2026-12-15", "month", "{PageDown}", "2026-09-15"],
    ["2026-12-15", "year", "{PageUp}", "2036-12-15"],
    ["2026-02-15", "day", "{End}", "2026-02-28"],
    ["2026-12-15", "month", "{Home}", "2026-01-15"],
    ["2026-12-15", "year", "{Home}", "0100-12-15"],
  ] as const)("from %s, in the %s, %s gives %s", async ([initial, into, keys, value]) => {
    const page = await segmentedPage({ initial });
    await page.type(keys, into);
    expect([page.value(), page.focused()]).toEqual([value, into]);
  });

  it("starts an empty segment from today", async () => {
    const page = await segmentedPage();
    await page.type("{ArrowUp}{ArrowRight}{ArrowDown}{ArrowRight}{ArrowUp}");
    const now = new Date();
    expect(page.shown()).toBe(
      `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${String(now.getFullYear())}`,
    );
  });
});

describe("DateInput, the keys that move and erase", () => {
  it("moves between its segments with the arrows and a separator, and stops at the ends", async () => {
    const page = await segmentedPage();
    await page.type("{ArrowLeft}");
    expect(page.focused()).toBe("day");
    await userEvent.keyboard("/");
    expect(page.focused()).toBe("day");
    await userEvent.keyboard("1.");
    expect([page.focused(), page.shown()]).toEqual(["month", "01/mm/yyyy"]);
    await userEvent.keyboard("{ArrowRight}{ArrowRight}");
    expect(page.focused()).toBe("year");
  });

  it("takes a digit off with Backspace, and goes back from an empty segment", async () => {
    const page = await segmentedPage({ initial: "2026-03-07" });
    await page.type("{Backspace}", "year");
    expect([page.shown(), page.value()]).toEqual(["07/03/0202", null]);
    await userEvent.keyboard("7");
    expect(page.value()).toBe("2027-03-07");
    await userEvent.keyboard("{Backspace}{Backspace}{Backspace}{Backspace}");
    expect([page.shown(), page.focused()]).toEqual(["07/03/yyyy", "year"]);
    await userEvent.keyboard("{Backspace}");
    expect(page.focused()).toBe("month");
    await userEvent.keyboard("{Delete}");
    expect(page.shown()).toBe("07/mm/yyyy");
  });
});

describe("DateInput, the clipboard and its bounds", () => {
  it.for([
    ["2026-03-07", "2026-03-07"],
    ["7/3/2026", "2026-03-07"],
    [" 07.03.26 ", "2026-03-07"],
    ["2026-03-07T10:15", "2026-03-07"],
    ["next Friday", "2025-01-01"],
  ] as const)("reads a pasted %j as %s", async ([text, value]) => {
    const page = await segmentedPage({ initial: "2025-01-01" });
    page.paste(text, page.segment("year"));
    await expect.poll(page.value).toBe(value);
  });

  it("copies the date as it shows it", async () => {
    const page = await segmentedPage({ initial: "2026-03-07", locale: "en-US" });
    expect(page.copy()).toBe("03/07/2026");
  });

  it("keeps a date its bounds rule out, and reports it without an error of its own", async () => {
    const onvaluechange = vi.fn<Changed>();
    const page = await segmentedPage({
      control: { onvaluechange, min: "2026-03-10", isDateDisabled: weekend },
      initial: "2026-03-13",
    });
    expect("unavailable" in page.root().dataset).toBe(false);
    await page.type("{ArrowUp}");
    expect(onvaluechange.mock.calls).toEqual([
      ["2026-03-14", { incomplete: false, unavailable: true }],
    ]);
    expect("unavailable" in page.root().dataset).toBe(true);
    expect(page.root().querySelector('[data-ui="field.error"]')).toBeNull();
    await page.type("09");
    expect([page.value(), "unavailable" in page.root().dataset]).toEqual(["2026-03-09", true]);
  });
});
