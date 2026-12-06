import type { HTMLInputAttributes } from "svelte/elements";
import type { FormController } from "../controller/controller.js";
import type { FormPathOf } from "../controller/path-types.js";

type Managed = "name" | "value" | "form" | "type";

/**
 * A value that goes with every submission of a form and is never shown: the id of the record
 * that is edited. `Values` is the form's, when the controller is given as `form`.
 */
export interface HiddenInputProps<Values = unknown> extends Omit<HTMLInputAttributes, Managed> {
  /** The field's path in the form's values, as in the wiring. The backend spells the name. */
  name: FormPathOf<Values, string | number>;
  /** What is sent. A number stays a number where the form sends its values as they are. */
  value: string | number;
  /**
   * The form, for a `HiddenInput` outside its `Form`. `null` is no form at the moment: nothing
   * is rendered, without a warning.
   */
  form?: FormController<Values> | null;
}
