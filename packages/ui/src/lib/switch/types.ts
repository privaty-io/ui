import type { ClassValue, HTMLInputAttributes } from "svelte/elements";
import type {
  FieldContractProps,
  FieldPartClasses,
  OmittedChoiceAttributes,
} from "../field/types.js";

/** Empty for now. It is there so that a reason can be added without changing the signature. */
export type SwitchChangeDetail = Record<string, never>;

export interface SwitchClasses extends FieldPartClasses {
  control?: ClassValue | null;
  input?: ClassValue | null;
  track?: ClassValue | null;
  thumb?: ClassValue | null;
  spinner?: ClassValue | null;
}

/**
 * One setting, on or off, that takes effect at once. Every attribute it does not know goes to
 * the `<input>`, `name` among them: on, it submits `name=value`, and off nothing.
 */
export interface SwitchProps
  extends Omit<HTMLInputAttributes, OmittedChoiceAttributes>, FieldContractProps {
  /** Bindable. `undefined` is read as `false`. */
  checked?: boolean;
  /** What a form reset returns to. Default: the state it mounted with. */
  defaultChecked?: boolean;
  /** What is submitted under `name` when on. Default `"on"`. */
  value?: string;
  /** The change is being saved: a spinner shows and a press does nothing. It stays focusable. */
  loading?: boolean;
  /**
   * Fires when the user toggles. Return a promise and the switch is busy until it settles; if
   * it rejects, the switch goes back to what it was, and the rejection reaches the page as it
   * would have without the switch.
   */
  oncheckedchange?: (checked: boolean, detail: SwitchChangeDetail) => unknown;
  /** Fires together with `oncheckedchange`, not when a save settles. */
  onvaluecommit?: (checked: boolean, detail: SwitchChangeDetail) => void;
  class?: ClassValue | null;
  classes?: SwitchClasses;
  ref?: HTMLInputElement | null;
}
