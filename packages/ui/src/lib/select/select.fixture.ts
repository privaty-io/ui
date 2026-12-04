import type { Component } from "svelte";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import type { OptionGroup, OptionItem } from "../collection/types.js";
import { byId } from "../testing/stage.fixture.js";
import Page from "./select.fixture.svelte";
import Select from "./select.svelte";
import type { SelectProps } from "./types.js";

/** What the tests give as options: strings, options with more to say, and groups of them. */
export type Entry = string | OptionItem | OptionGroup<string | OptionItem>;
export type FieldProps = SelectProps<Entry>;

/** The callbacks, for mocks that are typed as what they stand in for. */
export type Changed = NonNullable<FieldProps["onvaluechange"]>;
export type Opened = NonNullable<FieldProps["onopenchange"]>;
export type Queried = NonNullable<FieldProps["onquerychange"]>;

// The component is generic over its options, which a component type cannot say.
export const Field = Select as unknown as Component<FieldProps, { focus: () => void }>;

export const fruits = ["Apple", "Apricot", "Banana", "Blueberry", "Cherry"];

/** The props of the page. Written out: the type-aware lint cannot read them off a component. */
export interface PageProps {
  /** Props of the select. */
  select?: Partial<FieldProps>;
  initial?: string | null;
  /** The page keeps what it has: a write through the binding of `open` is not taken. */
  refuse?: boolean;
  /** A footer with two buttons. */
  footer?: boolean;
  /** Rows, the box and the empty message drawn by the page. */
  custom?: boolean;
}

export interface Staged {
  container: HTMLElement;
  root: HTMLElement;
  trigger: HTMLButtonElement;
  /** An element by its `data-ui`, or null. */
  part: (name: string) => HTMLElement | null;
  /** An element of the page by its `data-test`. It throws when there is none. */
  get: (name: string) => HTMLElement;
  /** The surface the list is in while it is open: the popup, or the sheet. */
  surface: () => HTMLElement | null;
  rows: () => HTMLElement[];
  /** The labels of the rows, as they are listed. */
  listed: () => string[];
  /** The text of the active row. */
  active: () => string | undefined;
  /** The text of the rows that say they are selected. */
  selected: () => string[];
  row: (label: string) => HTMLElement;
  search: () => HTMLInputElement;
  /** What the page's state holds for the value, as JSON. */
  value: () => string;
  /** Whether the page's state says it is open, and its search text. */
  state: () => string;
  set: (next: string | null) => void;
  setOpen: (next: boolean) => void;
  /** Opens the list with a press on the trigger, and waits for it. */
  open: () => Promise<void>;
  /** Whether the list is open, by what the browser shows. */
  isOpen: () => boolean;
  rerender: (props: PageProps) => Promise<void>;
}

function one(root: ParentNode, selector: string): HTMLElement {
  const found = root.querySelector<HTMLElement>(selector);
  if (!found) throw new Error(`Nothing matches ${selector}`);
  return found;
}

const labelOf = (row: Element): string =>
  (row.querySelector("[data-test-label]") ?? row).textContent.trim();

export async function selectPage(props: PageProps = {}): Promise<Staged> {
  const screen = await render(Page, props);
  const { container } = screen;
  const component = screen.component as unknown as Pick<Staged, "set" | "setOpen">;
  const trigger = one(container, '[data-ui="select.trigger"]') as HTMLButtonElement;
  const surface = (): HTMLElement | null =>
    container.querySelector<HTMLElement>('[id$="-popup"]:popover-open');
  const rows = (): HTMLElement[] => [...container.querySelectorAll<HTMLElement>('[role="option"]')];
  return {
    container,
    root: one(container, '[data-ui="select"]'),
    trigger,
    part: (name) => container.querySelector<HTMLElement>(`[data-ui="${name}"]`),
    get: (name) => one(document, `[data-test="${name}"]`),
    surface,
    rows,
    listed: () => rows().map((row) => labelOf(row)),
    active: () =>
      rows()
        .find((row) => "active" in row.dataset)
        ?.textContent.trim(),
    selected: () =>
      rows()
        .filter((row) => row.ariaSelected === "true")
        .map((row) => labelOf(row)),
    row: (label) => {
      const found = rows().find((row) => labelOf(row) === label);
      if (!found) throw new Error(`no option "${label}"`);
      return found;
    },
    search: () => one(container, '[data-ui="select.search"]') as HTMLInputElement,
    value: () => one(container, '[data-test="value"]').textContent,
    state: () => one(container, '[data-test="state"]').textContent,
    set: (next) => {
      component.set(next);
    },
    setOpen: (next) => {
      component.setOpen(next);
    },
    open: async () => {
      await userEvent.click(trigger);
      await expect.poll(() => surface()).not.toBeNull();
    },
    isOpen: () => surface() !== null,
    rerender: async (next) => {
      await screen.rerender(next);
    },
  };
}

/** The element an id list names first, for `aria-activedescendant` and `aria-controls`. */
export function named(element: Element | null, attribute: string): HTMLElement | null {
  return byId(element?.getAttribute(attribute)?.split(" ")[0]);
}

/** Presses keys, in the notation of `userEvent.keyboard`. */
export function press(keys: string): Promise<void> {
  return userEvent.keyboard(keys);
}
