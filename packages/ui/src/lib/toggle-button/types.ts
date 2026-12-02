import type { Snippet } from "svelte";
import type { ClassValue, HTMLButtonAttributes } from "svelte/elements";
import type { ButtonClasses, ButtonTone, ButtonVariant } from "../button/types.js";
import type { IconSource, Size } from "../types.js";

/** `text` is left out: a pressed state needs a surface to show on. */
export type ToggleButtonVariant = Exclude<ButtonVariant, "text">;

/** Reserved for what a change may carry later. Empty for now. */
export type ToggleButtonChangeDetail = Record<string, never>;

interface ToggleButtonBaseProps extends Omit<HTMLButtonAttributes, "class" | "type" | "children"> {
  /** Whether it is on. Bindable; `undefined` is read as `false`. */
  pressed?: boolean;
  /** Fires when the user toggles it, not when the prop is changed from outside. */
  onpressedchange?: (pressed: boolean, detail: ToggleButtonChangeDetail) => void;
  /** Default `secondary`. */
  variant?: ToggleButtonVariant;
  /** Default `neutral`. */
  tone?: ButtonTone;
  /** Without it the button takes the size in effect where it is used. */
  size?: Size;
  /** Shows the spinner and ignores activation. It keeps showing its state. */
  loading?: boolean;
  class?: ClassValue | null;
  classes?: ButtonClasses;
  ref?: HTMLButtonElement | null;
}

interface ToggleButtonWithText extends ToggleButtonBaseProps {
  /** The visible text. It does not change with the state. */
  children: Snippet;
  /** Leading icon. */
  icon?: IconSource;
  trailingIcon?: IconSource;
  label?: never;
  tooltip?: never;
}

interface ToggleButtonIconOnly extends ToggleButtonBaseProps {
  children?: never;
  icon: IconSource;
  trailingIcon?: never;
  /** The accessible name, and the text of the tooltip. */
  label: string;
  /** Shows `label` in a tooltip on hover and keyboard focus. Default `true`. */
  tooltip?: boolean;
}

/** The props `defaults.ToggleButton` in config may set. */
export interface ToggleButtonDefaults {
  variant?: ToggleButtonVariant;
  tone?: ButtonTone;
  size?: Size;
  tooltip?: boolean;
}

/** Either text (`children`), or the icon-only form: an `icon` with a `label`. */
export type ToggleButtonProps = ToggleButtonWithText | ToggleButtonIconOnly;
