import type { Component } from "svelte";
import { render } from "vitest-browser-svelte";
import { still } from "../testing/stage.fixture.js";
import Page from "./collapsible.fixture.svelte";
import type { CollapsibleProps } from "./types.js";

export type Changed = NonNullable<CollapsibleProps["onopenchange"]>;

/** The props of the page. */
export interface PageProps {
  /** Props of the Collapsible. */
  collapsible?: Partial<CollapsibleProps>;
  initial?: boolean;
  /** The page keeps what it has: a write through the binding is not taken. */
  refuse?: boolean;
  /**
   * What opens it: the built-in row with a title, a snippet of the page's own (a button in a
   * heading), one that does not spread its props, or neither a title nor a snippet.
   */
  trigger?: "title" | "own" | "unspread" | "none";
  onopenchange?: Changed;
}

interface Exports {
  set: (next: boolean) => void;
  more: () => void;
}

const PageOf = Page as unknown as Component<PageProps, Exports>;

/** Renders the page. The motion is taken out of it unless `moving` gives it a duration. */
export async function collapsiblePage(props: PageProps = {}, moving?: string) {
  const screen = await render(PageOf, props);
  const { container } = screen;
  if (moving === undefined) still(container);
  else container.style.setProperty("--ui-duration-normal", moving);
  const find = (name: string): HTMLElement | null =>
    container.querySelector<HTMLElement>(`[data-ui="${name}"]`);
  return {
    container,
    root: () => find("collapsible") as HTMLElement,
    /** The built-in trigger, or the page's own. */
    trigger: () =>
      (find("collapsible.trigger") ?? container.querySelector('[data-test="own"]')) as HTMLElement,
    /** The content, while it is in the page. */
    content: () => find("collapsible.content"),
    field: () => container.querySelector("input") as HTMLInputElement,
    /** What the page's state holds. */
    value: () => container.querySelector('[data-test="value"]')?.textContent.trim(),
    set: (next: boolean): void => {
      screen.component.set(next);
    },
    more: (): void => {
      screen.component.more();
    },
  };
}
