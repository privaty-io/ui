import type { ButtonProps } from "@privaty/ui";
import type { Snippet } from "svelte";
import type { FormController } from "../controller/controller.js";

/** What turns the button on: something to send that the browser's rules accept, or less. */
export type SubmitButtonEnabledWhen = "dirty-and-valid" | "valid" | "always";

/** A `Button` that submits a form. `type` is always `submit`, and `form` is the controller. */
export interface SubmitButtonProps extends Omit<ButtonProps, "type" | "form" | "children"> {
  /** The gate. Default `dirty-and-valid`. */
  enabledWhen?: SubmitButtonEnabledWhen;
  /**
   * The form, for a button outside its `Form`: a dialog's footer. `null` is no form at the
   * moment, and the button is disabled without a warning.
   */
  form?: FormController | null;
  /** The label. Default: `labels.submitButton.label`. */
  children?: Snippet;
}
