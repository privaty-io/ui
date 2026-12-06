import type { Snippet } from "svelte";
import type { ClassValue, HTMLFormAttributes } from "svelte/elements";
import type { FormController } from "../controller/controller.js";

/** The three marker policies of core, and `auto`: mark whichever kind of field is the fewer. */
export type FormMarker = "required" | "optional" | "none" | "auto";

type Managed = "class" | "children" | "id" | "action" | "method" | "enctype" | "novalidate";

/**
 * The `<form>` of a controller. `action`, `method`, `enctype` and `novalidate` are the
 * backend's, and `id` is the controller's: give that one to `createForm` or `remoteForm`.
 */
export interface FormProps<Values = unknown, Result = unknown> extends Omit<
  HTMLFormAttributes,
  Managed
> {
  /** From `createForm(…)` or `remoteForm(…)`. The same one for as long as the component lives. */
  form: FormController<Values, Result>;
  /** The marker policy of the fields inside. Left out, the policy around the form holds. */
  marker?: FormMarker;
  /** How long an edit waits for a validation that needs the server, in ms. Default 400. */
  validationDebounce?: number;
  /** Back to the initial values after a submission that succeeded. Default `true`. */
  resetOnSuccess?: boolean;
  /** After a submit that was blocked or rejected, focus the first field with a message. Default `true`. */
  focusOnError?: boolean;
  /**
   * After a submission that succeeded, before the reset. The form counts as submitting until
   * what it returns has settled.
   */
  onsuccess?: (result: Result) => unknown;
  /** The submission failed for a reason that is not about the data, or `onsuccess` threw. */
  onfailure?: (error: unknown) => unknown;
  children: Snippet;
  class?: ClassValue | null;
  ref?: HTMLFormElement | null;
}
