import type { AlertClasses, AlertProps } from "@privaty/ui";
import type { Snippet } from "svelte";
import type { ClassValue } from "svelte/elements";
import type { FormController } from "../controller/controller.js";

/** The argument of the `children` snippet. */
export interface FormErrorArgs {
  /** The messages that would be shown, in order. */
  messages: readonly string[];
  /** What a failed submission threw, or `undefined`. */
  error: unknown;
}

export interface FormErrorClasses extends AlertClasses {
  list?: ClassValue | null;
  message?: ClassValue | null;
}

type Fixed = "tone" | "open" | "dismissible" | "onopenchange" | "children" | "classes";

/**
 * The errors of a form that no field shows, in a critical `Alert`. It is there while there is
 * something to say, and cannot be dismissed: the message leaves when its cause does.
 */
export interface FormErrorProps extends Omit<AlertProps, Fixed> {
  /**
   * The form, for a `FormError` outside its `Form`. `null` is no form at the moment: nothing is
   * rendered, without a warning.
   */
  form?: FormController | null;
  /** Replaces how the messages are drawn: for a message of its own for an error it knows. */
  children?: Snippet<[FormErrorArgs]>;
  classes?: FormErrorClasses;
}
