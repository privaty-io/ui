import type { Snippet } from "svelte";
import type { ClassValue, HTMLAnchorAttributes } from "svelte/elements";

/** Place it first in the page: it only works as the first thing `Tab` reaches. */
export interface SkipLinkProps extends Omit<HTMLAnchorAttributes, "class" | "href"> {
  /** A fragment naming the element to jump to. Default `#main`. */
  href?: string;
  /** The link text. Default `labels.skipLink.label`. */
  children?: Snippet;
  class?: ClassValue | null;
  ref?: HTMLAnchorElement | null;
}
