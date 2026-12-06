import type { FieldInput } from "./types.js";

/**
 * What a control is, which decides where its label can go (conventions §8). `box`: every
 * placement. `plain`: no box to float in, so `floating` is `top`; a group is one of these.
 * `inline`: the label stays beside it whatever the form says.
 */
export type FieldKind = "box" | "plain" | "inline";

export interface FieldOptions {
  /** The component's name, for warnings: `TextInput`. */
  component: string;
  /** The id of the instance, from the control's own `$props.id()`. */
  uid: string;
  kind: () => FieldKind;
  /**
   * A native labelable target is named by the label's `for`, any other by `aria-labelledby`.
   * `Field` cannot tell what it is handed and says "unknown": the label then does both.
   */
  labelable: boolean | "unknown";
  /** The target is a text input: with a floating label, the browser tells whether it is empty. */
  text?: boolean;
  /**
   * The target's role cannot carry `aria-required` (a plain group). A required field then says
   * so in its name, with `labels.field.requiredText`.
   */
  requiredInName?: boolean;
  /** The contract props as the control was given them, and what it knows about itself. */
  input: () => FieldInput;
}
