import type { Snippet } from "svelte";
import type { ClassValue, HTMLAttributes } from "svelte/elements";
import type { ChoiceListClasses, ChoiceOptionArgs } from "../collection/choice.js";
import type { OptionEntry, OptionOf, OptionValueOf } from "../collection/types.js";
import type { FieldContractProps } from "../field/types.js";
import type { Orientation } from "../types.js";

export interface CheckboxGroupChangeDetail<O> {
  /** The option that was toggled. */
  option: O;
  /** Its new state. */
  checked: boolean;
}

export interface CheckboxGroupClasses extends ChoiceListClasses {
  box?: ClassValue | null;
}

/**
 * Any number of options from a short list that is fully visible. `E` is the type of an entry
 * of `options`, and what a value and an option are follows from it: options written in the
 * markup give `string` or `number`, a list declared `as const` or typed gives its own union.
 * Every attribute it does not know goes to the group element.
 */
export interface CheckboxGroupProps<E = OptionEntry>
  extends
    Omit<HTMLAttributes<HTMLDivElement>, "class" | "children" | "id" | "role">,
    FieldContractProps {
  /** Options, groups of options, and bare values. */
  options: readonly (E & OptionEntry)[];
  /**
   * Bindable. The values of the chosen options, in the order of `options`; a value that matches
   * no option is kept, after those. `undefined` is read as none.
   */
  value?: OptionValueOf<E>[];
  /** What a form reset returns to. Default: the value it mounted with. */
  defaultValue?: OptionValueOf<E>[];
  /** A column, or a row that wraps. Default `vertical`. */
  orientation?: Orientation;
  /** With it, one hidden input per chosen value submits `String(value)` under this name. */
  name?: string;
  /** The id of the form the group belongs to, when it does not stand inside it. */
  form?: string;
  /** The content beside the box, in place of the option's icon, label and description. */
  option?: Snippet<[ChoiceOptionArgs<OptionOf<E>>]>;
  /** Fires when the user toggles an option. */
  onvaluechange?: (
    value: OptionValueOf<E>[],
    detail: CheckboxGroupChangeDetail<OptionOf<E>>,
  ) => void;
  /** Fires together with `onvaluechange`. */
  onvaluecommit?: (
    value: OptionValueOf<E>[],
    detail: CheckboxGroupChangeDetail<OptionOf<E>>,
  ) => void;
  class?: ClassValue | null;
  classes?: CheckboxGroupClasses;
  /** The group element. */
  ref?: HTMLElement | null;
}
