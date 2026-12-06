import type { ButtonProps } from "@privaty/ui";
import type { Snippet } from "svelte";
import type { FormController } from "../controller/controller.js";

/** A `Button` that resets a form. `type` is always `reset`, and `form` is the controller. */
export interface ResetButtonProps extends Omit<ButtonProps, "type" | "form" | "children"> {
  /**
   * The form, for a button outside its `Form`. `null` is no form at the moment, and the button
   * is disabled without a warning.
   */
  form?: FormController | null;
  /** The label. Default: `labels.resetButton.label`. */
  children?: Snippet;
}
