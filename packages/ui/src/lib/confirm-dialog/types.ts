import type { Snippet } from "svelte";
import type { ClassValue, HTMLAttributes } from "svelte/elements";
import type { DialogSize } from "../dialog/types.js";
import type { ModalPart, TriggerArgs } from "../layers/types.js";

export type ConfirmDialogTone = "neutral" | "critical";

/** `close-button` is the cancel action, `select` the confirm action. */
export type ConfirmDialogCloseReason =
  | "trigger"
  | "escape"
  | "outside-press"
  | "close-button"
  | "select";

export interface ConfirmDialogChangeDetail {
  reason: ConfirmDialogCloseReason;
}

type ConfirmDialogPart =
  | Exclude<ModalPart, "close">
  | "phrase"
  | "phraseText"
  | "phraseField"
  | "cancel"
  | "confirm";

export type ConfirmDialogClasses = Partial<Record<ConfirmDialogPart, ClassValue | null>>;

/**
 * A question to answer before something consequential happens, with a cancel and a confirm
 * action and nothing else. Every attribute that is not listed goes to the surface.
 */
export interface ConfirmDialogProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  "title" | "class" | "children" | "oncancel"
> {
  /** Bindable. */
  open?: boolean;
  /** The question. It names the dialog. */
  title: string | Snippet;
  /** What will happen. It describes the dialog, and a critical one should have it. */
  description?: string | Snippet;
  /** Say what it does: "Delete supplier". Default: from config. */
  confirmLabel?: string;
  cancelLabel?: string;
  /** `critical` for a destructive action. Default `neutral`. */
  tone?: ConfirmDialogTone;
  /**
   * The text the user has to type before the confirm action is available. It is compared as
   * typed, without the whitespace around it. An empty one is the same as none.
   */
  confirmPhrase?: string;
  /** Shows the confirm action as busy and holds the dialog open, as a pending `onconfirm` does. */
  loading?: boolean;
  /** Its greatest width, as on `Dialog`. Default `sm`. */
  size?: DialogSize;
  /** `Escape` cancels. Default `true`. */
  closeOnEscape?: boolean;
  /** A press on the backdrop cancels. Default `false`. */
  closeOnOutsidePress?: boolean;
  /** Default `true`. */
  returnFocus?: boolean;
  /** Rendered in place, with no wrapper. Spread `props` onto one focusable element. */
  trigger?: Snippet<[TriggerArgs]>;
  /** More to read between the description and the actions: what is affected. */
  children?: Snippet;
  /**
   * The confirm action was chosen. The dialog closes when this returns, or when the promise it
   * returns resolves, with anything but `false`. While a promise is pending the dialog is
   * busy and cannot be dismissed. One that rejects keeps the dialog open.
   */
  onconfirm?: () => unknown;
  /** The dialog was dismissed without confirming, whichever way. */
  oncancel?: () => void;
  /** Fires for a change the user caused, never for one made through `open`. */
  onopenchange?: (open: boolean, detail: ConfirmDialogChangeDetail) => void;
  class?: ClassValue | null;
  classes?: ConfirmDialogClasses;
  /** Bindable. The surface; `null` while it is not in the page. */
  ref?: HTMLDivElement | null;
}
