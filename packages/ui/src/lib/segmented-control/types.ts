import type { Snippet } from "svelte";
import type { ClassValue, HTMLAttributes } from "svelte/elements";
import type { ChoiceOptionArgs } from "../collection/choice.js";
import type { OptionEntry, OptionOf, OptionValueOf } from "../collection/types.js";
import type { FieldContractProps, FieldPartClasses } from "../field/types.js";

export interface SegmentedControlChangeDetail<O> {
  /** The option that was chosen. */
  option: O;
}

export interface SegmentedControlClasses extends FieldPartClasses {
  control?: ClassValue | null;
  indicator?: ClassValue | null;
  segment?: ClassValue | null;
  segmentIcon?: ClassValue | null;
  segmentLabel?: ClassValue | null;
}

/**
 * One of a few options, all visible, as segments joined in a bar. `E` is the type of an entry
 * of `options`, and what a value and an option are follows from it. The bar is as wide as its
 * segments; `class="w-full"` makes them share a wider box. Every attribute it does not know
 * goes to the group element.
 */
export interface SegmentedControlProps<E = OptionEntry>
  extends
    Omit<HTMLAttributes<HTMLDivElement>, "class" | "children" | "id" | "role">,
    FieldContractProps {
  /** Options and bare values. Groups are not shown: their options are used as one list. */
  options: readonly (E & OptionEntry)[];
  /**
   * Bindable. The value of the chosen option; `null` while nothing is chosen, which `undefined`
   * is read as. A value that matches no option is kept, and nothing shows as chosen.
   */
  value?: OptionValueOf<E> | null;
  /** What a form reset returns to, which may be `null`. Default: the value it mounted with. */
  defaultValue?: OptionValueOf<E> | null;
  /**
   * Shows each option's icon without its label, which stays the segment's name and becomes its
   * tooltip. An option without an icon keeps its label.
   */
  iconOnly?: boolean;
  /** With it, a hidden input submits `String(value)` under this name, or an empty string. */
  name?: string;
  /** The id of the form the control belongs to, when it does not stand inside it. */
  form?: string;
  /** The content of a segment, in place of the option's icon and label. */
  option?: Snippet<[ChoiceOptionArgs<OptionOf<E>>]>;
  /** Fires when the user chooses an option. */
  onvaluechange?: (
    value: OptionValueOf<E>,
    detail: SegmentedControlChangeDetail<OptionOf<E>>,
  ) => void;
  /** Fires together with `onvaluechange`. */
  onvaluecommit?: (
    value: OptionValueOf<E>,
    detail: SegmentedControlChangeDetail<OptionOf<E>>,
  ) => void;
  class?: ClassValue | null;
  classes?: SegmentedControlClasses;
  /** The group element. */
  ref?: HTMLElement | null;
}
