import type { ClassValue, HTMLInputAttributes } from "svelte/elements";
import type {
  FieldContractProps,
  FieldPartClasses,
  OmittedChoiceAttributes,
} from "../field/types.js";

/** Empty for now. It is there so that a reason can be added without changing the signature. */
export type CheckboxChangeDetail = Record<string, never>;

export interface CheckboxClasses extends FieldPartClasses {
  control?: ClassValue | null;
  input?: ClassValue | null;
  box?: ClassValue | null;
  indicator?: ClassValue | null;
}

/**
 * One yes-or-no choice. Every attribute it does not know goes to the `<input>`, `name` among
 * them: checked, it submits `name=value`, and unchecked nothing.
 */
export interface CheckboxProps
  extends Omit<HTMLInputAttributes, OmittedChoiceAttributes>, FieldContractProps {
  /** Bindable. `undefined` is read as `false`. */
  checked?: boolean;
  /** What a form reset returns to. Default: the state it mounted with. */
  defaultChecked?: boolean;
  /**
   * Bindable. Shows the mixed state of a box that stands for several others. Display only: it
   * is not submitted, and the next press turns it off and checks the box.
   */
  indeterminate?: boolean;
  /** What is submitted under `name` when checked. Default `"on"`. */
  value?: string;
  /** Fires when the user toggles. */
  oncheckedchange?: (checked: boolean, detail: CheckboxChangeDetail) => void;
  /** Fires when a press ends the mixed state. */
  onindeterminatechange?: (indeterminate: boolean, detail: CheckboxChangeDetail) => void;
  /** Fires together with `oncheckedchange`: a checkbox has no state in between. */
  onvaluecommit?: (checked: boolean, detail: CheckboxChangeDetail) => void;
  class?: ClassValue | null;
  classes?: CheckboxClasses;
  ref?: HTMLInputElement | null;
}
