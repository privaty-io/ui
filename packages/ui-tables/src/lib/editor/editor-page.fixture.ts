import { expect } from "vitest";
import { render } from "vitest-browser-svelte";
import { part, parts } from "../testing/page.fixture.js";
import Page from "./editor.fixture.svelte";
import { items, type EditorPage } from "./editor.fixture.js";

// The page of the editing tests in a browser, and what a test reads off it.

/** The page, with three items in the basic columns unless told otherwise. */
export async function edit(given: Partial<EditorPage> = {}): Promise<{
  rerender: (next: Partial<EditorPage>) => Promise<void>;
}> {
  const screen = await render(Page, { rows: items, ...given });
  return {
    rerender: async (next) => {
      await screen.rerender(next);
    },
  };
}

/** The row that is edited, or the row for a new one. */
export function editorRow(): HTMLElement {
  const found = document.querySelector<HTMLElement>('tr[data-ui="table.row"][data-editing]');
  if (!found) throw new Error("no editor is open");
  return found;
}

export function isOpen(): boolean {
  return document.querySelector('tr[data-ui="table.row"][data-editing]') !== null;
}

/** An action of the table, by what it does: the first of its kind, or the one at a place. */
export function action(name: string, at = 0): HTMLButtonElement {
  const found = [...document.querySelectorAll<HTMLButtonElement>(`[data-action="${name}"]`)].at(at);
  if (!found) throw new Error(`no ${name} action at ${String(at)}`);
  return found;
}

/** The input of a column's control in the editor: its text input, or its checkbox. */
export function input(field: string): HTMLInputElement {
  const found = editorRow().querySelector<HTMLInputElement>(
    `[data-column="${field}"] input:not([type="hidden"])`,
  );
  if (!found) throw new Error(`no input in the editor of ${field}`);
  return found;
}

/** The cell of a column in the editor's row. */
export function editorCell(field: string): HTMLElement {
  const found = editorRow().querySelector<HTMLElement>(`[data-column="${field}"]`);
  if (!found) throw new Error(`no cell of ${field} in the editor`);
  return found;
}

/** Where the editor's row stands among the rows of the body. */
export function editorPlace(): number {
  return parts("table.row", part("table.body")).indexOf(editorRow());
}

/** Waits until the editor's form takes input: one made with `createForm` does once it is live. */
export async function ready(): Promise<void> {
  await expect.poll(() => editorRow().querySelector("form")?.dataset.ready).toBe("");
}
