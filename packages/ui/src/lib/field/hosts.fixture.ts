import type { Component } from "svelte";
import { vi } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import Bound from "./bound.fixture.svelte";
import CheckedForm from "./checked-form.fixture.svelte";
import Form from "./form.fixture.svelte";

// Pages for a control to stand on: one that binds its value, and a native form. Any control whose
// value is a string fits the first; the forms take any control that binds `value` or `checked`.

type Send = (entries: [string, string][]) => void;

interface FormProps {
  component: unknown;
  fields: object[];
  onsend?: Send;
  onreset?: (event: Event) => void;
}

// The hosts are generic over the props of what they render, which a component type cannot say.
const BoundOf = Bound as unknown as Component<
  { component: unknown; initial?: string; control: object },
  { set: (next: string | undefined) => void }
>;
const FormOf = Form as unknown as Component<FormProps>;
const CheckedFormOf = CheckedForm as unknown as Component<FormProps>;

/** Renders a control bound to state of the page. `shown()` is that state, and `set` writes it. */
export async function bound<Props extends object>(
  component: Component<Props>,
  control: Partial<Props> = {},
  initial?: string,
) {
  const screen = await render(BoundOf, {
    component,
    control: { label: "Name", ...control },
    initial,
  });
  return {
    container: screen.container,
    shown: () => screen.container.querySelector('[data-test="value"]')?.textContent ?? null,
    set: (next: string | undefined): void => {
      screen.component.set(next);
    },
  };
}

async function hosted(
  host: Component<FormProps>,
  component: unknown,
  fields: object[],
  more: { onreset?: (event: Event) => void },
) {
  const onsend = vi.fn<Send>();
  const screen = await render(host, { component, fields, onsend, ...more });
  return {
    container: screen.container,
    onsend,
    form: screen.container.querySelector("form") as HTMLFormElement,
    /** What the page's state holds, as JSON. */
    bound: () => screen.container.querySelector('[data-test="values"]')?.textContent,
    /** Presses the form's "Submit" or "Reset" button. */
    press: (name: "Submit" | "Reset") =>
      userEvent.click(
        screen.container.querySelector(`button[type="${name.toLowerCase()}"]`) as HTMLElement,
      ),
  };
}

/** Renders one control per entry in a native form, labelled "Field 0" and so on. */
export function formOf<Props extends object>(
  component: Component<Props>,
  fields: Partial<Props>[],
  more: { onreset?: (event: Event) => void } = {},
) {
  return hosted(FormOf, component, fields, more);
}

/** The same for a control that binds `checked`: a checkbox, a switch. */
export function checkedFormOf<Props extends object>(
  component: Component<Props>,
  fields: Partial<Props>[],
  more: { onreset?: (event: Event) => void } = {},
) {
  return hosted(CheckedFormOf, component, fields, more);
}

/** Fills each of the fields with `text`, one after the other. */
export function fillEach(fields: HTMLElement[], text: string): Promise<void> {
  return fields.reduce(
    (before, field) => before.then(() => userEvent.fill(field, text)),
    Promise.resolve(),
  );
}

export function cancel(event: Event): void {
  event.preventDefault();
}
