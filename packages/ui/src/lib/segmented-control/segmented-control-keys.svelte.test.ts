import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { formOf } from "../field/hosts.fixture.js";
import { part, pointerAway, still } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import {
  Bar,
  bars,
  type Change,
  chosenOf,
  focused,
  indicatorOff,
  segmentOf,
  segmentsOf,
  stops,
} from "./segmented-control.fixture.js";

afterEach(async () => {
  vi.restoreAllMocks();
  await pointerAway();
});

describe("SegmentedControl keys", () => {
  // Day, Week, Month. Focus starts on Week, which is chosen.
  it.for([
    ["{ArrowRight}", "Month"],
    ["{ArrowRight}{ArrowRight}", "Day"],
    ["{ArrowLeft}", "Day"],
    ["{ArrowLeft}{ArrowLeft}", "Month"],
    ["{ArrowDown}", "Month"],
    ["{ArrowUp}", "Day"],
    ["{Home}", "Day"],
    ["{End}", "Month"],
    ["{Control>}{ArrowRight}{/Control}", "Week"],
  ] as const)("goes for %s to %s, and chooses it", async ([keys, to]) => {
    const [root] = await bars([{ value: "Week" }]);
    segmentOf(root, "Week").focus();
    await userEvent.keyboard(keys);
    expect(focused()).toBe(to);
    expect(chosenOf(root)).toBe(to);
  });

  it("skips a disabled option, and reports each choice a key makes", async () => {
    const onvaluechange = vi.fn<Change>();
    const options = ["Day", { value: "Week", label: "Week", disabled: true }, "Month"];
    const [root] = await bars([{ options, value: "Day", onvaluechange }]);
    segmentOf(root, "Day").focus();
    await userEvent.keyboard("{ArrowRight}{ArrowRight}{End}");
    expect(onvaluechange.mock.calls.map(([value]) => value)).toEqual(["Month", "Day", "Month"]);
  });

  it("chooses the focused segment for Space while nothing is chosen", async () => {
    const [root] = await bars([{}]);
    segmentOf(root, "Day").focus();
    await userEvent.keyboard(" ");
    expect(chosenOf(root)).toBe("Day");
  });

  it("is one tab stop: left with Tab, and entered at the chosen segment from either side", async () => {
    const [first, second] = await bars([{ value: "Week" }, {}]);
    segmentOf(first, "Week").focus();
    await expect.poll(() => stops(first)).toEqual([-1, 0, -1]);
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(segmentOf(second, "Day"));
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
    expect(document.activeElement).toBe(segmentOf(first, "Week"));
  });
});

function widths(root: HTMLElement): number[] {
  return segmentsOf(root).map((segment) => Math.round(segment.getBoundingClientRect().width));
}

describe("SegmentedControl and its indicator", () => {
  it("stands at the chosen segment, goes to a new choice, and is gone while nothing is chosen", async () => {
    const [root, empty] = await bars([{ value: "Day" }, {}]);
    still(root);
    await expect.poll(() => "indicator" in root.dataset).toBe(true);
    expect(indicatorOff(root)).toBeLessThanOrEqual(1);
    await userEvent.click(segmentOf(root, "Month"));
    await expect.poll(() => indicatorOff(root)).toBeLessThanOrEqual(1);
    expect("indicator" in empty.dataset).toBe(false);
    expect(indicatorOff(empty)).toBeNull();
    expect(part(root, "segmented-control.indicator").getAttribute("aria-hidden")).toBe("true");
  });

  it("is as wide as its segments, each as wide as its text, and shares a width it is given", async () => {
    const [fit, full] = await bars([{ value: "Day" }, { value: "Day", class: "w-full" }], {
      class: "w-120",
    });
    expect(fit.getBoundingClientRect().width).toBeLessThan(300);
    expect(widths(fit)[0]).toBeLessThan(widths(fit)[2] ?? 0);
    expect(full.getBoundingClientRect().width).toBe(480);
    expect(new Set(widths(full)).size).toBe(1);
    await expect.poll(() => indicatorOff(full)).toBeLessThanOrEqual(1);
  });
});

describe("SegmentedControl and the room it has", () => {
  it("keeps a long message from widening it", async () => {
    const [root] = await bars([
      { options: ["On", "Off"], error: "Choose whether it is on or off." },
    ]);
    const bar = part(root, "segmented-control.control").getBoundingClientRect().width;
    expect(root.getBoundingClientRect().width).toBe(bar);
    expect(part(root, "field.error").getBoundingClientRect().width).toBeLessThanOrEqual(bar);
  });

  it("scrolls in its own box when the segments do not fit, with the chosen one in view", async () => {
    const options = ["January", "February", "March", "April", "May", "June"];
    const [root] = await bars([{ options, value: "June" }], { class: "w-48" });
    const bar = part(root, "segmented-control.control");
    await expect.poll(() => "scrolls" in bar.dataset).toBe(true);
    expect(getComputedStyle(bar).overflowX).toBe("auto");
    expect(new Set(segmentsOf(root).map((segment) => segment.offsetTop)).size).toBe(1);
    const inView = (): boolean =>
      segmentOf(root, "June").getBoundingClientRect().right <= bar.getBoundingClientRect().right;
    await expect.poll(inView).toBe(true);
    // The marks follow the scrolling.
    await expect
      .poll(() => Object.keys(bar.dataset).filter((key) => key.startsWith("overflow")))
      .toEqual(["overflowLeft"]);
  });
});

describe("SegmentedControl in a form", () => {
  it("submits its value as text, nothing when disabled, and goes back to where it started on a reset", async () => {
    const { container, onsend, press } = await formOf(Bar, [
      { name: "period", options: ["Day", "Week"], value: "Day" },
      { name: "none", options: ["Day", "Week"] },
      { name: "off", options: ["Day"], value: "Day", disabled: true },
      { name: "locked", options: ["Day"], value: "Day", readonly: true },
    ]);
    const first = part(container, "segmented-control");
    await userEvent.click(segmentOf(first, "Week"));
    await press("Submit");
    const sent = [
      ["none", ""],
      ["locked", "Day"],
    ];
    expect(onsend).toHaveBeenLastCalledWith([["period", "Week"], ...sent]);
    await press("Reset");
    await expect.poll(() => chosenOf(first)).toBe("Day");
    await press("Submit");
    expect(onsend).toHaveBeenLastCalledWith([["period", "Day"], ...sent]);
  });
});
