import type { ComponentProps } from "svelte";
import { expect } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import Page from "./tooltip.fixture.svelte";

export type PageProps = ComponentProps<typeof Page>;

export interface Staged {
  /** An element of the page by its `data-test`. It throws when there is none. */
  get: (name: string) => HTMLElement;
  /** The bubbles that show. */
  bubbles: () => HTMLElement[];
  /** The text of the one bubble that shows, or `null`. */
  shown: () => string | null;
  set: (open: boolean) => void;
  rerender: (props: PageProps) => Promise<void>;
  /** Moves focus to an element the way Tab does, so that it shows its ring. */
  tabTo: (name: "first" | "second") => Promise<void>;
}

function get(name: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(`[data-test="${name}"]`);
  if (!element) throw new Error(`Nothing with data-test="${name}"`);
  return element;
}

function bubbles(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>('[data-ui="tooltip"]:popover-open')].filter(
    (bubble) => bubble.dataset.state === "open",
  );
}

export async function tooltipPage(props: PageProps = {}): Promise<Staged> {
  const screen = await render(Page, props);
  const component = screen.component as unknown as { set: (open: boolean) => void };
  return {
    get,
    bubbles,
    shown: () => {
      const all = bubbles();
      return all.length === 1 ? (all[0]?.textContent.trim() ?? null) : null;
    },
    set: (open) => {
      component.set(open);
    },
    rerender: async (next) => {
      await screen.rerender(next);
    },
    tabTo: async (name) => {
      get("before").focus();
      await userEvent.keyboard(name === "first" ? "{Tab}" : "{Tab}{Tab}");
      expect(document.activeElement).toBe(get(name));
    },
  };
}
