import type { ClassValue } from "svelte/elements";
import type { ModalClasses, ModalProps } from "../layers/types.js";

export type SheetCloseReason = "trigger" | "escape" | "outside-press" | "close-button" | "swipe";

export interface SheetChangeDetail {
  reason: SheetCloseReason;
}

export interface SheetClasses extends ModalClasses {
  handle?: ClassValue | null;
}

/**
 * A modal panel that rises from the bottom edge and is as tall as its content, up to a limit.
 * It always has a close button and can always be swiped down; a close that must not happen is
 * refused through a function binding on `open`. For a panel that is a sheet only on a small
 * screen, use a `Popover`.
 */
export interface SheetProps extends Omit<ModalProps, "closeButton"> {
  /** Fires for a change the user caused, never for one made through `open`. */
  onopenchange?: (open: boolean, detail: SheetChangeDetail) => void;
  classes?: SheetClasses;
}

export interface SheetHandleProps {
  class: string;
  /** A tap on the handle. */
  onclose: () => void;
}
