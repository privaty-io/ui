import { expect } from "vitest";
import { userEvent } from "vitest/browser";
import { segmentedPage, type PageProps } from "../segments/segmented.fixture.js";
import { part, still } from "../testing/stage.fixture.js";
import type { PickerChangeDetail } from "./types.js";

export type Opened = (open: boolean, detail: PickerChangeDetail) => void;
export type { Changed, PageProps } from "../segments/segmented.fixture.js";

/** The popup that is open, whichever way it is presented. */
export function surface(): HTMLElement | null {
  return document.querySelector<HTMLElement>("[data-presentation]:popover-open");
}

// Beside its box a popup is placed a frame after it is shown. A press before that goes astray.
function settled(): boolean {
  const popup = surface();
  return popup?.dataset.presentation === "sheet" || popup?.dataset.placement !== undefined;
}

/** Renders the page of the segmented controls with a picker on it, and no motion. */
export async function pickerPage(props: PageProps = {}) {
  const page = await segmentedPage({ kind: "date-picker", ...props });
  still(page.container);
  const button = (): HTMLElement => part(page.container, `${page.name}.button`);
  const within = (selector: string): HTMLElement =>
    page.container.querySelector<HTMLElement>(selector) as HTMLElement;
  if (props.open === true) await expect.poll(settled).toBe(true);
  return {
    ...page,
    button,
    /** What can be chosen in the popup, by the first day of it. */
    cell: (unit: string) => within(`[data-unit="${unit}"]`),
    /** A part of the popup, or of the sheet around it. */
    piece: (name: string) => within(`[data-ui="${name}"]`),
    /** The unit that has focus. */
    at: () => (document.activeElement as HTMLElement | null)?.dataset.unit,
    selected: () =>
      [...page.container.querySelectorAll<HTMLElement>('[data-unit][aria-selected="true"]')].map(
        (cell) => cell.dataset.unit,
      ),
    isOpen: () => page.read("open") === "true",
    /** Presses the button in the box, and waits for the popup to stand. */
    open: async (): Promise<void> => {
      await userEvent.click(button());
      await expect.poll(settled).toBe(true);
    },
  };
}
