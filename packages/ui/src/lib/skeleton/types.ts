import type { ClassValue, HTMLAttributes } from "svelte/elements";

/** The variants of a skeleton. Extended by declaration merging, as `ButtonVariants` is. */
export interface SkeletonVariants {
  block: true;
  text: true;
  circle: true;
}
export type SkeletonVariant = keyof SkeletonVariants;

export interface SkeletonClasses {
  line?: ClassValue | null;
}

/**
 * A skeleton is always hidden from assistive technology. Mark the region that is loading with
 * `aria-busy="true"`, once, instead.
 */
export interface SkeletonProps extends Omit<HTMLAttributes<HTMLDivElement>, "class" | "children"> {
  /** Default `block`. */
  variant?: SkeletonVariant;
  /** `text` only: how many bars. Default 1. */
  lines?: number;
  /** The shape's size, or the width of the text stack. */
  class?: ClassValue | null;
  classes?: SkeletonClasses;
  ref?: HTMLDivElement | null;
}
