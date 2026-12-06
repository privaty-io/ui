import { announce } from "@privaty/ui";
import { createRawSnippet, type Snippet } from "svelte";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import Markers from "./markers.fixture.svelte";
import Page from "./pieces.fixture.svelte";
import type { MarkersPage, PiecesPage } from "./pieces.fixture.js";

// The pages of `pieces.fixture.ts` in a browser, and what a test reads off them.

/** A snippet of plain text, for a `children` prop. */
export function text(content: string): Snippet {
  return createRawSnippet(() => ({ render: () => `<span>${content}</span>` }));
}

export function silence(): void {
  // A warning that is expected.
}

/** What the announcer was given to say at once, and has not been cleared. */
export function announced(): string[] {
  const region = document.querySelector('[data-ui="announcer.assertive"]');
  return [...(region?.children ?? [])].map((entry) => entry.textContent);
}

export function clearAnnouncements(): void {
  for (const region of document.querySelectorAll('[data-ui^="announcer."]')) {
    region.replaceChildren();
  }
}

/**
 * Waits until the live regions take a message at once, and the page counts as loaded: an alert
 * that appears before that is not announced. For the `beforeAll` of a file that reads
 * `announced()`.
 */
export async function announcerReady(): Promise<void> {
  announce("ready");
  await new Promise((resolve) => {
    setTimeout(resolve, 200);
  });
  clearAnnouncements();
}

export async function markersPage(options: MarkersPage) {
  const screen = await render(Markers, options);
  return {
    /** The marker each field shows, by the name of its input: `required`, `optional` or none. */
    markers: (): Record<string, string> =>
      Object.fromEntries(
        [...document.querySelectorAll<HTMLElement>("[data-field]")].map((field) => {
          const marker = field.querySelector('[data-ui="field.marker"]');
          const hidden = marker?.getAttribute("aria-hidden") === "true";
          const kind = marker === null ? "" : hidden ? "required" : "optional";
          return [field.querySelector("input")?.dataset.test ?? "", kind];
        }),
      ),
    rerender: (changed: Partial<MarkersPage>): Promise<void> => screen.rerender(changed),
  };
}

function one(selector: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(selector);
}

function button(selector: string): HTMLButtonElement | null {
  return document.querySelector<HTMLButtonElement>(selector);
}

export async function piecesPage(options: PiecesPage) {
  const screen = await render(Page, options);
  const { container } = screen;
  const input = (label: string): HTMLInputElement =>
    screen.getByLabelText(label, { exact: true }).first().element() as HTMLInputElement;
  return {
    container,
    form: options.form,
    element: container.querySelector("form") as HTMLFormElement,
    input,
    submit: (): HTMLButtonElement | null => button('[data-ui="submit-button"]'),
    reset: (): HTMLButtonElement | null => button('[data-ui="reset-button"]'),
    /** Whether the submit button and the reset button can be pressed. */
    on: (): boolean[] =>
      ['[data-ui="submit-button"]', '[data-ui="reset-button"]'].map(
        (selector) => button(selector)?.disabled === false,
      ),
    alert: (): HTMLElement | null => one('[data-ui="form-error"]'),
    hidden: (): HTMLInputElement | null =>
      document.querySelector<HTMLInputElement>('input[type="hidden"][data-test="id"]'),
    /** The messages `FormError` shows, each on its own. */
    said: (): string[] =>
      [...document.querySelectorAll('[data-ui="form-error.message"]')].map((entry) =>
        entry.textContent.trim(),
      ),
    /** The id of the element the page's `bind:ref` holds. */
    bound: (): string => one('[data-test="ref"]')?.textContent.trim() ?? "",
    probe: (where: "inside" | "outside"): string =>
      one(`[data-test="probe-${where}"]`)?.textContent.trim() ?? "",
    /** Types into a field and leaves it. */
    async enter(label: string, typed: string): Promise<void> {
      await userEvent.fill(input(label), typed);
      input(label).blur();
    },
    async press(pressed: HTMLElement | null): Promise<void> {
      if (pressed === null) throw new Error("no such button");
      await userEvent.click(pressed);
    },
    rerender: (changed: Partial<PiecesPage>): Promise<void> => screen.rerender(changed),
  };
}
