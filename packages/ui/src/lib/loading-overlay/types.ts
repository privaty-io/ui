import type { Snippet } from "svelte";
import type { ClassValue, HTMLAttributes } from "svelte/elements";
import type { Size } from "../types.js";

export interface LoadingOverlayClasses {
  content?: ClassValue | null;
  veil?: ClassValue | null;
  spinner?: ClassValue | null;
  status?: ClassValue | null;
}

/**
 * A veil over a region whose content is being reloaded. The content stays where it is, dimmed
 * and out of reach, from the moment `loading` is set; the veil and its spinner show after
 * `--ui-delay-spinner`, so a quick reload shows nothing. For a first load, with nothing to show
 * yet, use `Skeleton`.
 *
 * Name the region with `aria-label` or `aria-labelledby`: focus that was inside it waits on the
 * root while it loads. Every attribute the component does not know goes to the root.
 */
export interface LoadingOverlayProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  "class" | "children"
> {
  loading?: boolean;
  /** What is announced when the veil shows. Default `labels.loadingOverlay.label`. */
  label?: string;
  /** Announced when a load that showed its veil ends. Nothing is, without it. */
  doneLabel?: string;
  /** Of the spinner. Default `"lg"`. */
  size?: Size;
  children: Snippet;
  class?: ClassValue | null;
  classes?: LoadingOverlayClasses;
  /** Bindable. */
  ref?: HTMLDivElement | null;
}
