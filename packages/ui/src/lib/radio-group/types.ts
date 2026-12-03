import type { Snippet } from "svelte";
import type { ClassValue, HTMLAttributes } from "svelte/elements";
import type { ChoiceListClasses, ChoiceOptionArgs } from "../collection/choice.js";
import type { OptionEntry, OptionOf, OptionValueOf } from "../collection/types.js";
import type { FieldContractProps } from "../field/types.js";
import type { Orientation } from "../types.js";

export interface RadioGroupChangeDetail<O> {
  /** The option that was chosen. */
  option: O;
}

export interface RadioGroupClasses extends ChoiceListClasses {
  radio?: ClassValue | null;
}

/**
 * Exactly one option from a short list that is fully visible. `E` is the type of an entry of
 * `options`, and what a value and an option are follows from it: options written in the markup
 * give `string` or `number`, a list declared `as const` or typed gives its own union. Every
 * attribute it does not know goes to the group element.
 */
export interface RadioGroupProps<E = OptionEntry>
  extends
    Omit<HTMLAttributes<HTMLDivElement>, "class" | "children" | "id" | "role">,
    FieldContractProps {
  /** Options, groups of options, and bare values. */
  options: readonly (E & OptionEntry)[];
  /**
   * Bindable. The value of the chosen option; `null` while nothing is chosen, which `undefined`
   * is read as. A value that matches no option is kept, and nothing shows as chosen.
   */
  value?: OptionValueOf<E> | null;
  /** What a form reset returns to, which may be `null`. Default: the value it mounted with. */
  defaultValue?: OptionValueOf<E> | null;
  /** A column, or a row that wraps. Default `vertical`. */
  orientation?: Orientation;
  /** With it, a hidden input submits `String(value)` under this name, or an empty string. */
  name?: string;
  /** The id of the form the group belongs to, when it does not stand inside it. */
  form?: string;
  /** The content beside the radio, in place of the option's icon, label and description. */
  option?: Snippet<[ChoiceOptionArgs<OptionOf<E>>]>;
  /** Fires when the user chooses an option. */
  onvaluechange?: (value: OptionValueOf<E>, detail: RadioGroupChangeDetail<OptionOf<E>>) => void;
  /** Fires together with `onvaluechange`. */
  onvaluecommit?: (value: OptionValueOf<E>, detail: RadioGroupChangeDetail<OptionOf<E>>) => void;
  class?: ClassValue | null;
  classes?: RadioGroupClasses;
  /** The group element. */
  ref?: HTMLElement | null;
}
