import type { Component } from "svelte";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import { part, parts, still } from "../testing/stage.fixture.js";
import Page from "./calendar.fixture.svelte";
import type { CalendarMode, CalendarProps, CalendarValues } from "./types.js";

/** The calendar in any mode: its value is whatever a mode has. */
export type AnyProps = CalendarProps<CalendarMode>;
export type AnyValue = CalendarValues[CalendarMode];

export type Changed = NonNullable<AnyProps["onvaluechange"]>;
export type Viewed = NonNullable<AnyProps["onvisiblemonthchange"]>;

/** The props of the page. Written out: the type-aware lint cannot read them off a component. */
export interface PageProps {
  /** Props of the calendar. Today is 18 March 2026 unless they say otherwise. */
  calendar?: Partial<AnyProps>;
  initial?: AnyValue;
  /** The month the page binds, where it binds one from the start. */
  view?: string;
  locale?: string;
  /** Classes of the box the calendar stands in. */
  class?: string;
  /** Puts the calendar in a form, with a button to submit and one to reset. */
  form?: boolean;
}

interface Exports {
  set: (next: AnyValue) => void;
  show: (month: string) => void;
}

const PageOf = Page as unknown as Component<PageProps, Exports>;

/** Renders the page: a calendar whose value and month are state of the page. */
export async function calendarPage(props: PageProps = {}) {
  const screen = await render(PageOf, props);
  const { container } = screen;
  still(container);
  const read = (name: string): string =>
    container.querySelector(`[data-test="${name}"]`)?.textContent.trim() ?? "";
  const active = (): HTMLElement | null => container.querySelector<HTMLElement>("[data-active]");
  return {
    container,
    root: () => part(container, "calendar"),
    control: () => part(container, "calendar.control"),
    grids: () => parts(container, "calendar.grid"),
    /** What can be chosen, by the first day of it: a day, a week's Monday, the first of a month. */
    cell: (unit: string) =>
      container.querySelector<HTMLElement>(`[data-unit="${unit}"]`) as HTMLElement,
    active,
    /** The unit the keyboard is on. */
    at: () => active()?.dataset.unit,
    /** The units that say they are selected. */
    selected: () =>
      [...container.querySelectorAll<HTMLElement>('[data-unit][aria-selected="true"]')].map(
        (cell) => cell.dataset.unit,
      ),
    value: () => JSON.parse(read("value")) as AnyValue,
    /** The month on display. */
    view: () => part(container, "calendar").dataset.view,
    /** The month the page's state holds: nothing until the calendar has written one. */
    bound: () => read("view"),
    submitted: () => read("submitted"),
    /** Focuses the cell the keyboard is on, and types. */
    press: async (keys: string): Promise<void> => {
      active()?.focus();
      await userEvent.keyboard(keys);
    },
    set: (next: AnyValue): void => {
      screen.component.set(next);
    },
    show: (month: string): void => {
      screen.component.show(month);
    },
  };
}
