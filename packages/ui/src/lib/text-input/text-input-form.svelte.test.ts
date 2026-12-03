import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import { parts, pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Form from "./text-input-form.fixture.svelte";
import type { TextInputProps } from "./types.js";

type Send = (entries: [string, string][]) => void;

async function formOf(
  fields: Partial<TextInputProps>[],
  more: { onreset?: (e: Event) => void } = {},
) {
  const onsend = vi.fn<Send>();
  const screen = await render(Form, { fields, onsend, ...more });
  const { container } = screen;
  return {
    screen,
    onsend,
    form: container.querySelector("form") as HTMLFormElement,
    inputs: parts(container, "text-input.input") as HTMLInputElement[],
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

describe("TextInput in a form", () => {
  it("submits its text under its name, empty text as an empty string, and nothing when disabled", async () => {
    const { onsend, press } = await formOf([
      { name: "name", value: "Ada" },
      { name: "empty" },
      { name: "off", value: "x", disabled: true },
      { name: "locked", value: "y", readonly: true },
    ]);
    await press("Submit");
    expect(onsend).toHaveBeenCalledWith([
      ["name", "Ada"],
      ["empty", ""],
      ["locked", "y"],
    ]);
  });

  it("commits on Enter and then submits the form", async () => {
    const order: string[] = [];
    const onvaluecommit = vi.fn<() => void>(() => {
      order.push("commit");
    });
    const { inputs, onsend } = await formOf([{ name: "name", onvaluecommit }]);
    onsend.mockImplementation(() => {
      order.push("send");
    });
    await userEvent.type(inputs[0], "Ada{Enter}");
    expect(order).toEqual(["commit", "send"]);
    expect(onsend).toHaveBeenCalledWith([["name", "Ada"]]);
  });

  it("never blocks a native submit", async () => {
    const { form, inputs, onsend, press } = await formOf([
      { name: "must", required: true },
      { name: "long", value: "abcdef", maxlength: 3 },
      { name: "mail", type: "email", value: "not an email" },
      { name: "web", type: "url", value: "not a url" },
    ]);
    inputs[1].focus();
    await userEvent.keyboard("{End}{Backspace}");
    expect(inputs[1].value).toBe("abcde");
    expect(form.checkValidity()).toBe(true);
    await press("Submit");
    expect(onsend).toHaveBeenCalledOnce();
  });
});

describe("TextInput on a form reset", () => {
  it("returns to the text it mounted with, without reporting a change", async () => {
    const onvaluechange = vi.fn<() => void>();
    const { inputs, bound, press } = await formOf([{ name: "name", value: "Ada", onvaluechange }]);
    await userEvent.type(inputs[0], "!");
    expect(bound()).toBe('["Ada!"]');
    await press("Reset");
    await expect.poll(bound).toBe('["Ada"]');
    expect(inputs[0].value).toBe("Ada");
    expect(onvaluechange).toHaveBeenCalledOnce();
  });

  it("has nothing to commit after a reset", async () => {
    const onvaluecommit = vi.fn<() => void>();
    const { form, inputs, bound } = await formOf([{ value: "Ada", onvaluecommit }]);
    await userEvent.type(inputs[0], "!");
    form.reset();
    await expect.poll(bound).toBe('["Ada"]');
    inputs[0].blur();
    expect(onvaluecommit).not.toHaveBeenCalled();
  });

  it("returns to defaultValue as it is when the form is reset", async () => {
    const { screen, inputs, bound, press } = await formOf([
      { value: "Ada", defaultValue: "Grace" },
    ]);
    expect(inputs[0].value).toBe("Ada");
    await press("Reset");
    await expect.poll(bound).toBe('["Grace"]');
    expect(inputs[0].value).toBe("Grace");
    await screen.rerender({ fields: [{ defaultValue: "Hedy" }] });
    expect(inputs[0].value).toBe("Grace");
    await press("Reset");
    await expect.poll(bound).toBe('["Hedy"]');
    expect(inputs[0].value).toBe("Hedy");
  });
});

describe("TextInput on a reset from script, a cancelled one, and another form's", () => {
  it("is reset from script as it is by the button, and empty when it mounted empty", async () => {
    const { form, inputs, bound } = await formOf([{ name: "a" }, { name: "b", value: "Ada" }]);
    await userEvent.type(inputs[0], "typed");
    await userEvent.clear(inputs[1]);
    form.reset();
    await expect.poll(bound).toBe('["","Ada"]');
    expect(inputs.map((input) => input.value)).toEqual(["", "Ada"]);
  });

  it("stays as it is when the reset is cancelled", async () => {
    const { inputs, bound, press } = await formOf([{ value: "Ada", defaultValue: "Grace" }], {
      onreset: cancel,
    });
    await userEvent.type(inputs[0], "!");
    await press("Reset");
    await userEvent.type(inputs[0], "?");
    expect(inputs[0].value).toBe("Ada!?");
    expect(bound()).toBe('["Ada!?"]');
  });

  it("leaves a form that is not its own alone", async () => {
    const { inputs, bound } = await formOf([{ value: "Ada", defaultValue: "Grace" }]);
    const other = document.createElement("form");
    document.body.append(other);
    other.reset();
    other.remove();
    await userEvent.type(inputs[0], "!");
    expect(bound()).toBe('["Ada!"]');
  });
});
