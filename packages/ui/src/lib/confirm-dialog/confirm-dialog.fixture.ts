import type { ComponentProps } from "svelte";
import { expect } from "vitest";
import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import Page from "./confirm-dialog.fixture.svelte";

export type PageProps = ComponentProps<typeof Page>;

interface Exports {
  set: (open: boolean) => void;
  finish: (how: "resolve" | "false" | "reject") => void;
}

export interface Staged extends Exports {
  /** By `data-test`, or by the end of a `data-ui`: `confirm`, `cancel`, `phrase-text`. */
  get: (name: string) => HTMLElement;
  surface: () => HTMLElement | null;
  /** The field the phrase is typed into. */
  field: () => HTMLInputElement;
  /** Open, times confirmed, times cancelled. */
  state: () => string;
  rerender: (props: PageProps) => Promise<void>;
}

function find(name: string): HTMLElement | null {
  return document.querySelector<HTMLElement>(
    `[data-test="${name}"], [data-ui="confirm-dialog.${name}"], [data-ui="dialog.${name}"]`,
  );
}

function get(name: string): HTMLElement {
  const element = find(name);
  if (!element) throw new Error(`Nothing named ${name}`);
  return element;
}

function surface(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[data-ui="confirm-dialog"]');
}

/** A page with the dialog open, from its trigger. */
export async function confirmPage(props: PageProps = {}): Promise<Staged> {
  const screen = await render(Page, props);
  const component = screen.component as unknown as Exports;
  await userEvent.click(get("trigger"));
  await expect.poll(() => surface()?.closest(":popover-open")).toBeTruthy();
  return {
    get,
    surface,
    field: () => {
      const input = surface()?.querySelector("input");
      if (!input) throw new Error("No phrase field");
      return input;
    },
    state: () => get("state").textContent,
    set: (open) => {
      component.set(open);
    },
    finish: (how) => {
      component.finish(how);
    },
    rerender: async (next) => {
      await screen.rerender(next);
    },
  };
}
