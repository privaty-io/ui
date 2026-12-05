import { render } from "vitest-browser-svelte";
import Page from "./pagination.fixture.svelte";
import type { PaginationChangeDetail, PaginationProps } from "./types.js";

export interface PageProps {
  pagination?: PaginationProps;
  /** What the page binds as `page` and as `pageSize` to begin with. */
  initial?: number;
  initialSize?: number;
  /** The width of the box around the pagination, as a CSS length. */
  width?: string;
  /** A button of the pagination's size beside it, to compare heights with. */
  probe?: boolean;
}

export type Changed = (value: number, detail: PaginationChangeDetail) => void;

export interface Staged {
  root: HTMLElement;
  /** The row as it is seen: `< 1 [2] 3 ... 20 >`, the current page in brackets. */
  row: () => string;
  /** A control by its accessible name. It throws when there is none. */
  control: (name: string) => HTMLElement;
  /** The controls that are unavailable, by name. */
  off: () => string[];
  /** What the page has bound. */
  bound: () => { page: number | undefined; pageSize: number | undefined };
  set: (page: number) => void;
  rerender: (props: PageProps) => Promise<void>;
}

const marks: Record<string, string> = {
  "pagination.first": "<<",
  "pagination.previous": "<",
  "pagination.next": ">",
  "pagination.last": ">>",
  "pagination.ellipsis": "...",
};

function seen(item: Element): string | undefined {
  if (!(item instanceof HTMLElement) || getComputedStyle(item).display === "none") return undefined;
  const part = item.querySelector<HTMLElement>("[data-ui]");
  const name = part?.dataset.ui ?? "";
  if (name === "pagination.status") {
    return getComputedStyle(item).position === "absolute" ? undefined : part?.textContent.trim();
  }
  const text = part?.textContent.trim() ?? "";
  return marks[name] ?? (part?.getAttribute("aria-current") === "page" ? `[${text}]` : text);
}

export async function paginationPage(props: PageProps = {}): Promise<Staged> {
  const screen = await render(Page, props);
  const component = screen.component as unknown as {
    bound: Staged["bound"];
    set: Staged["set"];
  };
  const root = document.querySelector<HTMLElement>('[data-ui="pagination"]');
  if (!root) throw new Error("No pagination");
  const controls = (): HTMLElement[] => [
    ...root.querySelectorAll<HTMLElement>('[data-ui="pagination.list"] :is(a, button)'),
  ];
  return {
    root,
    row: () =>
      [...root.querySelectorAll('[data-ui="pagination.list"] > li')]
        .map((item) => seen(item))
        .filter((text) => text !== undefined)
        .join(" "),
    control: (name) => {
      const found = controls().find((other) => other.getAttribute("aria-label") === name);
      if (!found) throw new Error(`No control named "${name}"`);
      return found;
    },
    off: () =>
      controls()
        .filter((other) => other.getAttribute("aria-disabled") === "true")
        .map((other) => other.getAttribute("aria-label") ?? ""),
    bound: () => component.bound(),
    set: (page) => {
      component.set(page);
    },
    rerender: async (next) => {
      await screen.rerender(next);
    },
  };
}
