import type { Size } from "@privaty/ui";

/** A centered page in a box with a height. */
export interface CenteredPagePage {
  /** A class for the box: its height and width. */
  box?: string;
  title?: string;
  description?: string;
  label?: string;
  size?: Size;
  footer?: boolean;
  /** How many lines the card holds. */
  lines?: number;
  /** Puts a text field among the lines. */
  field?: boolean;
  /** A style for the box: a token of the page. */
  style?: string;
}
