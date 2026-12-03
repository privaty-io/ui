import { render } from "vitest-browser-svelte";
import type { ComponentProps } from "svelte";
import Page from "./popover.fixture.svelte";

export type PageProps = ComponentProps<typeof Page>;

export interface Staged {
  container: HTMLElement;
  /** An element of the page by its `data-test`. It throws when there is none. */
  get: (name: string) => HTMLElement;
  find: (name: string) => HTMLElement | null;
  /** The open panels, outermost first. */
  panels: () => HTMLElement[];
  /** What the page's state says: the popover, then the one inside it. */
  state: () => string;
  set: (open: boolean) => void;
  rerender: (props: PageProps) => Promise<void>;
}

function find(name: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[data-test="${name}"]`);
}

export async function popoverPage(props: PageProps = {}): Promise<Staged> {
  const screen = await render(Page, props);
  const { container } = screen;
  const component = screen.component as unknown as { set: (open: boolean) => void };
  return {
    container,
    find,
    get: (name) => {
      const element = find(name);
      if (!element) throw new Error(`Nothing with data-test="${name}"`);
      return element;
    },
    panels: () => [...container.querySelectorAll<HTMLElement>('[data-ui="popover"]:popover-open')],
    state: () => find("state")?.textContent ?? "",
    set: (open) => {
      component.set(open);
    },
    rerender: async (next) => {
      await screen.rerender(next);
    },
  };
}
