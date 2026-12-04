import Plus from "@lucide/svelte/icons/plus";
import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { bound } from "../field/hosts.fixture.js";
import { byId, nameOf, part, pointerAway, silence } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import {
  Bar,
  bars,
  type Change,
  chosenOf,
  focused,
  segmentOf,
  segmentsOf,
  stops,
} from "./segmented-control.fixture.js";

afterEach(async () => {
  vi.restoreAllMocks();
  await pointerAway();
});

describe("SegmentedControl", () => {
  it("is a group of radios named by its label, with a segment for each option and one tab stop", async () => {
    const [root, empty] = await bars([{ value: "Week" }, {}]);
    expect(root.getAttribute("role")).toBe("radiogroup");
    expect(nameOf(root)).toBe("Period");
    expect(root.dataset.orientation).toBe("horizontal");
    expect(part(root, "field.label").hasAttribute("for")).toBe(false);
    const segments = segmentsOf(root);
    expect(segments.map((segment) => [segment.type, segment.getAttribute("role")])).toEqual(
      Array.from({ length: 3 }, () => ["button", "radio"]),
    );
    expect(segments.map((segment) => segment.ariaChecked)).toEqual(["false", "true", "false"]);
    expect(stops(root)).toEqual([-1, 0, -1]);
    expect(stops(empty)).toEqual([0, -1, -1]);
    expect(root.querySelector("input")).toBeNull();
  });

  it("chooses with a press, and reports the option once as change and as commit", async () => {
    const onvaluechange = vi.fn<Change>();
    const onvaluecommit = vi.fn<Change>();
    const [root] = await bars([{ onvaluechange, onvaluecommit }]);
    await userEvent.click(segmentOf(root, "Week"));
    await userEvent.click(segmentOf(root, "Week"));
    expect(chosenOf(root)).toBe("Week");
    expect(onvaluechange.mock.calls).toEqual([
      ["Week", { option: { value: "Week", label: "Week" } }],
    ]);
    expect(onvaluecommit.mock.calls).toEqual(onvaluechange.mock.calls);
  });
});

describe("SegmentedControl and the page that holds its value", () => {
  it("follows a value set from outside, to nothing too, and keeps one that matches no option", async () => {
    const onvaluechange = vi.fn<Change>();
    const page = await bound(
      Bar,
      { label: "Period", options: ["Day", "Week"], onvaluechange },
      "Day",
    );
    const root = part(page.container, "segmented-control");
    page.set("Week");
    await expect.poll(() => chosenOf(root)).toBe("Week");
    page.set("Year");
    await expect.poll(() => chosenOf(root)).toBeNull();
    expect(page.shown()).toBe('"Year"');
    expect(stops(root)).toEqual([0, -1]);
    page.set(undefined);
    await expect.poll(() => page.shown()).toBe("undefined");
    expect(onvaluechange).not.toHaveBeenCalled();
    await userEvent.click(segmentOf(root, "Day"));
    expect(page.shown()).toBe('"Day"');
  });

  it("passes focus on from the group to the chosen segment, or to the first", async () => {
    const [root, empty] = await bars([{ value: "Month" }, {}]);
    root.focus();
    expect(focused()).toBe("Month");
    await userEvent.click(part(empty, "field.label"));
    expect(focused()).toBe("Day");
  });
});

describe("SegmentedControl that takes no press", () => {
  const options = ["Day", { value: "Week", label: "Week", disabled: true }, "Month"];

  it("does not choose a disabled option, which says so, takes no focus and can be the value", async () => {
    const onvaluechange = vi.fn<Change>();
    const [root, shown] = await bars([
      { options, value: "Day", onvaluechange },
      { options, value: "Week" },
    ]);
    const week = segmentOf(root, "Week");
    expect(week.getAttribute("aria-disabled")).toBe("true");
    expect(week.disabled).toBe(false);
    segmentOf(root, "Day").focus();
    await userEvent.click(week, { force: true });
    expect(chosenOf(root)).toBe("Day");
    expect(focused()).toBe("Day");
    expect(onvaluechange).not.toHaveBeenCalled();
    expect(chosenOf(shown)).toBe("Week");
  });

  it("is read-only: it says so, can be gone through, and chooses nothing", async () => {
    const onvaluechange = vi.fn<Change>();
    const [root] = await bars([{ readonly: true, value: "Day", onvaluechange }]);
    expect(root.getAttribute("aria-readonly")).toBe("true");
    await userEvent.click(segmentOf(root, "Week"));
    expect(focused()).toBe("Week");
    await userEvent.keyboard("{ArrowRight}");
    expect(focused()).toBe("Month");
    await userEvent.keyboard(" ");
    expect(chosenOf(root)).toBe("Day");
    expect(onvaluechange).not.toHaveBeenCalled();
  });

  it("is disabled: it says so, and no segment takes focus", async () => {
    const [root] = await bars([{ disabled: true, value: "Day" }]);
    expect(root.getAttribute("aria-disabled")).toBe("true");
    expect(segmentsOf(root).every((segment) => segment.disabled)).toBe(true);
  });

  it("says that it is required and invalid on the group, and gives the error to every segment", async () => {
    const [root] = await bars([{ required: true, error: "Choose one." }]);
    expect(root.getAttribute("aria-required")).toBe("true");
    expect(root.getAttribute("aria-invalid")).toBe("true");
    const described = segmentsOf(root).map(
      (segment) => byId(segment.getAttribute("aria-describedby"))?.textContent,
    );
    expect(described).toEqual(["Choose one.", "Choose one.", "Choose one."]);
  });
});

describe("SegmentedControl, what is in a segment", () => {
  it("hides the labels with iconOnly, keeps them as names, and keeps the label of an option without an icon", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const options = [{ value: "a", label: "First", icon: Plus }, "Second"];
    const [root] = await bars([{ options, iconOnly: true }]);
    const [first, second] = segmentsOf(root);
    expect("iconOnly" in (first?.dataset ?? {})).toBe(true);
    expect(first?.textContent.trim()).toBe("First");
    expect(part(first as HTMLElement, "segmented-control.segment-label").offsetWidth).toBe(1);
    expect(first?.querySelector("svg")).not.toBeNull();
    expect("iconOnly" in (second?.dataset ?? {})).toBe(false);
    expect(warn.mock.calls.flat().join(" ")).toContain('"Second" has no icon');
  });

  it("describes a segment by its option's description, which is not shown", async () => {
    const options = [{ value: "a", label: "First", description: "Comes first" }, "Second"];
    const [root] = await bars([{ options }]);
    const text = byId(segmentOf(root, "First").getAttribute("aria-describedby"));
    expect(text?.textContent.trim()).toBe("Comes first");
    expect(text?.hidden).toBe(true);
    expect(segmentOf(root, "Second").hasAttribute("aria-describedby")).toBe(false);
  });

  it("uses the options of groups as one list, and says that groups are not shown", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const [root] = await bars([{ options: [{ label: "Short", options: ["Day"] }, "Week"] }]);
    expect(segmentsOf(root).map((segment) => segment.textContent.trim())).toEqual(["Day", "Week"]);
    expect(root.querySelector('[role="group"]')).toBeNull();
    expect(warn.mock.calls.flat().join(" ")).toContain("groups in options are not shown");
  });
});
