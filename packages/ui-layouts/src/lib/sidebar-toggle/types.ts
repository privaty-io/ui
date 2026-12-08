import type { IconButtonProps } from "@privaty/ui";

/** Which viewports show the button: all, the compact one only, or every other. */
export type SidebarToggleShowOn = "always" | "compact" | "wide";

/**
 * The button of the sidebar of the `SidebarPage` it stands in: it collapses and expands the
 * sidebar on a large screen, and opens its drawer on a compact viewport. Rest props go to the
 * `IconButton` it is.
 */
export interface SidebarToggleProps extends Omit<IconButtonProps, "icon" | "label" | "loading"> {
  /** Applied by a style, so the server's markup shows the right buttons. Default `always`. */
  showOn?: SidebarToggleShowOn;
  /**
   * One fixed name in the place of the three from config, which say what a press will do.
   * `aria-expanded` then carries the state alone.
   */
  label?: string;
}
