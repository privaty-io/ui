import type { Snippet } from "svelte";
import type { ClassValue, HTMLAttributes } from "svelte/elements";
import type { TriggerArgs } from "../layers/types.js";
import type { Placement } from "../types.js";

/** What the tooltip is to its trigger, for assistive technology. */
export type TooltipRelation = "description" | "label" | "none";

export type TooltipCloseReason = "hover" | "focus" | "escape" | "trigger";

export interface TooltipChangeDetail {
  reason: TooltipCloseReason;
}

/** What the `tooltip` attachment takes. Anything left out is what the component defaults to. */
export interface TooltipOptions {
  placement?: Placement;
  /** The gap to the trigger in pixels. Default: `--ui-tooltip-offset`, else `--ui-popup-offset`. */
  offset?: number;
  /** Milliseconds the pointer rests on the trigger before the tooltip shows. Default 300. */
  openDelay?: number;
  /** Milliseconds before it hides after the pointer has left. Default 100. */
  closeDelay?: number;
  relation?: TooltipRelation;
  /** The tooltip never opens, and says nothing to assistive technology. */
  disabled?: boolean;
}

/**
 * A short hint beside an element, on hover and on keyboard focus. It is never interactive and
 * never shown on touch, so it holds nothing the user cannot do without. Every attribute it
 * does not know goes to the bubble.
 */
export interface TooltipProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "class" | "children">, TooltipOptions {
  /** Bindable. */
  open?: boolean;
  flip?: boolean;
  shift?: boolean;
  /** Default 8. */
  viewportPadding?: number;
  /** Rendered in place, with no wrapper. Spread `props` onto one focusable element. */
  trigger: Snippet<[TriggerArgs]>;
  /** Text and simple inline markup. Nothing interactive. */
  children: Snippet;
  /** Fires for a change the user caused, never for one made through `open`. */
  onopenchange?: (open: boolean, detail: TooltipChangeDetail) => void;
  class?: ClassValue | null;
  /** Bindable. The bubble; `null` while it is not in the page. */
  ref?: HTMLDivElement | null;
}
