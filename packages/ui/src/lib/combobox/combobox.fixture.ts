import type { Component } from "svelte";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import type { OptionGroup, OptionItem } from "../collection/types.js";
import Page from "./combobox.fixture.svelte";
import Combobox from "./combobox.svelte";
import type { ComboboxProps } from "./types.js";

/** What the tests give as options: strings, options with more to say, and groups of them. */
export type Entry = string | OptionItem | OptionGroup<string | OptionItem>;
export type FieldProps = ComboboxProps<Entry>;

/** The callbacks, for mocks that are typed as what they stand in for. */
export type Changed = NonNullable<FieldProps["onvaluechange"]>;
export type Opened = NonNullable<FieldProps["onopenchange"]>;
export type Queried = NonNullable<FieldProps["onquerychange"]>;

// The component is generic over its options, which a component type cannot say.
export const Field = Combobox as unknown as Component<FieldProps, { focus: () => void }>;

export const countries = [
  { value: "at", label: "Austria" },
  { value: "be", label: "Belgium" },
  { value: "br", label: "Brazil" },
  { value: "dk", label: "Denmark" },
  { value: "de", label: "Germany" },
];

/** The props of the page. Written out: the type-aware lint cannot read them off a component. */
export interface PageProps {
  /** Props of the combobox. */
  combo?: Partial<FieldProps>;
  initial?: string | null;
  /** A footer with two buttons. */
  footer?: boolean;
}

export interface Staged {
  container: HTMLElement;
  root: HTMLElement;
  input: HTMLInputElement;
  /** An element by its `data-ui`, or null. */
  part: (name: string) => HTMLElement | null;
  /** An element of the page by its `data-test`. It throws when there is none. */
  get: (name: string) => HTMLElement;
  /** The surface the list is in while it is open: the popup, or the sheet. */
  surface: () => HTMLElement | null;
  /** The labels of the rows, as they are listed. */
  listed: () => string[];
  /** The text of the active row. */
  active: () => string | undefined;
  row: (label: string) => HTMLElement;
  /** The field of the sheet. */
  search: () => HTMLInputElement;
  /** What the page's state holds for the value, as JSON. */
  value: () => string;
  /** Whether the page's state says it is open, its text, and how often "Create" was pressed. */
  state: () => string;
  set: (next: string | null) => void;
  /** Types into the field, in place of what it holds. */
  type: (text: string) => Promise<void>;
  /** Whether the list is open, by what the browser shows. */
  isOpen: () => boolean;
  rerender: (props: PageProps) => Promise<void>;
}

function one(root: ParentNode, selector: string): HTMLElement {
  const found = root.querySelector<HTMLElement>(selector);
  if (!found) throw new Error(`Nothing matches ${selector}`);
  return found;
}

export async function comboPage(props: PageProps = {}): Promise<Staged> {
  const screen = await render(Page, props);
  const { container } = screen;
  const component = screen.component as unknown as Pick<Staged, "set">;
  const input = one(container, '[data-ui="combobox.input"]') as HTMLInputElement;
  const surface = (): HTMLElement | null =>
    container.querySelector<HTMLElement>('[id$="-popup"]:popover-open');
  const rows = (): HTMLElement[] => [...container.querySelectorAll<HTMLElement>('[role="option"]')];
  return {
    container,
    root: one(container, '[data-ui="combobox"]'),
    input,
    part: (name) => container.querySelector<HTMLElement>(`[data-ui="${name}"]`),
    get: (name) => one(document, `[data-test="${name}"]`),
    surface,
    listed: () => rows().map((row) => row.textContent.trim()),
    active: () =>
      rows()
        .find((row) => "active" in row.dataset)
        ?.textContent.trim(),
    row: (label) => {
      const found = rows().find((row) => row.textContent.trim() === label);
      if (!found) throw new Error(`no option "${label}"`);
      return found;
    },
    search: () => one(container, '[data-ui="combobox.search"]') as HTMLInputElement,
    value: () => one(container, '[data-test="value"]').textContent,
    state: () => one(container, '[data-test="state"]').textContent,
    set: (next) => {
      component.set(next);
    },
    type: (text) => userEvent.fill(input, text),
    isOpen: () => surface() !== null,
    rerender: async (next) => {
      await screen.rerender(next);
    },
  };
}

/** Presses keys, in the notation of `userEvent.keyboard`. */
export function press(keys: string): Promise<void> {
  return userEvent.keyboard(keys);
}

/** Opens the list with a key on the field, and waits for it. */
export async function opened(props: PageProps = {}, keys = "{ArrowDown}"): Promise<Staged> {
  const page = await comboPage(props);
  page.input.focus();
  await press(keys);
  await expect.poll(() => page.isOpen()).toBe(true);
  return page;
}
