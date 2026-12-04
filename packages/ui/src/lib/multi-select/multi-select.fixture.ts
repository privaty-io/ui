import type { Component } from "svelte";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import type { OptionGroup, OptionItem } from "../collection/types.js";
import Page from "./multi-select.fixture.svelte";
import MultiSelect from "./multi-select.svelte";
import type { MultiSelectProps } from "./types.js";

/** What the tests give as options: strings, options with more to say, and groups of them. */
export type Entry = string | OptionItem | OptionGroup<string | OptionItem>;
export type FieldProps = MultiSelectProps<Entry>;

/** The callbacks, for mocks that are typed as what they stand in for. */
export type Changed = NonNullable<FieldProps["onvaluechange"]>;
export type Opened = NonNullable<FieldProps["onopenchange"]>;

// The component is generic over its options, which a component type cannot say.
export const Field = MultiSelect as unknown as Component<FieldProps, { focus: () => void }>;

export const fruits = ["Apple", "Apricot", "Banana", "Blueberry", "Cherry"];

/** The props of the page. Written out: the type-aware lint cannot read them off a component. */
export interface PageProps {
  /** Props of the multi-select. */
  select?: Partial<FieldProps>;
  initial?: string[];
  /** A footer with two buttons. */
  footer?: boolean;
  /** Tags drawn by the page. */
  custom?: boolean;
  /** The width of what the field stands in, as CSS. */
  width?: string;
}

export interface Staged {
  container: HTMLElement;
  root: HTMLElement;
  trigger: HTMLButtonElement;
  /** An element by its `data-ui`, or null. */
  part: (name: string) => HTMLElement | null;
  /** An element of the page by its `data-test`. It throws when there is none. */
  get: (name: string) => HTMLElement;
  surface: () => HTMLElement | null;
  rows: () => HTMLElement[];
  /** The text of the active row. */
  active: () => string | undefined;
  /** The text of the rows that say they are selected. */
  selected: () => string[];
  row: (label: string) => HTMLElement;
  /** The labels of the tags that are shown, in their order. */
  tags: () => string[];
  /** The remove button of the tag with this label. */
  remover: (label: string) => HTMLElement;
  /** What the count of the tags that do not fit says, or null. */
  count: () => string | null;
  /** What the page's state holds for the value, as JSON. */
  value: () => string;
  /** Whether the page's state says it is open, and its search text. */
  state: () => string;
  set: (next: string[] | undefined) => void;
  /** Opens the list with a press on the trigger, and waits for it. */
  open: () => Promise<void>;
  isOpen: () => boolean;
  rerender: (props: PageProps) => Promise<void>;
}

function one(root: ParentNode, selector: string): HTMLElement {
  const found = root.querySelector<HTMLElement>(selector);
  if (!found) throw new Error(`Nothing matches ${selector}`);
  return found;
}

const labelOf = (element: Element): string =>
  one(element, '[data-ui="tag.label"]').textContent.trim();

type Read = Pick<
  Staged,
  "part" | "get" | "surface" | "rows" | "active" | "selected" | "row" | "tags" | "remover" | "count"
>;

// What a test reads off the page.
function reading(container: HTMLElement): Read {
  const rows = (): HTMLElement[] => [...container.querySelectorAll<HTMLElement>('[role="option"]')];
  const drawn = (): HTMLElement[] => [
    ...container.querySelectorAll<HTMLElement>('[data-ui="tag"]:not([data-hidden])'),
  ];
  return {
    part: (name) => container.querySelector<HTMLElement>(`[data-ui="${name}"]`),
    get: (name) => one(document, `[data-test="${name}"]`),
    surface: () => container.querySelector<HTMLElement>('[id$="-popup"]:popover-open'),
    rows,
    active: () =>
      rows()
        .find((row) => "active" in row.dataset)
        ?.textContent.trim(),
    selected: () =>
      rows()
        .filter((row) => row.ariaSelected === "true")
        .map((row) => row.textContent.trim()),
    row: (label) => {
      const found = rows().find((row) => row.textContent.trim() === label);
      if (!found) throw new Error(`no option "${label}"`);
      return found;
    },
    tags: () => drawn().map((tag) => labelOf(tag)),
    remover: (label) => {
      const found = drawn().find((tag) => labelOf(tag) === label);
      if (!found) throw new Error(`no tag "${label}"`);
      return one(found, '[data-ui="tag.remove"]');
    },
    count: () =>
      container
        .querySelector<HTMLElement>('[data-ui="multi-select.overflow"]:not([data-sizer])')
        ?.textContent.trim() ?? null,
  };
}

export async function multiPage(props: PageProps = {}): Promise<Staged> {
  const screen = await render(Page, props);
  const { container } = screen;
  const component = screen.component as unknown as Pick<Staged, "set">;
  const trigger = one(container, '[data-ui="multi-select.trigger"]') as HTMLButtonElement;
  const read = reading(container);
  return {
    ...read,
    container,
    root: one(container, '[data-ui="multi-select"]'),
    trigger,
    value: () => one(container, '[data-test="value"]').textContent,
    state: () => one(container, '[data-test="state"]').textContent,
    set: (next) => {
      component.set(next);
    },
    open: async () => {
      // At its corner: a press in the middle of the box can land on a tag's button.
      await userEvent.click(trigger, { position: { x: 4, y: 4 } });
      await expect.poll(() => read.surface()).not.toBeNull();
    },
    isOpen: () => read.surface() !== null,
    rerender: async (next) => {
      await screen.rerender(next);
    },
  };
}

/** Presses keys, in the notation of `userEvent.keyboard`. */
export function press(keys: string): Promise<void> {
  return userEvent.keyboard(keys);
}
