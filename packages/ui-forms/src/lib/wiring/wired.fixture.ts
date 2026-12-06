import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { coreOf } from "../controller/internals.js";
import { pathsOf, type Path, type Sheet, type WiredPage } from "./sheet.fixture.js";
import Page from "./wired.fixture.svelte";

// One page for every core form control: a form, the control wired to it, and a button. The
// same page takes a form of either backend, which is what the wiring promises.

export async function wiredPage(options: WiredPage) {
  const screen = await render(Page, options);
  const { container } = screen;
  const { form, wired } = options;
  const element = container.querySelector("form") as HTMLFormElement;
  const save = container.querySelector('button[type="submit"]') as HTMLButtonElement;
  const control = (): HTMLElement =>
    container.querySelector<HTMLElement>('[data-test="control"]') as HTMLElement;
  const core = coreOf(form);
  const nameOf = (path: Path): string => {
    const field = core.fields.get(path);
    return field === undefined ? "" : core.nameOf(field);
  };
  return {
    container,
    element,
    save,
    control,
    nameOf,
    /** The element the control told the form of: the one that takes the focus. */
    target: (path: Path): HTMLElement | null => core.fields.get(path)?.element ?? null,
    /** What the form's own data holds for the control's paths: what a native submit would send. */
    held: (): Record<string, string[]> => {
      const data = new FormData(element);
      return Object.fromEntries(
        pathsOf(wired).map((path) => [path, data.getAll(nameOf(path)).map(String)]),
      );
    },
    /** What the controller holds for the control's paths. */
    values: (): Partial<Sheet> =>
      Object.fromEntries(pathsOf(wired).map((path) => [path, form.value(path)])),
    error: (): string =>
      control().querySelector('[data-ui="field.error"]')?.textContent.trim() ?? "",
    // What a control says to the browser or to a reader. A busy one is not drawn read-only.
    readonly: (): boolean => control().querySelector('[readonly], [aria-readonly="true"]') !== null,
    drawnReadonly: (): boolean => control().querySelector("[data-readonly]") !== null,
    /** Presses the form's button, from the button: a failed attempt has to take the focus away. */
    press: async (): Promise<void> => {
      save.focus();
      await userEvent.click(save);
    },
    show: (shown: boolean): Promise<void> => screen.rerender({ shown }),
  };
}

export type Staged = Awaited<ReturnType<typeof wiredPage>>;
