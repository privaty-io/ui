import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import { nameOf, part, pointerAway, px } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Bound from "./radio-group-bound.fixture.svelte";
import {
  checkedOf,
  type GroupProps,
  radioGroups,
  radioOf,
  radiosOf,
  shown,
} from "./radio-group.fixture.js";

type Change = NonNullable<GroupProps["onvaluechange"]>;

const five = ["One", { value: "Two", label: "Two", disabled: true }, "Three", "Four", "Five"];

function stops(root: ParentNode): number[] {
  return radiosOf(root).map((radio) => radio.tabIndex);
}

afterEach(async () => {
  vi.restoreAllMocks();
  await pointerAway();
});

// The keys do not read the orientation: all four arrows work in both.
describe.for(["vertical", "horizontal"] as const)("RadioGroup and its keys, %s", (orientation) => {
  it.for([
    ["Small", "{ArrowDown}", "Medium"],
    ["Small", "{ArrowRight}", "Medium"],
    ["Large", "{ArrowUp}", "Medium"],
    ["Large", "{ArrowLeft}", "Medium"],
    ["Large", "{ArrowDown}", "Small"],
    ["Small", "{ArrowUp}", "Large"],
    ["Medium", "{Home}", "Small"],
    ["Medium", "{End}", "Large"],
  ] as const)("from %s, %s moves to %s and chooses it", async ([from, key, to]) => {
    const screen = await render(Bound, { initial: from, group: { orientation } });
    const root = part(screen.container, "radio-group");
    radioOf(root, from).focus();
    await userEvent.keyboard(key);
    expect(nameOf(document.activeElement)).toBe(to);
    expect(shown(screen.container)).toBe(JSON.stringify(to));
    expect(radioOf(root, to).checked).toBe(true);
    expect(checkedOf(root).filter(Boolean)).toHaveLength(1);
  });
});

describe("RadioGroup and the arrow keys", () => {
  it("skips an option that is disabled, in both directions and at the ends", async () => {
    const options = [{ value: "Zero", label: "Zero", disabled: true }, ...five];
    const [root] = await radioGroups([{ options, value: "One" }]);
    radioOf(root, "One").focus();
    await userEvent.keyboard("{ArrowDown}");
    expect(nameOf(document.activeElement)).toBe("Three");
    await userEvent.keyboard("{ArrowUp}");
    expect(nameOf(document.activeElement)).toBe("One");
    await userEvent.keyboard("{ArrowUp}");
    expect(nameOf(document.activeElement)).toBe("Five");
    await userEvent.keyboard("{Home}");
    expect(nameOf(document.activeElement)).toBe("One");
  });

  it("moves focus and chooses nothing in a read-only group", async () => {
    const onvaluechange = vi.fn<Change>();
    const [root] = await radioGroups([{ readonly: true, value: "Small", onvaluechange }]);
    radioOf(root, "Small").focus();
    await userEvent.keyboard("{ArrowDown}");
    expect(nameOf(document.activeElement)).toBe("Medium");
    expect(checkedOf(root)).toEqual([true, false, false]);
    expect(onvaluechange).not.toHaveBeenCalled();
  });
});

describe("RadioGroup as one tab stop", () => {
  it("stops at the chosen option, and only there", async () => {
    const [root] = await radioGroups([{ value: "Medium" }]);
    expect(stops(root)).toEqual([-1, 0, -1]);
  });

  it("stops at the first and the last enabled option while nothing is chosen", async () => {
    const [root] = await radioGroups([{ options: five.toReversed() }]);
    expect(stops(root)).toEqual([0, -1, -1, -1, 0]);
    const [gapped] = await radioGroups([{ options: five.slice(1) }]);
    expect(stops(gapped)).toEqual([-1, 0, -1, 0]);
  });

  it("stops only at the option focus is on while focus is inside", async () => {
    const [root] = await radioGroups([{}]);
    radioOf(root, "Large").focus();
    await expect.poll(() => stops(root)).toEqual([-1, -1, 0]);
    radioOf(root, "Large").blur();
    await expect.poll(() => stops(root)).toEqual([0, -1, 0]);
  });

  it("is left with Tab, and entered at the chosen option from either side", async () => {
    const [first, second] = await radioGroups([{ value: "Medium" }, {}]);
    radioOf(first, "Medium").focus();
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(radioOf(second, "Small"));
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
    expect(document.activeElement).toBe(radioOf(first, "Medium"));
  });

  it("is entered at its last option going back while nothing is chosen", async () => {
    const [first, second] = await radioGroups([{}, { value: "Small" }]);
    radioOf(second, "Small").focus();
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
    expect(document.activeElement).toBe(radioOf(first, "Large"));
  });
});

describe("RadioGroup and the other keys", () => {
  it("moves with Shift held as it does without", async () => {
    const [root] = await radioGroups([{ options: five, value: "One" }]);
    radioOf(root, "One").focus();
    await userEvent.keyboard("{Shift>}{ArrowDown}{/Shift}");
    expect(nameOf(document.activeElement)).toBe("Three");
    expect(radioOf(root, "Three").checked).toBe(true);
    await userEvent.keyboard("{Shift>}{ArrowUp}{/Shift}");
    expect(nameOf(document.activeElement)).toBe("One");
  });

  it.for(["Control", "Alt"])("does nothing for a key that is held with %s", async (held) => {
    const [first, second] = await radioGroups([{ value: "Small" }, { value: "Small" }]);
    radioOf(first, "Large").focus();
    await userEvent.keyboard(`{${held}>}{ArrowDown}{/${held}}`);
    await userEvent.keyboard(`{${held}>}{ArrowUp}{/${held}}`);
    expect(nameOf(document.activeElement)).toBe("Large");
    expect([first, second].map((root) => checkedOf(root))).toEqual([
      [true, false, false],
      [true, false, false],
    ]);
  });

  it("chooses the focused option with Space", async () => {
    const [root] = await radioGroups([{}]);
    radioOf(root, "Medium").focus();
    await userEvent.keyboard(" ");
    expect(checkedOf(root)).toEqual([false, true, false]);
  });
});

describe("RadioGroup and where focus goes", () => {
  it("passes focus on from the group to the chosen option, or the first enabled one", async () => {
    const [chosen, none] = await radioGroups([{ value: "Large" }, { options: five.slice(1) }]);
    chosen.focus();
    expect(nameOf(document.activeElement)).toBe("Large");
    none.focus();
    expect(nameOf(document.activeElement)).toBe("Three");
    await userEvent.click(part(chosen, "field.label"));
    expect(nameOf(document.activeElement)).toBe("Large");
  });

  it("draws a focus ring around the radio for the keyboard", async () => {
    const [root] = await radioGroups([{ value: "Small" }]);
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(radioOf(root, "Small"));
    expect(px(getComputedStyle(part(root, "radio-group.radio")).outlineWidth)).toBeGreaterThan(0);
  });
});
