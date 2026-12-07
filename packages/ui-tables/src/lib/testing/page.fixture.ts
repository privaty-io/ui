import { announce } from "@privaty/ui";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import Page from "../table/table.fixture.svelte";
import { people, plain, type TablePage } from "../table/table.fixture.js";

// The table's test page in a browser, and what a test reads off it.

export function silence(): void {
  // A warning that is expected.
}

export function part(name: string, root: ParentNode = document): HTMLElement {
  const found = root.querySelector<HTMLElement>(`[data-ui="${name}"]`);
  if (!found) throw new Error(`no part ${name}`);
  return found;
}

export function parts(name: string, root: ParentNode = document): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(`[data-ui="${name}"]`)];
}

export const texts = (elements: readonly Element[]): string[] =>
  elements.map((element) => element.textContent.trim());

/** The table's page, with three people in three plain columns unless told otherwise. */
export async function show(given: Partial<TablePage> = {}): Promise<{
  rerender: (next: Partial<TablePage>) => Promise<void>;
}> {
  const page: TablePage = { rows: people, columns: plain, ...given };
  const screen = await render(Page, page);
  return {
    rerender: async (next) => {
      await screen.rerender(next);
    },
  };
}

/** Waits until the table has measured itself, which is a frame after it mounted. */
export async function measured(): Promise<void> {
  await expect
    .poll(() => part("table.scroll").style.getPropertyValue("--ui-table-view-width"))
    .not.toBe("");
}

/** The header of a column. */
export function header(field: string): HTMLElement {
  const found = parts("table.header").find((candidate) => candidate.dataset.column === field);
  if (!found) throw new Error(`no header of ${field}`);
  return found;
}

/** What the cells of a column show, row by row. */
export function column(field: string): string[] {
  return texts(parts("table.cell").filter((cell) => cell.dataset.column === field));
}

/** What the test page holds of the table's state: what it bound, or was told. */
export function held(): { sort: unknown; page: number | undefined; pageSize: number | undefined } {
  const { sort, page, size } =
    document.querySelector<HTMLElement>('[data-test="box"]')?.dataset ?? {};
  return {
    sort: JSON.parse(sort ?? "null"),
    page: page === undefined ? undefined : Number(page),
    pageSize: size === undefined ? undefined : Number(size),
  };
}

export function px(length: string): number {
  return Number(length.replace(/px$/u, ""));
}

/** What the announcer was given to say politely, and has not been cleared. */
export function announced(): string[] {
  const region = document.querySelector('[data-ui="announcer.polite"]');
  return [...(region?.children ?? [])].map((entry) => entry.textContent);
}

export function clearAnnouncements(): void {
  for (const region of document.querySelectorAll('[data-ui^="announcer."]')) {
    region.replaceChildren();
  }
}

/** For the `beforeAll` of a file that reads `announced()`: the live regions take a message. */
export async function announcerReady(): Promise<void> {
  announce("ready");
  await new Promise((resolve) => {
    setTimeout(resolve, 200);
  });
  clearAnnouncements();
}

/** What has the focus, by its part, by what a test marked it as, or by its tag. */
export function focused(): string {
  const active = document.activeElement;
  if (!(active instanceof HTMLElement) || active === document.body) return "body";
  return active.dataset.ui ?? active.dataset.test ?? active.tagName.toLowerCase();
}

/** The table's Delete actions, row by row. */
export function deletes(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>('[data-action="delete"]')];
}

/** The question a table asks before a delete, while it is in the page. */
export function question(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[data-ui="confirm-dialog"]');
}

/** The list of open rows the page holds, where it has one. */
export function opened(): unknown {
  const { expanded } = document.querySelector<HTMLElement>('[data-test="box"]')?.dataset ?? {};
  return JSON.parse(expanded ?? "null");
}

/**
 * Moves the pointer off everything a test renders. It stays where the last test left it, and
 * an action the next test renders there is hovered: its tooltip then lies over the action of
 * the next row. For the `afterEach` of a file that presses actions, after `cleanup()`.
 */
export async function pointerAway(): Promise<void> {
  const corner = document.createElement("div");
  corner.id = "pointer-away";
  corner.style.cssText = "position:fixed;right:0;bottom:0;width:4px;height:4px";
  document.body.append(corner);
  await userEvent.hover(corner);
  corner.remove();
}
