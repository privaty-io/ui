import type { Snippet } from "svelte";
import type { ClassValue, HTMLAttributes } from "svelte/elements";
import type { RecipeAxes } from "../recipes/resolve.js";
import type { LabelPlacement, Size } from "../types.js";
import type { FieldState } from "./field-state.svelte.js";

/** The props every form control has, whatever it holds. */
export interface FieldContractProps {
  /** The name of the control. Leave it out only when `aria-label` or `aria-labelledby` names it. */
  label?: string | Snippet;
  /** Where the label sits. Default: from the fieldset around it, then from config. */
  labelPlacement?: LabelPlacement;
  /** Supporting text under the control. */
  description?: string | Snippet;
  /** Validation message or messages, shown under the control and announced when they appear. */
  error?: string | readonly string[];
  /** Default: whether there is an `error`. Set it only when the reason is shown elsewhere. */
  invalid?: boolean;
  required?: boolean;
  disabled?: boolean;
  /**
   * Takes no edits. `"busy"`: for the moment only, as while a form is being sent. The control
   * takes none then either, and looks as it did: it keeps its marker, its box and its buttons.
   */
  readonly?: boolean | "busy";
  /** Without it the control takes the size of its fieldset, or the size in effect where it is. */
  size?: Size;
  /** The id of the control itself, so a `<label for>` elsewhere names and focuses it. */
  id?: string;
}

// Redefined by the controls, or part of the field contract.
type RedefinedInputAttributes =
  | "class"
  | "children"
  | "type"
  | "size"
  | "value"
  | "defaultValue"
  | "defaultvalue"
  | "maxlength"
  | "required"
  | "disabled"
  | "readonly"
  | "id";

// They belong to other input types, validate natively, or bring browser-drawn UI.
type UnsupportedInputAttributes =
  | "pattern"
  | "min"
  | "max"
  | "step"
  | "minlength"
  | "list"
  | "multiple"
  | "accept"
  | "checked"
  | "defaultChecked"
  | "defaultchecked"
  | "indeterminate"
  | "group"
  | "files";

/** The names of `HTMLInputAttributes` that a control built on a text input does not pass on. */
export type OmittedInputAttributes = RedefinedInputAttributes | UnsupportedInputAttributes;

/** The same for a control built on a native checkbox, which redefines `checked` and `value`. */
export type OmittedChoiceAttributes = OmittedInputAttributes | "placeholder";

/** The parts every form control has, for `classes`. */
export interface FieldPartClasses {
  label?: ClassValue | null;
  marker?: ClassValue | null;
  description?: ClassValue | null;
  error?: ClassValue | null;
}

/** `plain`: the control brings its own look. `box`: the control area is drawn as a library box. */
export type FieldVariant = "plain" | "box";

/** What the control inside a `Field` must receive. Spread it whole onto one focusable element. */
export interface FieldControlProps {
  id: string;
  "aria-labelledby"?: string;
  "aria-label"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
  "aria-required"?: true;
  disabled?: true;
  readonly?: true;
  /** With a floating label: a blank one unless the control has its own. See `data-field-probe`. */
  placeholder?: string;
  /**
   * With a floating label, on a control the browser is asked about: whether the field is empty
   * is whether this element is showing its placeholder. An element that cannot show one is
   * never taken for empty.
   */
  "data-field-probe"?: "";
}

/** Internal: what names and describes a field's target, for the root of a group. */
export type FieldGroupProps = Pick<
  FieldControlProps,
  "id" | "aria-labelledby" | "aria-label" | "aria-describedby"
>;

/** Internal: what a native checkbox that is a field's target receives. */
export interface FieldChoiceProps extends FieldGroupProps {
  "aria-invalid"?: true;
  "aria-required"?: true;
  "aria-readonly"?: true;
  disabled?: true;
  /** For the styles of the box drawn after the input: a radio has no ARIA state for either. */
  "data-invalid"?: "";
  "data-readonly"?: "";
}

/** The argument of a `Field`'s `children` snippet. */
export interface FieldControlArgs {
  props: FieldControlProps;
  invalid: boolean;
  required: boolean;
  disabled: boolean;
  readonly: boolean;
  /**
   * Whether the field knows a floating label to be out of the value's place: from focus, and
   * from `filled` when that is given. Always `true` with any other placement. A control that
   * draws a placeholder of its own shows it only while this is `true`; the placeholder of a
   * native input is hidden by the field.
   */
  floated: boolean;
}

export interface FieldClasses extends FieldPartClasses {
  control?: ClassValue | null;
}

/**
 * The label, description and error of a form control, around a control the library does not
 * have. `aria-label`, `aria-labelledby`, `aria-describedby` and `id` given here reach the control
 * through the snippet's `props`; every other attribute goes to the root.
 */
export interface FieldProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "class" | "children" | "id">, FieldContractProps {
  /** Default `plain`. */
  variant?: FieldVariant;
  /**
   * Whether the control holds a value. A floating label rests while it does not. Leave it out
   * for a native `<input>` or `<textarea>`: the browser tells. Left out for any other control,
   * the label stays floated, because nothing says the control is empty.
   */
  filled?: boolean;
  /** Renders the control. Spread `props` onto it. */
  children: Snippet<[FieldControlArgs]>;
  class?: ClassValue | null;
  classes?: FieldClasses;
  ref?: HTMLDivElement | null;
}

/** Internal: what a control hands the field engine, as it stands now. */
export interface FieldInput extends FieldContractProps {
  "aria-label"?: string | null;
  "aria-labelledby"?: string | null;
  "aria-describedby"?: string | null;
  /** The component's `labelPlacement` and `size` from `defaults` in config. */
  defaults?: { labelPlacement?: LabelPlacement; size?: Size };
  /** Whether the control holds a value. Undefined: not known, and the browser is asked. */
  filled?: boolean;
  /** The placeholder of a text control. With a floating label there is always one. */
  placeholder?: string | null;
  /** Keeps a floating label out of the value's place: the box is never visually empty. */
  alwaysFloated?: boolean;
  /** Ids the control adds after the description's, for a part of its own that describes it. */
  describedBy?: string;
}

/** Internal: the classes of a field's root and of the parts every field has, from `useRecipe`. */
export interface FieldRecipe {
  root: (axes?: RecipeAxes, instance?: ClassValue | null) => string;
  part: (
    part: "label" | "marker" | "control" | "description" | "error",
    instance?: ClassValue | null,
  ) => string;
}

/** Internal: one name a control submits under. `form` is the control's own `form` attribute. */
export interface FieldSubmit {
  name: string | undefined;
  value: string | readonly string[];
  form?: string | null;
}

/** Internal: what a form control gives the frame that every one of them is built in. */
export interface FieldFrameProps {
  /** The `data-ui` name of the control: `text-input`. */
  name: string;
  /** The control's field state. */
  field: FieldState;
  /** The field recipe first and the control's own last. */
  recipe: FieldRecipe;
  class?: ClassValue | null;
  classes?: FieldClasses;
  /** Attributes of the root: a control's own state attributes, and for `Field` its rest props. */
  attributes?: Record<string, unknown>;
  /** The control's own axes for the root's classes: a group's `orientation`. */
  axes?: RecipeAxes;
  /**
   * Attributes of the element around the control, for a control whose box has state of its
   * own: a bar that scrolls. An attachment goes in under a key from `createAttachmentKey`.
   */
  controlAttributes?: Record<string | symbol, unknown>;
  /** The control. `field.controlProps` goes on its target, after the control's own attributes. */
  control: Snippet;
  /** A part of the control's own under the box, at the end of the line: a counter. */
  aside?: Snippet;
  /**
   * For a control that shows something else than it submits: the value as a form takes it. With
   * a `name`, a hidden input carries it, or one hidden input each for a list of values. A
   * control that submits under two names (the ends of a range) gives one for each.
   */
  submit?: FieldSubmit | readonly FieldSubmit[];
  /** The root. Bindable. */
  ref?: HTMLDivElement | null;
}
