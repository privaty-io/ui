import type { ComponentProps } from "svelte";
import { expect, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import Page from "./truncate.fixture.svelte";

export type PageProps = ComponentProps<typeof Page>;

export const long = "Nordic Paper and Packaging Supplies of Greater Copenhagen";

export interface Staged {
  /** By `data-test`. It throws when there is none. */
  get: (name: string) => HTMLElement;
  /** The first text of the page. */
  root: () => HTMLElement;
  roots: () => HTMLElement[];
  clipped: () => boolean;
  /** The bubble that shows, if one does. */
  bubble: () => HTMLElement | null;
  rerender: (props: PageProps) => Promise<void>;
}

function get(name: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(`[data-test="${name}"]`);
  if (!element) throw new Error(`Nothing with data-test="${name}"`);
  return element;
}

function roots(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>('[data-ui="truncate"]')];
}

function root(): HTMLElement {
  const [first] = roots();
  if (first === undefined) throw new Error("No text");
  return first;
}

function clipped(): boolean {
  return "clipped" in root().dataset;
}

/** A page with the text, measured: clipped unless `fits` says it is not to be. */
export async function truncatePage(props: PageProps = {}, fits = false): Promise<Staged> {
  const screen = await render(Page, props);
  await expect.poll(clipped).toBe(!fits);
  return {
    get,
    root,
    roots,
    clipped,
    bubble: () => document.querySelector<HTMLElement>('[data-ui="tooltip"]:popover-open'),
    rerender: async (next) => {
      await screen.rerender(next);
    },
  };
}

/** Makes the page's pointer a coarse one, as far as the library can tell. */
export function coarsePointer(): void {
  const real = window.matchMedia.bind(window);
  vi.spyOn(window, "matchMedia").mockImplementation((query) => {
    if (!query.includes("coarse")) return real(query);
    const answer = {
      matches: true,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    return answer as unknown as MediaQueryList;
  });
}
