import type { ComponentProps } from "svelte";
import { render } from "vitest-browser-svelte";
import Page from "./dialog.fixture.svelte";

export type PageProps = ComponentProps<typeof Page>;

export interface Staged {
  /** An element of the page by its `data-test`. It throws when there is none. */
  get: (name: string) => HTMLElement;
  find: (name: string) => HTMLElement | null;
  /** The surfaces that are open, outermost first. */
  surfaces: () => HTMLElement[];
  /** The first dialog's surface, open or kept, or `null`. */
  root: () => HTMLElement | null;
  /** A part of the first dialog, by the end of its `data-ui`. */
  part: (name: string) => HTMLElement | null;
  /** What the page's state says: the dialog, the one inside it, the popover inside it. */
  state: () => string;
  set: (open: boolean) => void;
  rerender: (props: PageProps) => Promise<void>;
}

function find(name: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[data-test="${name}"]`);
}

function get(name: string): HTMLElement {
  const element = find(name);
  if (!element) throw new Error(`Nothing with data-test="${name}"`);
  return element;
}

export async function dialogPage(props: PageProps = {}): Promise<Staged> {
  const screen = await render(Page, props);
  const component = screen.component as unknown as { set: (open: boolean) => void };
  return {
    get,
    find,
    // A dialog's surface stands inside its backdrop, which is the popover.
    surfaces: () =>
      [
        ...document.querySelectorAll<HTMLElement>('[role="dialog"][aria-modal][data-state="open"]'),
      ].filter((surface) => surface.closest(":popover-open") !== null),
    root: () => document.querySelector<HTMLElement>('[data-ui="dialog"]'),
    part: (name) => document.querySelector<HTMLElement>(`[data-ui="dialog.${name}"]`),
    state: () => get("state").textContent,
    set: (open) => {
      component.set(open);
    },
    rerender: async (next) => {
      await screen.rerender(next);
    },
  };
}
