import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import {
  announced,
  announcerReady,
  clearAnnouncements,
  pointerAway,
} from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Bound from "./number-input-bound.fixture.svelte";
import { type Change, inputOf, numberInputs, recorded } from "./number-input.fixture.js";

/** What the fixture exports, which the type-aware lint cannot see on a component. */
function exports(screen: { component: unknown }): { set: (value: number | null) => void } {
  return screen.component as { set: (value: number | null) => void };
}

function shown(container: HTMLElement): string | null {
  return container.querySelector('[data-test="value"]')?.textContent ?? null;
}

/** Whether the input lets text in that arrives whole, as a paste or a drop does. */
function takes(input: HTMLInputElement, init: InputEventInit): boolean {
  const { dataTransfer, ...rest } = init;
  const event = new InputEvent("beforeinput", { bubbles: true, cancelable: true, ...rest });
  // WebKit's constructor does not take it.
  if (dataTransfer) Object.defineProperty(event, "dataTransfer", { value: dataTransfer });
  return input.dispatchEvent(event);
}

beforeAll(announcerReady);

afterEach(async () => {
  vi.restoreAllMocks();
  clearAnnouncements();
  await pointerAway();
});

describe("NumberInput value", () => {
  it("binds both ways, starting from undefined", async () => {
    const screen = await render(Bound);
    const input = inputOf(screen.container);
    expect(input.value).toBe("");
    expect(shown(screen.container)).toBe("undefined");
    await userEvent.type(input, "12.5");
    expect(shown(screen.container)).toBe("12.5");
    exports(screen).set(1234.5);
    await expect.poll(() => input.value).toBe("1,234.5");
    exports(screen).set(null);
    await expect.poll(() => input.value).toBe("");
  });

  it("writes a complete number, null for no text, and nothing for text on its way to a number", async () => {
    const onvaluechange = vi.fn<Change>();
    const screen = await render(Bound, { initial: 5, input: { onvaluechange } });
    const input = inputOf(screen.container);
    await userEvent.clear(input);
    expect(shown(screen.container)).toBe("null");
    expect(onvaluechange).toHaveBeenLastCalledWith(null, { reason: "input" });
    await userEvent.type(input, "-");
    expect(input.value).toBe("-");
    expect(shown(screen.container)).toBe("null");
    await userEvent.type(input, "1");
    expect(shown(screen.container)).toBe("-1");
    await userEvent.type(input, ".");
    expect(input.value).toBe("-1.");
    expect(shown(screen.container)).toBe("-1");
    expect(onvaluechange).toHaveBeenCalledTimes(2);
    await userEvent.type(input, "25");
    expect(shown(screen.container)).toBe("-1.25");
  });
});

describe("NumberInput value while it is typed", () => {
  it("neither clamps, rounds nor rewrites the text while it is typed", async () => {
    const tenths = { maximumFractionDigits: 1 };
    const screen = await render(Bound, { input: { min: 10, max: 100, formatOptions: tenths } });
    const input = inputOf(screen.container);
    await userEvent.type(input, "5");
    expect(shown(screen.container)).toBe("5");
    await userEvent.type(input, "000");
    expect(input.value).toBe("5000");
    expect(shown(screen.container)).toBe("5000");
    await userEvent.type(input, ".75");
    expect(input.value).toBe("5000.75");
    expect(shown(screen.container)).toBe("5000.75");
  });

  it("gives way to a value set from outside, and shows what a binding made of a write", async () => {
    const screen = await render(Bound, { wholeOnly: true });
    const input = inputOf(screen.container);
    await userEvent.type(input, "1.");
    exports(screen).set(40);
    await expect.poll(() => input.value).toBe("40");
    await userEvent.fill(input, "2.75");
    expect(shown(screen.container)).toBe("3");
    expect(input.value).toBe("3");
  });
});

describe("NumberInput characters", () => {
  it("lets in only what a number is written with", async () => {
    const [any, money] = await numberInputs([
      {},
      { formatOptions: { style: "currency", currency: "DKK" } },
    ]);
    await userEvent.type(inputOf(any), "a-1b,2!3.4 5e%");
    expect(inputOf(any).value).toBe("-1,23.4 5");
    await userEvent.type(inputOf(money), "dkk 5x");
    expect(inputOf(money).value).toBe("dkk 5");
  });

  it("refuses a minus sign when no number can be negative, and a decimal separator when none has a fraction", async () => {
    const [positive, negative, whole, percent] = await numberInputs([
      { min: 0 },
      { min: -5 },
      { formatOptions: { maximumFractionDigits: 0 } },
      { formatOptions: { style: "percent" } },
    ]);
    await userEvent.type(inputOf(positive), "-7");
    expect(inputOf(positive).value).toBe("7");
    await userEvent.type(inputOf(negative), "-7");
    expect(inputOf(negative).value).toBe("-7");
    await userEvent.type(inputOf(whole), "1.5");
    expect(inputOf(whole).value).toBe("15");
    await userEvent.type(inputOf(percent), "12%");
    expect(inputOf(percent).value).toBe("12%");
  });

  it("takes pasted and dropped text only when it is a number", async () => {
    const [root] = await numberInputs([{}]);
    const input = inputOf(root);
    const paste = (data: string): boolean => takes(input, { inputType: "insertFromPaste", data });
    expect([" 1,234.5 ", "-12", ""].map((text) => paste(text))).toEqual([true, true, true]);
    expect(["twelve", "12 kg", "1-2", "$5"].map((text) => paste(text))).toEqual([
      false,
      false,
      false,
      false,
    ]);
    const dataTransfer = new DataTransfer();
    dataTransfer.setData("text/plain", "abc");
    expect(takes(input, { inputType: "insertFromDrop", dataTransfer })).toBe(false);
    dataTransfer.setData("text/plain", "42");
    expect(takes(input, { inputType: "insertFromDrop", dataTransfer })).toBe(true);
    expect(takes(input, { inputType: "deleteContentBackward" })).toBe(true);
  });
});

describe("NumberInput commit", () => {
  it("clamps and rounds on Enter and on blur, and shows the number as the format writes it", async () => {
    const money = { minimumFractionDigits: 2, maximumFractionDigits: 2 };
    const { calls, ...callbacks } = recorded();
    const [root] = await numberInputs([{ min: 0, max: 1000, formatOptions: money, ...callbacks }]);
    const input = inputOf(root);
    await userEvent.type(input, "50");
    await userEvent.type(input, "00{Enter}");
    expect(input.value).toBe("1,000.00");
    expect(calls.slice(-3)).toEqual([
      ["change", 5000, "input"],
      ["change", 1000, "commit"],
      ["commit", 1000, "enter"],
    ]);
    await userEvent.fill(input, "1.239");
    input.blur();
    await expect.poll(() => input.value).toBe("1.24");
    expect(calls.slice(-3)).toEqual([
      ["change", 1.239, "input"],
      ["change", 1.24, "commit"],
      ["commit", 1.24, "blur"],
    ]);
  });

  it("commits only a value it has not reported, and writes the text out in full", async () => {
    const { calls, ...callbacks } = recorded();
    const [root] = await numberInputs([{ value: 1234, ...callbacks }]);
    const input = inputOf(root);
    input.focus();
    await userEvent.keyboard("{Enter}");
    input.blur();
    expect(calls).toEqual([]);
    await userEvent.fill(input, "5000");
    await userEvent.keyboard("{Enter}");
    expect(input.value).toBe("5,000");
    input.blur();
    expect(calls).toEqual([
      ["change", 5000, "input"],
      ["commit", 5000, "enter"],
    ]);
  });
});

describe("NumberInput commit of what is not new", () => {
  it("puts the last number back when the text is not one", async () => {
    const { calls, ...callbacks } = recorded();
    const [root] = await numberInputs([{ value: 12, ...callbacks }]);
    const input = inputOf(root);
    await userEvent.fill(input, "-");
    input.blur();
    await expect.poll(() => input.value).toBe("12");
    expect(calls).toEqual([]);
  });

  it("leaves a value it was given alone until the user changes it", async () => {
    const { calls, ...callbacks } = recorded();
    const [root] = await numberInputs([{ value: 250.129, max: 100, ...callbacks }]);
    const input = inputOf(root);
    input.focus();
    await userEvent.keyboard("{Enter}");
    input.blur();
    expect(input.value).toBe("250.129");
    expect(calls).toEqual([]);
  });

  it("says so when it replaced the number that was typed, and only then", async () => {
    const [root] = await numberInputs([{ max: 100 }]);
    const input = inputOf(root);
    await userEvent.type(input, "50{Enter}");
    expect(announced()).toEqual([]);
    await userEvent.type(input, "0{Enter}");
    await expect.poll(() => announced()).toEqual(["Changed to 100"]);
  });
});

describe("NumberInput commit and a number from outside", () => {
  it("reports no number that a script set, and goes by what was there when the user began", async () => {
    const { calls, ...input } = recorded();
    const screen = await render(Bound, { initial: 5, input });
    const field = inputOf(screen.container);
    exports(screen).set(8);
    await expect.poll(() => field.value).toBe("8");
    field.focus();
    field.blur();
    expect(calls).toEqual([]);
    await userEvent.fill(field, "5");
    field.blur();
    expect(calls.at(-1)).toEqual(["commit", 5, "blur"]);
  });
});
