import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { rules } from "../backend/schema.fixture.js";
import type { FormController } from "./controller.js";
import Host from "./host.fixture.svelte";
import type { FormConnection } from "./types.js";

export interface Person {
  name: string;
  email: string;
}

export const nobody: Person = { name: "", email: "" };

/** A name, and an address with an `@` in it. */
export const personRules = rules<Person>((values) => [
  ...(values.name === "" ? [{ path: "name", message: "name is required" }] : []),
  // A remote form sends no field that has no control: the email may not be there.
  ...((values.email as string | undefined)?.includes("@") === true
    ? []
    : [{ path: "email", message: "email is no address" }]),
]);

/** What a page gives the `Form` it renders: the props that reach the controller. */
export type Connection = Partial<Omit<FormConnection<unknown>, "settings">>;

export interface HostPage {
  form: FormController<Person>;
  connection?: Connection;
  /** Whether the field for the email is in the page. */
  shown?: boolean;
  /** Wires the name to a second control. */
  twice?: boolean;
  /** Renders the same controller in a second form. */
  second?: boolean;
}

export function silence(): void {
  // A warning that is expected.
}

export async function hostPage(options: HostPage) {
  const screen = await render(Host, options);
  const input = (label: string): HTMLInputElement =>
    screen.getByLabelText(label, { exact: true }).first().element() as HTMLInputElement;
  const button = (name: string) => screen.getByRole("button", { name, exact: true }).first();
  return {
    form: options.form,
    input,
    /** The message the field shows, or nothing. */
    error: (label: string): string | undefined =>
      input(label)
        .closest('[data-ui="text-input"]')
        ?.querySelector('[data-ui="field.error"]')
        ?.textContent.trim(),
    /** Types into a field and leaves it. */
    async enter(label: string, text: string): Promise<void> {
      await userEvent.fill(input(label), text);
      input(label).blur();
    },
    save: (): Promise<void> => userEvent.click(button("Save")),
    clear: (): Promise<void> => userEvent.click(button("Clear")),
    show: (shown: boolean): Promise<void> => screen.rerender({ shown }),
    async unmount(): Promise<void> {
      await screen.unmount();
    },
  };
}
