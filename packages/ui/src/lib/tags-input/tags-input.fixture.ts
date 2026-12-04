import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import Page from "./tags-input.fixture.svelte";
import type { TagsInputProps } from "./types.js";

/** The callbacks, for mocks that are typed as what they stand in for. */
export type Changed = NonNullable<TagsInputProps["onvaluechange"]>;
export type Rejected = NonNullable<TagsInputProps["onreject"]>;

/** The props of the page. Written out: the type-aware lint cannot read them off a component. */
export interface PageProps {
  /** Props of the control. */
  tags?: Partial<TagsInputProps>;
  /** What is bound as it mounts. Left out, `undefined` is. */
  initial?: string[];
}

export interface Staged {
  container: HTMLElement;
  root: HTMLElement;
  input: HTMLInputElement;
  /** An element by its `data-ui`, or null. */
  part: (name: string) => HTMLElement | null;
  /** An element of the page by its `data-test`. It throws when there is none. */
  get: (name: string) => HTMLElement;
  /** The texts of the tags, as they are shown. */
  shown: () => string[];
  /** The remove buttons of the tags: where focus is when it is on a tag. */
  stops: () => HTMLElement[];
  /** The tag that has focus, by its text. */
  onTag: () => string | undefined;
  /** What the page's state holds, as JSON, or "undefined". */
  value: () => string;
  set: (next: string[] | undefined) => void;
  /** The message under the box. */
  error: () => string | undefined;
  /** Pastes text into the field, at its cursor. */
  paste: (text: string) => void;
}

function one(root: ParentNode, selector: string): HTMLElement {
  const found = root.querySelector<HTMLElement>(selector);
  if (!found) throw new Error(`Nothing matches ${selector}`);
  return found;
}

export async function tagsPage(props: PageProps = {}): Promise<Staged> {
  const screen = await render(Page, props);
  const { container } = screen;
  const component = screen.component as unknown as Pick<Staged, "set">;
  const input = one(container, '[data-ui="tags-input.input"]') as HTMLInputElement;
  const stops = (): HTMLElement[] => [
    ...container.querySelectorAll<HTMLElement>('[data-ui="tag.remove"]'),
  ];
  const labels = (): HTMLElement[] => [
    ...container.querySelectorAll<HTMLElement>('[data-ui="tag.label"]'),
  ];
  return {
    container,
    root: one(container, '[data-ui="tags-input"]'),
    input,
    part: (name) => container.querySelector<HTMLElement>(`[data-ui="${name}"]`),
    get: (name) => one(document, `[data-test="${name}"]`),
    shown: () => labels().map((label) => label.textContent.trim()),
    stops,
    onTag: () => {
      const tag = document.activeElement?.closest('[data-ui="tag"]');
      return tag?.querySelector('[data-ui="tag.label"]')?.textContent.trim();
    },
    value: () => one(container, '[data-test="value"]').textContent,
    set: (next) => {
      component.set(next);
    },
    error: () => container.querySelector('[data-ui="field.error"]')?.textContent.trim(),
    paste: (text) => {
      const clipboardData = new DataTransfer();
      clipboardData.setData("text/plain", text);
      // Firefox gives an event that a script made a clipboard of its own, filled from these.
      const firefox = { dataType: "text/plain", data: text };
      const init: ClipboardEventInit = { clipboardData, bubbles: true, cancelable: true };
      input.dispatchEvent(new ClipboardEvent("paste", { ...init, ...firefox }));
    },
  };
}

/** Presses keys, in the notation of `userEvent.keyboard`. */
export function press(keys: string): Promise<void> {
  return userEvent.keyboard(keys);
}

/** A page with focus in the field, and what `keys` typed there. */
export async function typed(keys: string, props: PageProps = {}): Promise<Staged> {
  const page = await tagsPage(props);
  page.input.focus();
  await press(keys);
  expect(document.activeElement).toBeInstanceOf(HTMLElement);
  return page;
}
