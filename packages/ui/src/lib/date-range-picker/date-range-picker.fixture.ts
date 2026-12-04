import type { Component } from "svelte";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import type { DateRange } from "../dates/types.js";
import { surface } from "../picker/picker.fixture.js";
import { clipboard } from "../segments/segmented.fixture.js";
import { part, parts, still } from "../testing/stage.fixture.js";
import Page from "./date-range-picker.fixture.svelte";
import type { DateRangePickerDetail, DateRangePickerProps } from "./types.js";

export type Changed = (value: DateRange, detail: DateRangePickerDetail) => void;
type End = "start" | "end";

/** The props of the page. Written out: the type-aware lint cannot read them off a component. */
export interface PageProps {
  /** Props of the picker. */
  control?: Partial<DateRangePickerProps>;
  initial?: DateRange | null;
  /** Default `en-GB`: day, month, year. */
  locale?: string;
  form?: boolean;
  open?: boolean;
  /** The width of the box the picker stands in. */
  width?: string;
}

const PageOf = Page as unknown as Component<PageProps, { set: (next: DateRange | null) => void }>;
const name = "date-range-picker";

function settled(): boolean {
  const popup = surface();
  return popup?.dataset.presentation === "sheet" || popup?.dataset.placement !== undefined;
}

function reader(container: HTMLElement) {
  const read = (test: string): string =>
    container.querySelector(`[data-test="${test}"]`)?.textContent.trim() ?? "";
  const within = (selector: string): HTMLElement =>
    container.querySelector<HTMLElement>(selector) as HTMLElement;
  return {
    root: () => part(container, name),
    control: () => part(container, `${name}.control`),
    input: () => part(container, `${name}.input`),
    group: (end: End) => part(container, `${name}.${end}`),
    button: () => part(container, `${name}.button`),
    segments: () => parts(container, `${name}.segment`),
    segment: (end: End, kind: string) =>
      within(`[data-ui="${name}.${end}"] [data-segment="${kind}"]`),
    /** What the box shows. */
    shown: () => part(container, `${name}.input`).textContent,
    value: () => JSON.parse(read("value")) as DateRange | null,
    submitted: () => read("submitted"),
    isOpen: () => read("open") === "true",
    cell: (unit: string) => within(`[data-unit="${unit}"]`),
    piece: (ui: string) => within(`[data-ui="${ui}"]`),
    pieces: (ui: string) => parts(container, ui),
    selected: () =>
      [...container.querySelectorAll<HTMLElement>('[data-unit][aria-selected="true"]')].map(
        (cell) => cell.dataset.unit,
      ),
  };
}

/** Where focus is: the date and its segment, or the day of the calendar. */
export function focused(): string | undefined {
  const active = document.activeElement as HTMLElement | null;
  const group = active?.closest<HTMLElement>(`[data-ui="${name}.start"], [data-ui="${name}.end"]`);
  if (!group) return active?.dataset.unit;
  return `${group.dataset.ui?.split(".").at(1) ?? ""} ${active?.dataset.segment ?? ""}`;
}

/** Renders the page: a range picker whose value is state of the page, and no motion. */
export async function rangePage(props: PageProps = {}) {
  const screen = await render(PageOf, props);
  const { container } = screen;
  still(container);
  const page = reader(container);
  if (props.control?.disabled !== true) {
    await expect.poll(() => page.segments().at(0)?.isContentEditable).toBe(true);
  }
  if (props.open === true) await expect.poll(settled).toBe(true);
  return {
    container,
    ...page,
    /** Focuses a segment, the start's first unless one is named, and types. */
    type: async (keys: string, end: End = "start", kind?: string): Promise<void> => {
      const first = page.group(end).querySelector<HTMLElement>("[data-segment]");
      (kind === undefined ? first : page.segment(end, kind))?.focus();
      await userEvent.keyboard(keys);
    },
    paste: (text: string, end: End = "start"): void => {
      page.group(end).querySelector("[data-segment]")?.dispatchEvent(clipboard("paste", text));
    },
    copy: (): string => {
      const event = clipboard("copy", "");
      page.segments().at(0)?.dispatchEvent(event);
      return event.clipboardData?.getData("text/plain") ?? "";
    },
    set: (next: DateRange | null): void => {
      screen.component.set(next);
    },
    open: async (): Promise<void> => {
      await userEvent.click(page.button());
      await expect.poll(settled).toBe(true);
    },
    press: (type: "submit" | "reset"): Promise<void> =>
      userEvent.click(container.querySelector(`button[type="${type}"]`) as HTMLElement),
  };
}
