import type { ComponentProps } from "svelte";
import { expect } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import Page from "./sheet.fixture.svelte";

export type PageProps = ComponentProps<typeof Page>;

export interface Staged {
  /** By `data-test`, or a part by the end of its `data-ui`: `handle`, `body`, `close`. */
  get: (name: string) => HTMLElement;
  surface: () => HTMLElement;
  /** Whether the sheet is in the page at all. */
  there: () => boolean;
  state: () => string;
  set: (open: boolean) => void;
  rerender: (props: PageProps) => Promise<void>;
  /** Opens it again from its trigger, once it has left. */
  again: () => Promise<void>;
}

function get(name: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(
    `[data-test="${name}"], [data-ui="sheet.${name}"]`,
  );
  if (!element) throw new Error(`Nothing named ${name}`);
  return element;
}

function there(): boolean {
  return document.querySelector('[data-ui="sheet"]') !== null;
}

async function opened(): Promise<void> {
  await userEvent.click(get("trigger"));
  await expect.poll(() => document.querySelector('[data-ui="sheet"]:popover-open')).not.toBeNull();
}

/** A page with the sheet open, from its trigger. */
export async function sheetPage(props: PageProps = {}): Promise<Staged> {
  const screen = await render(Page, props);
  const component = screen.component as unknown as { set: (open: boolean) => void };
  await opened();
  return {
    get,
    there,
    surface: () => {
      const surface = document.querySelector<HTMLElement>('[data-ui="sheet"]');
      if (!surface) throw new Error("No sheet");
      return surface;
    },
    state: () => get("state").textContent,
    set: (open) => {
      component.set(open);
    },
    rerender: async (next) => {
      await screen.rerender(next);
    },
    again: async () => {
      await expect.poll(there).toBe(false);
      await opened();
    },
  };
}
