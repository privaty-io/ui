import type { ClassValue, SVGAttributes } from "svelte/elements";
import type { IconName } from "../config/types.js";
import type { IconSource, Size } from "../types.js";

export interface IconProps extends Omit<SVGAttributes<SVGSVGElement>, "class"> {
  /** A component, or the name of an icon in config. */
  icon: IconSource | IconName;
  /** Without it the icon takes the size in effect where it is used. */
  size?: Size;
  /** Given, the icon is an image with this name. Without it, it is hidden from assistive technology. */
  label?: string;
  class?: ClassValue | null;
}
