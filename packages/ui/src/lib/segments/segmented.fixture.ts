import type { Component } from "svelte";
import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import type { DateInputProps } from "../date-input/types.js";
import type { DatePickerProps } from "../date-picker/types.js";
import { part, parts } from "../testing/stage.fixture.js";
import type { TimeInputProps } from "../time-input/types.js";
import type { TimePickerProps } from "../time-picker/types.js";
import type { SegmentedDetail } from "./types.js";
import Page from "./segmented.fixture.svelte";

export type Changed = (value: string | null, detail: SegmentedDetail) => void;

type Kind = "date" | "time" | "date-picker" | "month-picker" | "week-picker" | "time-picker";

/** The props of the page. Written out: the type-aware lint cannot read them off a component. */
export interface PageProps {
  /** Which control the page holds. Default: a `DateInput`. */
  kind?: Kind;
  /** Props of the control. A picker's today is 18 March 2026 unless they say otherwise. */
  control?: Partial<DateInputProps> &
    Partial<TimeInputProps> &
    Partial<DatePickerProps> &
    Partial<Pick<TimePickerProps, "step">>;
  /** Whether a picker's popup starts open. */
  open?: boolean;
  initial?: string | null;
  /** Default `en-GB`: day, month, year, and 24 hours. */
  locale?: string;
  /**
   * Puts the control in a form, with a button to submit and one to reset. `outside`: after the
   * form, whose id is `owner`.
   */
  form?: boolean | "outside";
  /** The form's submit button is disabled. */
  gated?: boolean;
}

const PageOf = Page as unknown as Component<PageProps, { set: (next: string | null) => void }>;

/** A clipboard event that carries text, in every browser. */
export function clipboard(type: "paste" | "copy", text: string): ClipboardEvent {
  const clipboardData = new DataTransfer();
  if (text !== "") clipboardData.setData("text/plain", text);
  // Firefox gives an event that a script made a clipboard of its own, filled from these.
  const firefox = { dataType: "text/plain", data: text };
  const init: ClipboardEventInit = { clipboardData, bubbles: true, cancelable: true };
  return new ClipboardEvent(type, { ...init, ...firefox });
}

// What a test reads off the page.
function readers(container: HTMLElement, name: string) {
  const read = (test: string): string =>
    container.querySelector(`[data-test="${test}"]`)?.textContent.trim() ?? "";
  return {
    container,
    name,
    read,
    root: () => part(container, name),
    control: () => part(container, `${name}.control`),
    group: () => part(container, `${name}.input`),
    segment: (which: string): HTMLElement =>
      container.querySelector<HTMLElement>(`[data-segment="${which}"]`) as HTMLElement,
    segments: (): HTMLElement[] => parts(container, `${name}.segment`),
    /** What the box shows: numbers, placeholders, and the text between them. */
    shown: () => part(container, `${name}.input`).textContent,
    /** The segment that has focus, by its name. */
    focused: () => (document.activeElement as HTMLElement | null)?.dataset.segment,
    value: () => JSON.parse(read("value")) as string | null,
    submitted: () => read("submitted"),
  };
}

/** Renders the page: a control that is typed in segments, with its value as state of the page. */
export async function segmentedPage(props: PageProps = {}) {
  const screen = await render(PageOf, props);
  const kind = props.kind ?? "date";
  const page = readers(
    screen.container,
    kind === "date" || kind === "time" ? `${kind}-input` : kind,
  );
  const { container, segment, segments } = page;
  // A segment is typed into once the page has mounted.
  if (props.control?.disabled !== true) {
    await expect.poll(() => segments().at(0)?.isContentEditable).toBe(true);
  }
  return {
    ...page,
    update: (next: PageProps) => screen.rerender(next),
    /** Focuses a segment, the first unless one is named, and types. */
    type: async (keys: string, into?: string): Promise<void> => {
      (into === undefined ? segments().at(0) : segment(into))?.focus();
      await userEvent.keyboard(keys);
    },
    paste: (text: string, into = segments().at(0)): void => {
      into?.dispatchEvent(clipboard("paste", text));
    },
    /** What a copy from the first segment puts on the clipboard. */
    copy: (): string => {
      const event = clipboard("copy", "");
      segments().at(0)?.dispatchEvent(event);
      return event.clipboardData?.getData("text/plain") ?? "";
    },
    set: (next: string | null): void => {
      screen.component.set(next);
    },
    press: (type: "submit" | "reset"): Promise<void> =>
      userEvent.click(container.querySelector(`button[type="${type}"]`) as HTMLElement),
  };
}
