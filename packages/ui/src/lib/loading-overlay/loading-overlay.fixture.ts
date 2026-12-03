import type { ComponentProps } from "svelte";
import { expect } from "vitest";
import { render } from "vitest-browser-svelte";
import Page from "./loading-overlay.fixture.svelte";

export type PageProps = ComponentProps<typeof Page>;

export interface Staged {
  /** By `data-test`. It throws when there is none. */
  get: (name: string) => HTMLElement;
  /** The outer overlay's root. */
  root: () => HTMLElement;
  /** The first part of that name in the page: `content`, `veil`, `spinner`, `status`. */
  part: (name: string) => HTMLElement | null;
  veils: () => HTMLElement[];
  set: (loading: boolean, which?: "outer" | "inner") => void;
  /** Sets it loading and waits for the veil. */
  veiled: () => Promise<void>;
  rerender: (props: PageProps) => Promise<void>;
}

function get(name: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(`[data-test="${name}"]`);
  if (!element) throw new Error(`Nothing with data-test="${name}"`);
  return element;
}

function part(name: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[data-ui="loading-overlay.${name}"]`);
}

export async function loadingPage(props: PageProps = {}): Promise<Staged> {
  const screen = await render(Page, props);
  const component = screen.component as unknown as {
    set: (loading: boolean, which?: "outer" | "inner") => void;
  };
  const set: Staged["set"] = (loading, which) => {
    component.set(loading, which);
  };
  return {
    get,
    part,
    set,
    root: () => {
      const root = document.querySelector<HTMLElement>('[data-ui="loading-overlay"]');
      if (!root) throw new Error("No overlay");
      return root;
    },
    veils: () => [...document.querySelectorAll<HTMLElement>('[data-ui="loading-overlay.veil"]')],
    veiled: async () => {
      set(true);
      await expect.poll(() => part("veil")?.dataset.state).toBe("open");
    },
    rerender: async (next) => {
      await screen.rerender(next);
    },
  };
}
