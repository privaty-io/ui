import type { Snippet } from "svelte";
import type { ClassValue, HTMLFieldsetAttributes } from "svelte/elements";
import type { FieldMarker } from "../field/context.svelte.js";
import type { LabelPlacement, Size } from "../types.js";

export interface FieldsetClasses {
  legend?: ClassValue | null;
  description?: ClassValue | null;
  content?: ClassValue | null;
}

/**
 * Related fields under one name, with shared state. A prop left out passes nothing: the fields
 * inside take the value from the next fieldset out, or from config.
 */
export interface FieldsetProps extends Omit<HTMLFieldsetAttributes, "class" | "children"> {
  /** The legend. Leave it out only when `aria-label` or `aria-labelledby` names the group. */
  label?: string | Snippet;
  /** Shown under the legend. */
  description?: string | Snippet;
  /** Disables every control inside. A control's own prop cannot undo it. */
  disabled?: boolean;
  /** For the fields inside. `"busy"`: for the moment only, and they look as they did. */
  readonly?: boolean | "busy";
  /** For the fields inside. Buttons and other components are not sized by it. */
  size?: Size;
  /** For the fields inside. The legend stays on top. */
  labelPlacement?: LabelPlacement;
  /** Which of the fields inside get a visible marker. */
  marker?: FieldMarker;
  children: Snippet;
  class?: ClassValue | null;
  classes?: FieldsetClasses;
  ref?: HTMLFieldSetElement | null;
}
