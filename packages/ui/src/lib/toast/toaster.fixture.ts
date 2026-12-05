import { render } from "vitest-browser-svelte";
import Page from "./toaster.fixture.svelte";
import type { ToastDismissReason, ToasterProps } from "./types.js";

export interface PageProps {
  toaster?: ToasterProps;
  /** A second toaster, which is one too many. */
  second?: boolean;
  /** A dialog in the page, opened with `set`. */
  dialog?: boolean;
  /** Toasts are drawn by a snippet of the page. */
  custom?: boolean;
  /** Text runs from the right. */
  rtl?: boolean;
  /** Transitions keep their time. */
  moving?: boolean;
}

export type Dismissed = (detail: { reason: ToastDismissReason }) => void;

export interface Staged {
  region: HTMLElement;
  /** The toasts on screen that are not on their way out, in the order of the page. */
  items: () => HTMLElement[];
  titles: () => string[];
  /** The toast with a title. It throws when there is none. */
  item: (title: string) => HTMLElement;
  /** A part of that toast, by the end of its `data-ui`. */
  piece: (title: string, name: string) => HTMLElement;
  /** Where focus is: a toast, a part of one, or the text of something in the page. */
  focused: () => string;
  /** An element of the page by its `data-test`. */
  get: (name: string) => HTMLElement;
  /** Opens or closes the page's dialog. */
  set: (open: boolean) => void;
}

const titleOf = (element: Element | null | undefined): string =>
  element?.querySelector('[data-ui="toast.title"], [data-test="custom"]')?.textContent.trim() ?? "";

const items = (): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>('[data-ui="toast"]:not([inert])'),
];

function item(title: string): HTMLElement {
  const found = items().find((other) => titleOf(other) === title);
  if (!found) throw new Error(`No toast "${title}"`);
  return found;
}

function get(name: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(`[data-test="${name}"]`);
  if (!element) throw new Error(`Nothing with data-test="${name}"`);
  return element;
}

function focused(): string {
  const active = document.activeElement;
  const toast = active?.closest('[data-ui="toast"]');
  if (!(active instanceof HTMLElement) || active === document.body) return "body";
  if (toast === active) return `toast:${titleOf(toast)}`;
  if (toast) return `${active.dataset.ui ?? ""}:${titleOf(toast)}`;
  return active.textContent.trim();
}

export async function toasterPage(props: PageProps = {}): Promise<Staged> {
  const screen = await render(Page, props);
  const component = screen.component as unknown as { set: (open: boolean) => void };
  const region = document.querySelector<HTMLElement>('[data-ui="toaster"]');
  if (!region) throw new Error("No toaster");
  return {
    region,
    items,
    titles: () => items().map((other) => titleOf(other)),
    item,
    piece: (title, name) => {
      const found = item(title).querySelector<HTMLElement>(`[data-ui="toast.${name}"]`);
      if (!found) throw new Error(`No ${name} in "${title}"`);
      return found;
    },
    focused,
    get,
    set: (open) => {
      component.set(open);
    },
  };
}
