import type { ModalClasses, ModalProps } from "../layers/types.js";
import type { Side } from "../types.js";

export type DrawerCloseReason = "trigger" | "escape" | "outside-press" | "close-button" | "swipe";

export interface DrawerChangeDetail {
  reason: DrawerCloseReason;
}

/**
 * The sizes of a drawer: a width at the left or the right, a height at the top or the bottom.
 * A project adds one with an entry under `recipes.drawer.sizes` that sets `--ui-drawer-size`,
 * and its name here, by declaration merging as `DialogSizes` is extended.
 */
export interface DrawerSizes {
  sm: true;
  md: true;
  lg: true;
}
export type DrawerSize = keyof DrawerSizes;

export type DrawerClasses = ModalClasses;

/**
 * A modal panel attached to an edge of the screen, for longer or secondary work beside the
 * page. The page behind cannot be used while it is open.
 */
export interface DrawerProps extends ModalProps {
  /** The edge it is attached to and slides in from. Default `right`. Physical, not logical. */
  side?: Side;
  /** Default `md`. It does not follow density. */
  size?: DrawerSize;
  /** Fires for a change the user caused, never for one made through `open`. */
  onopenchange?: (open: boolean, detail: DrawerChangeDetail) => void;
  classes?: DrawerClasses;
}
