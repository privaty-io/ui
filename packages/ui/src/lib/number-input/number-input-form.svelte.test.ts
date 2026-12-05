import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import { fillEach } from "../field/hosts.fixture.js";
import { parts, pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Form from "./number-input-form.fixture.svelte";
import { type Change } from "./number-input.fixture.js";
import type { NumberInputProps } from "./types.js";

type Send = (entries: [string, string][]) => void;

async function formOf(
  fields: Partial<NumberInputProps>[],
  more: { locale?: string; onreset?: (event: Event) => void } = {},
) {
  const onsend = vi.fn<Send>();
  const screen = await render(Form, { fields, onsend, ...more });
  const { container } = screen;
  return {
    onsend,
    form: container.querySelector("form") as HTMLFormElement,
    inputs: parts(container, "number-input.input") as HTMLInputElement[],
    hidden: () =>
      [...container.querySelectorAll<HTMLInputElement>('input[type="hidden"]')].map(
        (input) => input.value,
      ),
    bound: () => container.querySelector('[data-test="values"]')?.textContent,
    press: (name: string) => userEvent.click(screen.getByRole("button", { name })),
  };
}

function cancel(event: Event): void {
  event.preventDefault();
}

afterEach(async () => {
  vi.restoreAllMocks();
  await pointerAway();
});

describe("NumberInput in a form", () => {
  it("submits the plain number under its name, whatever the locale shows", async () => {
    const percent = { style: "percent", maximumFractionDigits: 1 } as const;
    const { inputs, onsend, press } = await formOf(
      [
        { name: "amount", value: 1234.5 },
        { name: "share", value: 0.125, formatOptions: percent },
        { name: "empty" },
        { name: "off", value: 1, disabled: true },
        { name: "locked", value: -2, readonly: true },
        { value: 3 },
      ],
      { locale: "da" },
    );
    expect(inputs[0]?.value).toBe("1.234,5");
    expect(inputs.every((input) => !input.hasAttribute("name"))).toBe(true);
    await press("Submit");
    expect(onsend).toHaveBeenCalledWith([
      ["amount", "1234.5"],
      ["share", "0.125"],
      ["empty", ""],
      ["locked", "-2"],
    ]);
  });

  it("commits on Enter and then submits what it committed", async () => {
    const order: string[] = [];
    const onvaluecommit = vi.fn<() => void>(() => {
      order.push("commit");
    });
    const { inputs, onsend } = await formOf([{ name: "amount", max: 100, onvaluecommit }]);
    onsend.mockImplementation(() => {
      order.push("send");
    });
    await userEvent.type(inputs[0], "250{Enter}");
    expect(order).toEqual(["commit", "send"]);
    expect(onsend).toHaveBeenCalledWith([["amount", "100"]]);
  });
});

describe("NumberInput and native validation", () => {
  it("never blocks a native submit", async () => {
    const { form, onsend, press } = await formOf([
      { name: "must", required: true },
      { name: "far", value: 250, min: 0, max: 100 },
    ]);
    expect(form.checkValidity()).toBe(true);
    await press("Submit");
    expect(onsend).toHaveBeenCalledWith([
      ["must", ""],
      ["far", "250"],
    ]);
  });
});

describe("NumberInput and a form reset", () => {
  it("returns to the value it mounted with, or to defaultValue, without reporting a change", async () => {
    const onvaluechange = vi.fn<Change>();
    const { inputs, hidden, bound, press } = await formOf([
      { name: "a", value: 5, onvaluechange },
      { name: "b", value: 5, defaultValue: 1250, onvaluechange },
      { name: "c", onvaluechange },
    ]);
    await fillEach(inputs, "77");
    expect(hidden()).toEqual(["77", "77", "77"]);
    onvaluechange.mockClear();
    await press("Reset");
    await expect.poll(() => inputs.map((input) => input.value)).toEqual(["5", "1,250", ""]);
    expect(hidden()).toEqual(["5", "1250", ""]);
    await expect.poll(bound).toBe("[5,1250,null]");
    expect(onvaluechange).not.toHaveBeenCalled();
  });

  it("drops text that was on its way to a number", async () => {
    const { inputs, press } = await formOf([{ name: "a", value: 5 }]);
    const [input] = inputs;
    await userEvent.fill(input, "5.");
    await press("Reset");
    await expect.poll(() => input.value).toBe("5");
  });

  it("stays as it is when the reset is cancelled", async () => {
    const { inputs, hidden, bound, press } = await formOf([{ name: "a", value: 5 }], {
      onreset: cancel,
    });
    const [input] = inputs;
    await userEvent.fill(input, "77");
    await press("Reset");
    await userEvent.type(input, "1");
    expect(input.value).toBe("771");
    expect(hidden()).toEqual(["771"]);
    expect(bound()).toBe("[771]");
  });
});
