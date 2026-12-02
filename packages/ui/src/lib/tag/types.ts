import type { Snippet } from "svelte";
import type { ClassValue, HTMLAttributes } from "svelte/elements";
import type { IconSource, Size } from "../types.js";

export interface TagClasses {
  icon?: ClassValue | null;
  label?: ClassValue | null;
  remove?: ClassValue | null;
}

/**
 * Rest props, `ref` and `id` go to the target element: the root of a plain tag, and the label
 * when `onclick` or `href` makes the label a button or a link.
 */
export interface TagProps extends Omit<HTMLAttributes<HTMLElement>, "class"> {
  children: Snippet;
  /** Leading icon. */
  icon?: IconSource;
  /** Makes the label a link, for a tag that leads to what it stands for. */
  href?: string;
  /** Without it the tag fits a box control of the size in effect where it is used. */
  size?: Size;
  /** Dimmed; the remove button and a pressable label are disabled. */
  disabled?: boolean;
  /**
   * Makes the tag removable: the remove button is rendered and calls this. The tag does not
   * remove itself; remove the value from your data and the tag goes with it.
   */
  onremove?: () => void;
  class?: ClassValue | null;
  classes?: TagClasses;
  ref?: HTMLElement | null;
}
