import type { Snippet } from "svelte";
import type { ClassValue, HTMLAttributes } from "svelte/elements";
import type { HeadingLevel, IconSource, Size } from "../types.js";

export interface EmptyStateClasses {
  icon?: ClassValue | null;
  title?: ClassValue | null;
  description?: ClassValue | null;
  content?: ClassValue | null;
  actions?: ClassValue | null;
}

/**
 * It does not announce itself. When it replaces content because of something the user did,
 * whatever owns the results calls `announce()` with the title.
 */
export interface EmptyStateProps extends Omit<HTMLAttributes<HTMLDivElement>, "class" | "title"> {
  /** What is missing, in a few words. */
  title: string | Snippet;
  /** Why, or what to do next. */
  description?: string | Snippet;
  /** A picture of the thing that is missing. */
  icon?: IconSource;
  /** Heading level of the title. Default 3, which fits inside a tile. */
  headingLevel?: HeadingLevel;
  /** How much room it takes. Default `md`. It does not follow density. */
  size?: Size;
  /** The way forward: usually one primary button. */
  actions?: Snippet;
  /** Anything extra, between the description and the actions. */
  children?: Snippet;
  class?: ClassValue | null;
  classes?: EmptyStateClasses;
  ref?: HTMLDivElement | null;
}
