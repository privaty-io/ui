import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { type Change, inputOf, numberInputs, recorded } from "./number-input.fixture.js";

/** Focuses the input and presses the keys, and returns what the input then shows. */
async function press(root: HTMLElement, keys: string): Promise<string> {
  inputOf(root).focus();
  await userEvent.keyboard(keys);
  return inputOf(root).value;
}

afterEach(async () => {
  vi.restoreAllMocks();
  await pointerAway();
});

describe("NumberInput keys", () => {
  it("steps with the arrow keys, and by the large step with PageUp and PageDown", async () => {
    const onvaluechange = vi.fn<Change>();
    const [root, large] = await numberInputs([
      { value: 10, step: 2, onvaluechange },
      { value: 10, largeStep: 25 },
    ]);
    expect(await press(root, "{ArrowUp}")).toBe("12");
    expect(onvaluechange).toHaveBeenLastCalledWith(12, { reason: "step" });
    expect(await press(root, "{ArrowDown}{ArrowDown}")).toBe("8");
    expect(await press(root, "{PageUp}")).toBe("28");
    expect(await press(root, "{PageDown}{PageDown}")).toBe("-12");
    expect(await press(large, "{PageUp}")).toBe("35");
    expect(inputOf(root).getAttribute("aria-valuenow")).toBe("-12");
  });

  it.for([{ min: 0, max: 100 }, {}])(
    "leaves Home and End to the text cursor, with limits %o",
    async (limits) => {
      const onvaluechange = vi.fn<Change>();
      const [root] = await numberInputs([{ value: 50, ...limits, onvaluechange }]);
      expect(await press(root, "{Home}")).toBe("50");
      expect(inputOf(root).selectionStart).toBe(0);
      expect(await press(root, "{End}")).toBe("50");
      expect(inputOf(root).selectionStart).toBe(2);
      expect(onvaluechange).not.toHaveBeenCalled();
    },
  );

  it("steps from the number that is typed, and writes the text by the format again", async () => {
    const [root] = await numberInputs([{ value: 1 }]);
    await userEvent.fill(inputOf(root), "1999.5");
    expect(await press(root, "{ArrowUp}")).toBe("2,000");
  });
});

describe("NumberInput keys and commit", () => {
  it("commits steps made with keys on the next Enter or blur", async () => {
    const { calls, ...callbacks } = recorded();
    const [root] = await numberInputs([{ value: 10, ...callbacks }]);
    await press(root, "{ArrowUp}{ArrowUp}");
    expect(calls.map(([kind]) => kind)).toEqual(["change", "change"]);
    await userEvent.keyboard("{Enter}");
    expect(calls.at(-1)).toEqual(["commit", 12, "enter"]);
    await press(root, "{ArrowDown}");
    inputOf(root).blur();
    expect(calls.at(-1)).toEqual(["commit", 11, "blur"]);
  });

  it("does not step a read-only field, and leaves a key with a modifier to the text", async () => {
    const [locked, free] = await numberInputs([{ value: 5, readonly: true }, { value: 5 }]);
    expect(await press(locked, "{ArrowUp}{PageDown}")).toBe("5");
    expect(inputOf(locked).hasAttribute("aria-keyshortcuts")).toBe(false);
    expect(await press(free, "{Shift>}{ArrowUp}{/Shift}")).toBe("5");
  });
});

describe("NumberInput step grid", () => {
  it("lands on multiples of the step counted from min, or from zero", async () => {
    const [fromMin, fromZero, tenths] = await numberInputs([
      { value: 12, step: 5, min: 3 },
      { value: 12, step: 5 },
      { value: 0.2, step: 0.1 },
    ]);
    expect(await press(fromMin, "{ArrowUp}")).toBe("13");
    expect(await press(fromMin, "{ArrowUp}")).toBe("18");
    expect(await press(fromMin, "{ArrowDown}{ArrowDown}")).toBe("8");
    expect(await press(fromZero, "{ArrowUp}")).toBe("15");
    expect(await press(fromZero, "{ArrowDown}{ArrowDown}")).toBe("5");
    expect(await press(tenths, "{ArrowUp}")).toBe("0.3");
  });

  it("starts at min, max or zero from an empty field", async () => {
    const limits = { min: 5, max: 20 };
    const [up, down, limitedUp, limitedDown] = await numberInputs([{}, {}, limits, limits]);
    expect(await press(up, "{ArrowUp}")).toBe("0");
    expect(await press(down, "{ArrowDown}")).toBe("0");
    expect(await press(limitedUp, "{ArrowUp}")).toBe("5");
    expect(await press(limitedDown, "{ArrowDown}")).toBe("20");
  });

  it("stops at the limits, and reports no change there", async () => {
    const onvaluechange = vi.fn<Change>();
    const [root] = await numberInputs([{ value: 8, min: 0, max: 12, step: 5, onvaluechange }]);
    expect(await press(root, "{ArrowUp}")).toBe("10");
    expect(await press(root, "{ArrowUp}")).toBe("12");
    expect(await press(root, "{ArrowUp}{PageUp}")).toBe("12");
    expect(onvaluechange).toHaveBeenCalledTimes(2);
    expect(await press(root, "{PageDown}")).toBe("0");
    expect(await press(root, "{ArrowDown}")).toBe("0");
  });

  it("steps a percentage by its fraction", async () => {
    const percent = { style: "percent", maximumFractionDigits: 1 } as const;
    const [root] = await numberInputs([{ value: 0.12, step: 0.005, formatOptions: percent }]);
    expect(await press(root, "{ArrowUp}")).toBe("12.5%");
    expect(inputOf(root).getAttribute("aria-valuenow")).toBe("0.125");
  });
});

describe("NumberInput and the wheel", () => {
  it("never changes the value when the wheel turns over it", async () => {
    const onvaluechange = vi.fn<Change>();
    const [root] = await numberInputs([{ value: 5, onvaluechange }]);
    const input = inputOf(root);
    input.focus();
    await userEvent.hover(input);
    const wheel = new WheelEvent("wheel", { deltaY: -120, bubbles: true, cancelable: true });
    expect(input.dispatchEvent(wheel)).toBe(true);
    expect(input.value).toBe("5");
    expect(onvaluechange).not.toHaveBeenCalled();
  });
});
