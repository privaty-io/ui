import type { Snippet } from "svelte";
import type { ClassValue, HTMLAttributes } from "svelte/elements";

export interface VisuallyHiddenProps extends Omit<HTMLAttributes<HTMLElement>, "class"> {
  children: Snippet;
  /** The element to render. */
  as?: string;
  class?: ClassValue | null;
}
