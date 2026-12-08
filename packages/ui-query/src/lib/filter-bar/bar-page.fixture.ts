import { expect, vi } from "vitest";
import { page as screen, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import { marked, part, parts } from "../testing/page.fixture.js";
import type { BarApi, BarPage, Changed } from "./bar.fixture.js";
import Bar from "./bar.fixture.svelte";

// What the browser tests of the filter bar do to its page and read off it.

export async function show(given: BarPage = {}) {
  const onchange = vi.fn<Changed>();
  const rendered = await render(Bar, { onchange, ...given });
  const list = (rendered.component as unknown as BarApi).state();
  const reasons = (): string[] => onchange.mock.calls.map(([, detail]) => detail.reason);
  return { rendered, list, reasons };
}

/** What each chip says, without the name of its remove button. */
export function chips(): string[] {
  return parts("filter-bar.chip").map((item) => part("tag.label", item).textContent.trim());
}

/** The label of the chip at a place: a button where the chip can be pressed. */
export function chip(index: number): HTMLElement {
  const found = parts("filter-bar.chip").at(index);
  if (!found) throw new Error(`no chip at ${String(index)}`);
  return part("tag.label", found);
}

export function removeOf(index: number): HTMLElement {
  const found = parts("filter-bar.chip").at(index);
  if (!found) throw new Error(`no chip at ${String(index)}`);
  return part("tag.remove", found);
}

export const add = (): HTMLElement => part("filter-bar.add");

/** The editor that is open: a popover beside its trigger, or a sheet. Null when none is. */
export function editor(): HTMLElement | null {
  return document.querySelector<HTMLElement>(
    '[data-presentation]:popover-open:has([data-ui="filter-bar.editor"])',
  );
}

export async function open(trigger: HTMLElement): Promise<HTMLElement> {
  trigger.click();
  await expect.poll(editor).not.toBeNull();
  const found = editor();
  if (!found) throw new Error("no editor opened");
  // An anchored layer is placed a frame after it is shown.
  if (found.dataset.presentation === "popover") {
    await expect.poll(() => found.dataset.placement).toBeTruthy();
  }
  return found;
}

type Chooser = "editor-field" | "editor-operator" | "editor-value";

/** What a chooser of the editor shows as chosen. */
export function chosen(name: Chooser): string {
  return part("select.value", part(`filter-bar.${name}`)).textContent.trim();
}

/** Chooses in a select of the editor, by what the option says. */
export async function choose(name: Chooser, option: string): Promise<void> {
  await userEvent.click(part("select.trigger", part(`filter-bar.${name}`)));
  await screen.getByRole("option", { name: option, exact: true }).click();
}

/** The input of the value control, where it has one. */
export function valueInput(): HTMLInputElement {
  const found = part("filter-bar.editor-value").querySelector("input:not([type=hidden])");
  if (!(found instanceof HTMLInputElement)) throw new TypeError("the value control has no input");
  return found;
}

/** What the page's state holds, as the page wrote it out: for a state the test cannot reach. */
export function written(): unknown {
  return JSON.parse(marked("box").dataset.text ?? "null");
}

export const press = (name: string): Promise<void> =>
  screen.getByRole("button", { name, exact: true }).click();

export const focused = (): Element | null => document.activeElement;
