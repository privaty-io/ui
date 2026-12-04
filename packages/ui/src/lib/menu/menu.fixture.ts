import { render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { expect } from "vitest";
import { parts } from "../testing/stage.fixture.js";
import Page from "./menu.fixture.svelte";
import type { MenuChangeDetail, MenuProps } from "./types.js";

export type Ran = (name: string) => void;
export type Changed = (open: boolean, detail: MenuChangeDetail) => void;
export type Checked = (checked: boolean, detail: Record<string, never>) => void;
export type Chosen = (value: string, detail: Record<string, never>) => void;

/** The props of the page. */
export interface PageProps {
  /** Props of the menu. */
  menu?: Partial<MenuProps>;
  /** What the menu holds: a few actions, every kind of item, menus in menus, or nothing. */
  kind?: "actions" | "kinds" | "nested" | "empty";
  /** One more action, after the first. */
  extra?: boolean;
  /** Called by every item that is run, with its name. */
  onrun?: Ran;
  onchecked?: Checked;
  onchosen?: Chosen;
  /** What the first submenu reports. */
  onsub?: Changed;
  /** The menu has no trigger: the page opens it. */
  bare?: boolean;
}

export interface Staged {
  container: HTMLElement;
  /** An element of the page by its `data-test`. It throws when there is none. */
  get: (name: string) => HTMLElement;
  /** The lists that can be seen, outermost first. */
  lists: () => HTMLElement[];
  /** The labels of the rows of a list. Default: the first that can be seen. */
  rows: (list?: HTMLElement) => string[];
  /** The row with this label, in a menu that is open. It throws when there is none. */
  row: (label: string) => HTMLElement;
  /** The label of the row focus is on, or the name of whatever else has it. */
  focus: () => string;
  /** What the page's state says: open, the checkbox item, the radio group. */
  state: () => string;
  set: (open: boolean) => void;
  /** Presses the trigger, and waits for focus to be in the menu. */
  open: () => Promise<void>;
  rerender: (props: PageProps) => Promise<void>;
}

function find(name: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(`[data-test="${name}"]`);
  if (!element) throw new Error(`Nothing with data-test="${name}"`);
  return element;
}

function labelOf(item: Element): string {
  return item.querySelector('[data-ui="menu-item.label"]')?.textContent.trim() ?? "";
}

function lists(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>('[role="menu"]')].filter(
    (list) => !list.hasAttribute("hidden") && list.closest(":popover-open") !== null,
  );
}

function row(label: string): HTMLElement {
  const found = parts(document, "menu-item").find(
    (item) => labelOf(item) === label && item.closest('[role="menu"]:not([hidden])') !== null,
  );
  if (!found) throw new Error(`No row "${label}"`);
  return found;
}

function focus(): string {
  const active = document.activeElement;
  if (!(active instanceof HTMLElement)) return "";
  if (active.dataset.ui === "menu-item") return labelOf(active);
  return active.dataset.test ?? active.dataset.ui ?? active.tagName;
}

export async function menuPage(props: PageProps = {}): Promise<Staged> {
  const screen = await render(Page, props);
  const component = screen.component as unknown as { set: (open: boolean) => void };
  return {
    container: screen.container,
    get: find,
    lists,
    rows: (list = lists()[0]) =>
      parts(list ?? document.createElement("div"), "menu-item")
        .filter((item) => item.closest('[role="menu"]') === list)
        .map((item) => labelOf(item)),
    row,
    focus,
    state: () => find("state").textContent,
    set: (open) => {
      component.set(open);
    },
    open: async () => {
      await userEvent.click(find("trigger"));
      await expect.poll(() => document.activeElement?.closest('[role="menu"]')).not.toBeNull();
    },
    rerender: async (next) => {
      await screen.rerender(next);
    },
  };
}
