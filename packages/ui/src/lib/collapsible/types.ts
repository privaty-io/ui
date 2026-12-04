import type { Snippet } from "svelte";
import type { ClassValue, HTMLAttributes } from "svelte/elements";
import type { TriggerArgs } from "../layers/types.js";

export interface CollapsibleChangeDetail {
  reason: "trigger";
}

export interface CollapsibleClasses {
  trigger?: ClassValue | null;
  chevron?: ClassValue | null;
  title?: ClassValue | null;
  content?: ClassValue | null;
}

/** Every attribute that is not listed goes to the root. */
export interface CollapsibleProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  "title" | "class" | "children"
> {
  /** Bindable. A function binding can refuse a change. Default `false`. */
  open?: boolean;
  /** The text of the built-in trigger. Needed unless there is a `trigger` snippet. */
  title?: string | Snippet;
  /** The trigger takes no focus and no press. The section stays as it is. */
  disabled?: boolean;
  /** Keeps the content in the page while closed, hidden. Default `false`. */
  keepMounted?: boolean;
  /** What opens and closes. */
  children: Snippet;
  /**
   * In place of the built-in trigger, with no wrapper. Spread `props` onto one focusable
   * element.
   */
  trigger?: Snippet<[TriggerArgs]>;
  /** Only for a change the user made. */
  onopenchange?: (open: boolean, detail: CollapsibleChangeDetail) => void;
  class?: ClassValue | null;
  classes?: CollapsibleClasses;
  /** Bindable. The root. */
  ref?: HTMLDivElement | null;
}
