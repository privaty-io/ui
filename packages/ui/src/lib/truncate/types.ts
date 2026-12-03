import type { Snippet } from "svelte";
import type { ClassValue, HTMLAttributes } from "svelte/elements";
import type { Placement } from "../types.js";

/**
 * Text that is clipped where it does not fit, and gives the rest back: in a tooltip on hover
 * and keyboard focus, and by opening in place for a tap on a coarse pointer. All of that is
 * there only while the text really is clipped. A width limit goes on `class`.
 *
 * Inside a link, a button or an option, that element shows the tooltip and the text is no tab
 * stop of its own. In a table or a long list, set `focusable={false}` and make the row or a
 * link the thing that takes focus. Every attribute the component does not know goes to the root.
 */
export interface TruncateProps extends Omit<HTMLAttributes<HTMLSpanElement>, "class" | "children"> {
  /** The text. Inline markup is allowed. */
  children: Snippet;
  /** How many lines are shown. Default 1. */
  lines?: number;
  /** Offer the full text in a tooltip while it is clipped. Default `true`. */
  tooltip?: boolean;
  /** Be a tab stop while clipped, when nothing around the text is pressable. Default `true`. */
  focusable?: boolean;
  /** Of the tooltip. Default `"top-start"`. */
  placement?: Placement;
  class?: ClassValue | null;
  /** Bindable. */
  ref?: HTMLSpanElement | null;
}
