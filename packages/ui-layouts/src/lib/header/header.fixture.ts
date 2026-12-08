import type { Density } from "@privaty/ui";

/** A header in a box of a width, with what a bar usually holds. */
export interface HeaderPage {
  /** The width of the box the header stands in. */
  width?: string;
  title?: string;
  description?: string;
  homeHref?: string;
  themeToggle?: boolean;
  /** A button before the brand. */
  leading?: boolean;
  /** A brand of the test's own: a logo with a name, or one without. */
  brand?: "named" | "nameless";
  /** The width of what stands in the middle, which holds a button. */
  content?: string;
  /** A button at the end. */
  actions?: boolean;
  role?: string;
  label?: string;
  density?: Density;
}
