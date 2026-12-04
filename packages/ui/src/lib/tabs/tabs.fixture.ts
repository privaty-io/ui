import type { Component } from "svelte";
import { render } from "vitest-browser-svelte";
import { part, parts } from "../testing/stage.fixture.js";
import type { Key } from "../types.js";
import Page from "./tabs.fixture.svelte";
import type { TabsProps } from "./types.js";

export type Changed = NonNullable<TabsProps["onvaluechange"]>;

export interface Item {
  value: Key;
  label: string;
  disabled?: boolean;
  /** What the page tells two tabs apart by, where they have one value. */
  id?: string;
}

/** The props of the page. */
export interface PageProps {
  /** Props of the Tabs. */
  tabs?: Partial<TabsProps>;
  /** Default: "One", "Two" and "Three", with those words in lower case as values. */
  items?: Item[];
  initial?: Key | null;
  /** What a panel holds beside its text. */
  content?: "text" | "button" | "field";
  onvaluechange?: Changed;
}

interface Exports {
  set: (next: Key | null) => void;
  list: (next: Item[]) => void;
}

const PageOf = Page as unknown as Component<PageProps, Exports>;

function label(element: Element | null | undefined): string {
  return element?.textContent.trim() ?? "";
}

/** The label of the tab focus is on, or what else has it. */
export function focused(): string {
  const active = document.activeElement as HTMLElement | null;
  if (active?.dataset.ui === "tab.panel") return `panel ${label(active.querySelector("p"))}`;
  return label(active);
}

export async function tabsPage(props: PageProps = {}) {
  const screen = await render(PageOf, props);
  const { container } = screen;
  const tabs = (): HTMLElement[] => parts(container, "tab");
  return {
    container,
    root: () => part(container, "tabs"),
    list: () => part(container, "tabs.list"),
    tabs,
    labels: () => tabs().map((tab) => label(tab)),
    /** The tab with this label. Throws when there is none. */
    tab: (name: string): HTMLElement => {
      const found = tabs().find((tab) => label(tab) === name);
      if (!found) throw new Error(`no tab "${name}"`);
      return found;
    },
    /** The labels of the tabs that say they are selected. */
    selected: () =>
      tabs()
        .filter((tab) => tab.ariaSelected === "true")
        .map((tab) => label(tab)),
    stops: () => tabs().map((tab) => tab.tabIndex),
    panels: () => parts(container, "tab.panel"),
    /** The text of the panels that are not hidden. */
    showing: () =>
      parts(container, "tab.panel")
        .filter((panel) => panel.hidden === false)
        .map((panel) => label(panel.querySelector("p"))),
    /** What the page's state holds, as JSON. */
    value: () => label(container.querySelector('[data-test="value"]')),
    set: (next: Key | null): void => {
      screen.component.set(next);
    },
    relist: (next: Item[]): void => {
      screen.component.list(next);
    },
  };
}
