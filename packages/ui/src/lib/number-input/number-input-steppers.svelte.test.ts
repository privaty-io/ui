import { flushSync } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { parts, pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { inputOf, numberInputs, recorded, stepperOf } from "./number-input.fixture.js";

/** A pointer event of the primary button on a stepper, and the page brought up to date. */
function pointer(button: HTMLElement, type: string): void {
  button.dispatchEvent(new PointerEvent(type, { button: 0, bubbles: true }));
  flushSync();
}

/** Lets time pass for the timers of a held press. */
function pass(milliseconds: number): void {
  vi.advanceTimersByTime(milliseconds);
  flushSync();
}

function holdTimers(): void {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
}

afterEach(async () => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  await pointerAway();
});

describe("NumberInput steppers", () => {
  it("step once for a press, commit when it ends, and leave focus where it was", async () => {
    const { calls, ...callbacks } = recorded();
    const [root] = await numberInputs([{ value: 5, ...callbacks }]);
    const input = inputOf(root);
    input.focus();
    await userEvent.click(stepperOf(root, "increment"));
    expect(input.value).toBe("6");
    expect(document.activeElement).toBe(input);
    expect(calls).toEqual([
      ["change", 6, "step"],
      ["commit", 6, "step"],
    ]);
    input.blur();
    await userEvent.click(stepperOf(root, "decrement"));
    expect(input.value).toBe("5");
    expect(document.activeElement).toBe(document.body);
  });

  it("are named by config and are not tab stops", async () => {
    const labels = { numberInput: { increment: "Mere" } };
    const [root] = await numberInputs([{ value: 5 }], { config: { locale: "da", labels } });
    const [up, down] = [stepperOf(root, "increment"), stepperOf(root, "decrement")];
    expect(up.getAttribute("aria-label")).toBe("Mere");
    expect(down.getAttribute("aria-label")).toBe("Decrease");
    expect([up.tabIndex, down.tabIndex]).toEqual([-1, -1]);
    expect([up.getAttribute("type"), down.getAttribute("type")]).toEqual(["button", "button"]);
  });

  it("are marked disabled at a limit, and do nothing there", async () => {
    const { calls, ...callbacks } = recorded();
    const [top, empty] = await numberInputs([
      { value: 10, min: 0, max: 10, ...callbacks },
      { min: 0, max: 10 },
    ]);
    expect(stepperOf(top, "increment").getAttribute("aria-disabled")).toBe("true");
    expect(stepperOf(top, "decrement").hasAttribute("aria-disabled")).toBe(false);
    expect(parts(empty, "number-input.increment")[0]?.hasAttribute("aria-disabled")).toBe(false);
    // Forced: the browser tools wait for a button that says it is disabled.
    await userEvent.click(stepperOf(top, "increment"), { force: true });
    expect(inputOf(top).value).toBe("10");
    expect(calls).toEqual([]);
  });
});

describe("NumberInput steppers without a press", () => {
  it("are gone from a read-only field and one that turned them off, and disabled with the field", async () => {
    const [locked, off, disabled] = await numberInputs([
      { value: 5, readonly: true },
      { value: 5, steppers: false },
      { value: 5, disabled: true },
    ]);
    expect(parts(locked, "number-input.steppers")).toHaveLength(0);
    expect(parts(off, "number-input.steppers")).toHaveLength(0);
    expect((stepperOf(disabled, "increment") as HTMLButtonElement).disabled).toBe(true);
    expect((stepperOf(disabled, "decrement") as HTMLButtonElement).disabled).toBe(true);
    expect(inputOf(disabled).disabled).toBe(true);
  });

  it("step once for a click that came without a pointer", async () => {
    const { calls, ...callbacks } = recorded();
    const [root] = await numberInputs([{ value: 5, ...callbacks }]);
    stepperOf(root, "increment").click();
    flushSync();
    expect(inputOf(root).value).toBe("6");
    expect(calls).toEqual([
      ["change", 6, "step"],
      ["commit", 6, "step"],
    ]);
  });
});

describe("NumberInput held stepper", () => {
  it("repeats after a delay, faster and faster, and commits once when the press ends", async () => {
    const { calls, ...callbacks } = recorded();
    const [root] = await numberInputs([{ value: 0, ...callbacks }]);
    const [input, up] = [inputOf(root), stepperOf(root, "increment")];
    holdTimers();
    pointer(up, "pointerdown");
    expect(input.value).toBe("1");
    pass(399);
    expect(input.value).toBe("1");
    pass(1);
    expect(input.value).toBe("2");
    pass(400);
    const early = Number(input.value) - 2;
    pass(2000);
    const reached = Number(input.value);
    pass(400);
    expect(early).toBeGreaterThan(2);
    expect(Number(input.value) - reached).toBeGreaterThan(early);
    expect(calls.every(([kind]) => kind === "change")).toBe(true);
    pointer(up, "pointerup");
    const ended = Number(input.value);
    pass(2000);
    expect(Number(input.value)).toBe(ended);
    expect(calls.filter(([kind]) => kind === "commit")).toEqual([["commit", ended, "step"]]);
  });

  it("stops repeating at a limit", async () => {
    const { calls, ...callbacks } = recorded();
    const [root] = await numberInputs([{ value: 8, max: 10, ...callbacks }]);
    const up = stepperOf(root, "increment");
    holdTimers();
    pointer(up, "pointerdown");
    pass(5000);
    expect(inputOf(root).value).toBe("10");
    expect(vi.getTimerCount()).toBe(0);
    expect(up.getAttribute("aria-disabled")).toBe("true");
    pointer(up, "pointerup");
    expect(calls).toEqual([
      ["change", 9, "step"],
      ["change", 10, "step"],
      ["commit", 10, "step"],
    ]);
  });
});

describe("NumberInput held stepper, ended early", () => {
  it.for(["pointerleave", "pointercancel"])("stops and commits on %s", async (type) => {
    const { calls, ...callbacks } = recorded();
    const [root] = await numberInputs([{ value: 0, ...callbacks }]);
    const down = stepperOf(root, "decrement");
    holdTimers();
    pointer(down, "pointerdown");
    pass(400);
    pointer(down, type);
    pass(5000);
    expect(inputOf(root).value).toBe("-2");
    expect(calls.at(-1)).toEqual(["commit", -2, "step"]);
    pointer(down, "pointerup");
    expect(calls.filter(([kind]) => kind === "commit")).toHaveLength(1);
  });

  it("ignores another button of the pointer", async () => {
    const [root] = await numberInputs([{ value: 0 }]);
    const up = stepperOf(root, "increment");
    up.dispatchEvent(new PointerEvent("pointerdown", { button: 2, bubbles: true }));
    flushSync();
    expect(inputOf(root).value).toBe("0");
  });
});
