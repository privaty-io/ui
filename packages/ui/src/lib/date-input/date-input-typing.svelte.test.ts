import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { segmentedPage, type Changed } from "../segments/segmented.fixture.js";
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
  clearAnnouncements();
  await pointerAway();
});

const whole = { incomplete: false, unavailable: false };
const half = { incomplete: true, unavailable: false };

describe("DateInput, digits", () => {
  it("fills a date from eight digits, and says so once", async () => {
    const onvaluechange = vi.fn<Changed>();
    const page = await segmentedPage({ control: { onvaluechange } });
    await page.type("0703202");
    expect([page.shown(), page.value()]).toEqual(["07/03/0202", null]);
    expect("incomplete" in page.root().dataset).toBe(true);
    await userEvent.keyboard("6");
    expect([page.shown(), page.value(), page.focused()]).toEqual([
      "07/03/2026",
      "2026-03-07",
      "year",
    ]);
    expect(onvaluechange.mock.calls).toEqual([["2026-03-07", whole]]);
    expect("filled" in page.root().dataset).toBe(true);
    // What the browser would have written never got in.
    expect(page.segments().map((segment) => segment.childNodes.length)).toEqual([1, 1, 1]);
  });

  it.for([
    ["month", "4", "dd/04/yyyy", "year"],
    ["month", "1", "dd/01/yyyy", "month"],
    ["month", "15", "dd/05/yyyy", "year"],
    ["day", "3", "03/mm/yyyy", "day"],
    ["day", "32", "02/mm/yyyy", "day"],
    ["day", "00", "dd/mm/yyyy", "day"],
    ["day", "9", "09/mm/yyyy", "month"],
  ] as const)("in the %s, %s shows %s and leaves the focus on the %s", async (row) => {
    const [into, keys, shown, focused] = row;
    const page = await segmentedPage();
    await page.type(keys, into);
    expect([page.shown(), page.focused()]).toEqual([shown, focused]);
  });
});

describe("DateInput, what it reports while it is typed into", () => {
  it("says each change of a date that is complete, and when it stops being one", async () => {
    const onvaluechange = vi.fn<Changed>();
    const page = await segmentedPage({ control: { onvaluechange }, initial: "2026-03-07" });
    await page.type("{ArrowUp}{ArrowRight}{Delete}");
    expect(page.value()).toBeNull();
    await userEvent.keyboard("12");
    expect(onvaluechange.mock.calls).toEqual([
      ["2026-03-08", whole],
      [null, half],
      ["2026-01-08", whole],
      ["2026-12-08", whole],
    ]);
  });

  it("reads a year of two digits when its segment is left", async () => {
    const page = await segmentedPage();
    await page.type("070326");
    expect([page.shown(), page.value()]).toEqual(["07/03/0026", null]);
    await userEvent.keyboard("{ArrowLeft}");
    expect([page.shown(), page.value()]).toEqual(["07/03/2026", "2026-03-07"]);
    await page.type("95", "year");
    await userEvent.tab();
    expect(page.value()).toBe("1995-03-07");
  });
});

describe("DateInput, a day that does not exist", () => {
  it("is lowered to the last of its month, and the date is announced", async () => {
    const page = await segmentedPage({ initial: "2026-03-31" });
    await page.type("4", "month");
    expect([page.shown(), page.value()]).toEqual(["30/04/2026", "2026-04-30"]);
    await expect.poll(() => announced().at(-1)).toBe("Changed to 30 April 2026");
    const leap = await segmentedPage({ initial: "2024-02-29" });
    await leap.type("{ArrowUp}", "year");
    expect(leap.value()).toBe("2025-02-28");
  });

  it("waits for the whole year before it judges the 29th of February", async () => {
    const page = await segmentedPage();
    await page.type("29022024");
    expect(page.value()).toBe("2024-02-29");
  });
});

describe("DateInput, commit", () => {
  it("reports on leaving the box and on Enter, not between its segments", async () => {
    const onvaluecommit = vi.fn<Changed>();
    const page = await segmentedPage({ control: { onvaluecommit } });
    await page.type("0703");
    expect(onvaluecommit).not.toHaveBeenCalled();
    await userEvent.tab();
    expect(onvaluecommit.mock.calls).toEqual([[null, half]]);
    await page.type("2026{Enter}", "year");
    expect(onvaluecommit.mock.calls.at(-1)).toEqual(["2026-03-07", whole]);
    await userEvent.keyboard("{Enter}");
    await userEvent.tab();
    expect(onvaluecommit).toHaveBeenCalledTimes(2);
  });

  it("takes the digits of what an input method composed, and puts its own text back", async () => {
    const page = await segmentedPage();
    const day = page.segment("day");
    day.focus();
    day.textContent = "dd1x2";
    day.dispatchEvent(new CompositionEvent("compositionend", { data: "1x2", bubbles: true }));
    // The letter between them means nothing to a day.
    await expect.poll(page.shown).toBe("12/mm/yyyy");
    expect([day.textContent, page.focused()]).toEqual(["12", "month"]);
  });
});

describe("DateInput, commit and a value from outside", () => {
  it("reports no date that a script set, and goes by what was there when the user began", async () => {
    const onvaluecommit = vi.fn<Changed>();
    const page = await segmentedPage({ control: { onvaluecommit } });
    page.set("2026-03-07");
    await expect.poll(page.value).toBe("2026-03-07");
    page.segment("day").focus();
    await userEvent.tab();
    expect(onvaluecommit).not.toHaveBeenCalled();
    await page.type("{ArrowUp}", "year");
    await userEvent.tab();
    expect(onvaluecommit.mock.calls).toEqual([["2027-03-07", whole]]);
  });
});
