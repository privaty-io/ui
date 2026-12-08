import type { Size, TileProps } from "@privaty/ui";
import type { Snippet } from "svelte";
import type { ClassValue } from "svelte/elements";

export interface CenteredPageClasses {
  column?: ClassValue | null;
  card?: ClassValue | null;
  /** Lands on the root of the card's header. */
  header?: ClassValue | null;
  title?: ClassValue | null;
  footer?: ClassValue | null;
}

/**
 * One card in the middle of the space: a sign-in screen, a small form, an error page. Rest
 * props go to the card, which is the main landmark; `class` goes to the root that centers it.
 */
export interface CenteredPageProps extends Omit<
  TileProps,
  "title" | "description" | "actions" | "headingLevel" | "children" | "classes"
> {
  /** The card's heading, and the page's `<h1>`. Without one, name the card with `aria-label`. */
  title?: string | Snippet;
  /** Supporting text under the title. Needs `title`. */
  description?: string | Snippet;
  /** The card's width. A width and no control height: it does not follow density. Default `md`. */
  size?: Size;
  children: Snippet;
  /** Under the card: a link to sign up, fine print. */
  footer?: Snippet;
  classes?: CenteredPageClasses;
}
