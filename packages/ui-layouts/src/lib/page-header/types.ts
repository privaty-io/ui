import type { Snippet } from "svelte";
import type { ClassValue, HTMLAttributes } from "svelte/elements";

export interface PageHeaderClasses {
  breadcrumbs?: ClassValue | null;
  leading?: ClassValue | null;
  back?: ClassValue | null;
  heading?: ClassValue | null;
  title?: ClassValue | null;
  description?: ClassValue | null;
  actions?: ClassValue | null;
  content?: ClassValue | null;
}

/** The title row of a page, with the page's `<h1>`. One to a page. */
export interface PageHeaderProps extends Omit<HTMLAttributes<HTMLDivElement>, "class" | "title"> {
  /** The page's heading. */
  title: string | Snippet;
  /** Muted text under the title. */
  description?: string | Snippet;
  /** Shows a back link to this address before the title. A link, not a step in the history. */
  backHref?: string;
  /** The name of the back link. Say where it leads: "Back to orders". */
  backLabel?: string;
  /** The trail above the title. Beside a back link it goes where room is short. */
  breadcrumbs?: Snippet;
  /** Before the title: a `SidebarToggle`, an avatar, a status icon. */
  leading?: Snippet;
  /** The page's actions, at the end. On a line of their own where room is short. */
  actions?: Snippet;
  /** A row under the title: sub-navigation, filters. */
  children?: Snippet;
  class?: ClassValue | null;
  classes?: PageHeaderClasses;
  ref?: HTMLDivElement | null;
}
