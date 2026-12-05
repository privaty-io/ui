import type { Snippet } from "svelte";
import type { ClassValue, HTMLAttributes } from "svelte/elements";
import type { IconSource } from "../types.js";

/**
 * The tones of a toast. A project tone is one entry under `recipes.toast.tones` that assigns
 * the `--ui-toast-*` colors, and its name here.
 */
export interface ToastTones {
  neutral: true;
  info: true;
  positive: true;
  warning: true;
  critical: true;
}
export type ToastTone = keyof ToastTones;

/** A place in the viewport, not beside an anchor: it never flips. */
export type ToasterPlacement =
  | "top"
  | "top-start"
  | "top-end"
  | "bottom"
  | "bottom-start"
  | "bottom-end";

export type ToastDismissReason = "timeout" | "close-button" | "swipe" | "escape" | "action";

export interface ToastAction {
  label: string;
  /** May return a promise: the action is busy until it settles, and the toast stays if it rejects. */
  onclick: () => unknown;
}

export interface ToastOptions {
  /** Reusing an id replaces that toast in place instead of adding one. */
  id?: string;
  title?: string;
  description?: string;
  /** Default `neutral`. */
  tone?: ToastTone;
  /** Another icon, or `false` for none. Default: the tone's icon. */
  icon?: IconSource | false;
  /**
   * Milliseconds on screen; `Infinity` keeps it until it is dismissed. Default: the toaster's
   * `duration`, and no limit for a toast with an action, a critical one and a loading one.
   */
  duration?: number;
  /** Default true. Off, there is no close button, no swipe and no `Escape`. */
  dismissible?: boolean;
  action?: ToastAction;
  /** Shows a spinner in the icon's place. */
  loading?: boolean;
  /** Anything the toaster's `content` snippet needs. */
  data?: unknown;
  class?: ClassValue;
  /** The toast left for one of the reasons, and not by `toast.dismiss()` or a replacement. */
  ondismiss?: (detail: { reason: ToastDismissReason }) => void;
}

/** A toast as the `content` snippet gets it: its options and its id. */
export type ShownToast = ToastOptions & { id: string };

type ToastMessage = string | ToastOptions;

export interface ToastPromiseMessages<T> {
  loading: ToastMessage;
  success: ToastMessage | ((value: T) => ToastMessage);
  failure: ToastMessage | ((error: unknown) => ToastMessage);
}

/** Shows a toast in the `Toaster`, from anywhere in the browser. On a server it does nothing. */
export interface ToastFunction {
  /** Returns the toast's id. */
  (title: string, options?: ToastOptions): string;
  (options: ToastOptions & { title: string }): string;
  /** Changes a toast that is on screen or waiting, and restarts its time. */
  update: (id: string, options: ToastOptions) => void;
  /** Takes one toast away, or all of them. Fires no `ondismiss`. */
  dismiss: (id?: string) => void;
  /**
   * One toast that follows a promise, or a function that returns one, from loading to its
   * result. Returns the promise it was given: a rejection is still the caller's to handle.
   */
  promise: <T>(
    promise: Promise<T> | (() => Promise<T>),
    messages: ToastPromiseMessages<T>,
  ) => Promise<T>;
}

export interface ToasterClasses {
  list?: ClassValue | null;
}

export interface ToasterContent {
  toast: ShownToast;
  dismiss: () => void;
}

/** Mounted once, in the root layout. Named by `labels.toast.region`, or by `aria-label`. */
export interface ToasterProps extends Omit<HTMLAttributes<HTMLElement>, "class"> {
  /** The corner or edge of the viewport toasts appear at. Default `bottom-end`. */
  placement?: ToasterPlacement;
  /** How many toasts show at once; the rest wait. Default 3, and one on a compact viewport. */
  maxVisible?: number;
  /** Milliseconds a toast stays when it does not say. Default 5000. */
  duration?: number;
  /** The key that moves focus into the region and back. `null` for none. Default `F8`. */
  hotkey?: string | null;
  /** Replaces what is inside a toast's content. The icon, the action and the close button stay. */
  content?: Snippet<[ToasterContent]>;
  class?: ClassValue;
  classes?: ToasterClasses;
  /** Bindable. The region. */
  ref?: HTMLElement | null;
}

export const toasterDefaultable = ["placement", "maxVisible", "duration", "hotkey"] as const;
