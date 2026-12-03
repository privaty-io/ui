import type { Snippet } from "svelte";
import type { ClassValue, HTMLAttributes } from "svelte/elements";
import type { InitialFocus } from "../focus-scope/focus.js";
import type { TriggerArgs } from "../layers/types.js";
import type { AnchorRect } from "../positioning/compute.js";
import type { Placement, Presentation } from "../types.js";

export type PopoverCloseReason =
  | "trigger"
  | "escape"
  | "outside-press"
  | "focus-out"
  | "close-button"
  | "swipe";

export interface PopoverChangeDetail {
  reason: PopoverCloseReason;
}

export interface PopoverClasses {
  title?: ClassValue | null;
  body?: ClassValue | null;
}

/** The argument of a popover's content. */
export interface PopoverContentArgs {
  /** Closes the popover: for a Done or Cancel button inside. */
  close: () => void;
}

/**
 * An interactive panel that opens beside the element that triggered it, and does not block the
 * page. Every attribute it does not know goes to the panel.
 */
export interface PopoverProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  "title" | "class" | "children"
> {
  /** Bindable. A function binding can refuse a close. */
  open?: boolean;
  /** What to attach to without a `trigger`: an element, or a point or rectangle of the viewport. */
  anchor?: HTMLElement | AnchorRect | null;
  /** The visible heading, which names the popover. Without it, give an `aria-label`. */
  title?: string | Snippet;
  /** Default `bottom`. */
  placement?: Placement;
  /** The gap to the anchor in pixels. Default: `--ui-popover-offset`, else `--ui-popup-offset`. */
  offset?: number;
  flip?: boolean;
  shift?: boolean;
  /** Default 8. */
  viewportPadding?: number;
  matchAnchorWidth?: boolean;
  presentation?: Presentation;
  closeOnEscape?: boolean;
  closeOnOutsidePress?: boolean;
  /** Closes when keyboard focus leaves both the panel and the trigger. Default true. */
  closeOnFocusOut?: boolean;
  /** Where focus goes on open. `auto`: the element marked `autofocus`, else the first one. */
  initialFocus?: InitialFocus;
  /** Default true: focus returns to the trigger, unless the user moved it elsewhere. */
  returnFocus?: boolean;
  /** Keeps the content in the page while closed, hidden and inert. */
  keepMounted?: boolean;
  /** Rendered in place, with no wrapper. Spread `props` onto one focusable element. */
  trigger?: Snippet<[TriggerArgs]>;
  children: Snippet<[PopoverContentArgs]>;
  /** Fires for a change the user caused, never for one made through `open`. */
  onopenchange?: (open: boolean, detail: PopoverChangeDetail) => void;
  class?: ClassValue | null;
  classes?: PopoverClasses;
  /** Bindable. The panel; `null` while it is not in the page. */
  ref?: HTMLDivElement | null;
}
