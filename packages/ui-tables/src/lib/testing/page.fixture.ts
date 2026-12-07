import { announce } from "@privaty/ui";
import { expect } from "vitest";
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
