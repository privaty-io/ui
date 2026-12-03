import type { ModalClasses, ModalProps } from "../layers/types.js";

export type DialogCloseReason = "trigger" | "escape" | "outside-press" | "close-button";

export interface DialogChangeDetail {
  reason: DialogCloseReason;
}

/**
 * The widths of a dialog. A project adds one with an entry under `recipes.dialog.sizes` and
 * its name here, by declaration merging:
 *
 *     declare module "@privaty/ui" {
 *       interface DialogSizes { wide: true }
 *     }
 */
export interface DialogSizes {
  sm: true;
  md: true;
  lg: true;
}
export type DialogSize = keyof DialogSizes;

export type DialogClasses = ModalClasses;

/**
 * A modal surface in the middle of the screen, for something the user has to deal with before
 * going on. The page behind cannot be used while it is open.
 */
export interface DialogProps extends ModalProps {
  /** Its greatest width. Default `md`. It does not follow density. */
  size?: DialogSize;
  /** Fires for a change the user caused, never for one made through `open`. */
  onopenchange?: (open: boolean, detail: DialogChangeDetail) => void;
  classes?: DialogClasses;
}
