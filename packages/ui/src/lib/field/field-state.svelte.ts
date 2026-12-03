import { DEV } from "esm-env";
import { untrack } from "svelte";
import { announce } from "../announcer/announcer.js";
import { getUiConfig } from "../config/context.svelte.js";
import type { LabelPlacement } from "../types.js";
import { readFieldContext } from "./context.svelte.js";
import { targetOf } from "./target.js";
import type { FieldChoiceProps, FieldControlProps, FieldGroupProps, FieldInput } from "./types.js";

// The field engine: what every form control resolves the same way. A control creates one
// `FieldState` from its props and renders inside `FieldFrame`, which draws from it.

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

function messagesOf(error: FieldInput["error"]): string[] {
  if (error === undefined) return [];
  const list = typeof error === "string" ? [error] : [...error];
  return list.filter((message) => message !== "");
}

function present(id: string | null | undefined): id is string {
  return id !== undefined && id !== null && id !== "";
}

export class FieldState {
  readonly #options: FieldOptions;
  readonly #config = getUiConfig();
  readonly #context = readFieldContext();
  /** The field's root and its label. Written by the frame. */
  root = $state.raw<HTMLElement | null>(null);
  label = $state.raw<HTMLElement | null>(null);
  /** Whether focus is inside the control part. Written by the frame. */
  focused = $state(false);

  readonly id = $derived.by(() => this.#input.id ?? this.#options.uid);
  readonly kind = $derived.by(() => this.#options.kind());
  readonly errors = $derived.by(() => messagesOf(this.#input.error));
  readonly invalid = $derived.by(() => this.#input.invalid ?? this.errors.length > 0);
  readonly required = $derived.by(() => this.#input.required ?? false);
  // A disabled container wins over the control's own prop, as a native fieldset does.
  readonly disabled = $derived.by(
    () => this.#context().disabled === true || (this.#input.disabled ?? false),
  );
  readonly readonly = $derived.by(() => this.#input.readonly ?? this.#context().readonly ?? false);
  readonly size = $derived.by(
    () => this.#input.size ?? this.#context().size ?? this.#input.defaults?.size,
  );
  readonly placement = $derived.by((): LabelPlacement => {
    const { labelPlacement, defaults } = this.#input;
    if (this.kind === "inline") {
      const asked = labelPlacement ?? defaults?.labelPlacement ?? "end";
      return asked === "floating" ? "end" : asked;
    }
    const asked =
      labelPlacement ??
      this.#context().labelPlacement ??
      defaults?.labelPlacement ??
      this.#config.field.labelPlacement;
    return asked === "floating" && this.kind !== "box" ? "top" : asked;
  });
  readonly marker = $derived.by((): "required" | "optional" | undefined => {
    if (this.disabled || this.readonly) return undefined;
    const policy = this.#context().marker ?? this.#config.field.marker;
    if (policy === "required") return this.required ? "required" : undefined;
    return policy === "optional" && !this.required ? "optional" : undefined;
  });
  /** Whether the label is out of the value's place. Always so unless the label floats. */
  readonly floated = $derived.by(
    () =>
      this.placement !== "floating" ||
      this.focused ||
      this.#input.filled === true ||
      this.#input.alwaysFloated === true,
  );
  // Whether the browser is asked if the control is empty, through the placeholder of the target:
  // always for a text input, which is right before any script has run, and for a control
  // whose `filled` was left out.
  readonly #probed = $derived.by(
    () =>
      this.placement === "floating" &&
      (this.#options.text === true || this.#input.filled === undefined),
  );
  readonly describedBy = $derived.by(() => {
    const ids = [
      this.#input["aria-describedby"],
      this.errors.length > 0 ? this.errorId : undefined,
      this.#input.description === undefined ? undefined : this.descriptionId,
      this.#input.describedBy,
    ];
    return ids.filter((id) => present(id)).join(" ") || undefined;
  });

  /** Create it while the component initializes. */
  constructor(options: FieldOptions) {
    this.#options = options;
    this.#announceErrors();
    if (DEV) this.#warn();
  }

  get #input(): FieldInput {
    return this.#options.input();
  }

  /** The props as the control gave them, for the parts the frame renders from them. */
  get input(): FieldInput {
    return this.#input;
  }

  get labelId(): string {
    return `${this.id}-label`;
  }

  get descriptionId(): string {
    return `${this.id}-description`;
  }

  get errorId(): string {
    return `${this.id}-error`;
  }

  /** The id of the instance, which the root carries in `data-field`. */
  get uid(): string {
    return this.#options.uid;
  }

  /** Whether the label says "required" in words, for a role that has no state for it. */
  get requiredInName(): boolean {
    return this.#options.requiredInName === true && this.required;
  }

  /** The element that carries the field's id. */
  get target(): HTMLElement | null {
    return targetOf(this.root, this.id);
  }

  /** What the label's `for` names: the target, unless that is known not to be labelable. */
  get labelFor(): string | undefined {
    return this.#options.labelable === false ? undefined : this.id;
  }

  /**
   * What names and describes the target, whatever it is. For the root of a group, which takes
   * these and its own role. Spread it after the group's other attributes.
   */
  get groupProps(): FieldGroupProps {
    const input = this.#input;
    const label = present(input["aria-label"]) ? input["aria-label"] : undefined;
    const outside = present(input["aria-labelledby"]) ? input["aria-labelledby"] : undefined;
    const own =
      this.#options.labelable === true || label !== undefined || input.label === undefined
        ? undefined
        : this.labelId;
    return {
      id: this.id,
      "aria-label": label,
      "aria-labelledby": outside ?? own,
      "aria-describedby": this.describedBy,
    };
  }

  /** Everything the target element needs. Spread it after the control's own attributes. */
  get controlProps(): FieldControlProps {
    const input = this.#input;
    return {
      ...this.groupProps,
      "aria-invalid": this.invalid ? true : undefined,
      "aria-required": this.required ? true : undefined,
      disabled: this.disabled ? true : undefined,
      readonly: this.readonly ? true : undefined,
      // An empty placeholder is never shown, so it would tell the browser nothing.
      placeholder: present(input.placeholder) ? input.placeholder : this.#probed ? " " : undefined,
      "data-field-probe": this.#probed ? "" : undefined,
    };
  }

  /**
   * For a target that is a native checkbox: it has no read-only state of its own, so the state
   * is said with ARIA, and marked for the styles of the box drawn after it.
   */
  get choiceProps(): FieldChoiceProps {
    return {
      ...this.groupProps,
      ...this.choiceState,
      "aria-required": this.required ? true : undefined,
      "aria-invalid": this.invalid ? true : undefined,
      "aria-readonly": this.readonly ? true : undefined,
    };
  }

  /** What every checkbox or radio of a field carries, one alone or each one of a group. */
  get choiceState(): Pick<FieldChoiceProps, "disabled" | "data-invalid" | "data-readonly"> {
    return {
      disabled: this.disabled ? true : undefined,
      "data-invalid": this.invalid ? "" : undefined,
      "data-readonly": this.readonly ? "" : undefined,
    };
  }

  /** The field's name as it is read, without the marker: for an announcement that names it. */
  name(): string {
    const input = this.#input;
    if (present(input["aria-label"])) return input["aria-label"];
    if (typeof input.label === "string") return input.label;
    // Everything in the label but what the field itself added to it.
    const nodes = [...(this.label?.childNodes ?? [])];
    const text = nodes.filter(
      (node) => !(node instanceof HTMLElement && node.dataset.ui?.startsWith("field.") === true),
    );
    return text
      .map((node) => node.textContent)
      .join("")
      .trim();
  }

  // An error is said with the field's name when it appears and when its text changes. What is
  // there when the field mounts is read where it stands.
  #announceErrors(): void {
    let said: string | undefined;
    $effect(() => {
      const text = this.errors.join(". ");
      if (said !== undefined && text !== said && text !== "") {
        const name = untrack(() => this.name());
        announce(name ? `${name}: ${text}` : text);
      }
      said = text;
    });
  }

  #warn(): void {
    const component = this.#options.component;
    $effect(() => {
      const input = this.#input;
      const named =
        input.label !== undefined ||
        present(input["aria-label"]) ||
        present(input["aria-labelledby"]);
      if (!named) {
        console.warn(
          `[@privaty/ui] ${component}: no name. Give it a label, or an aria-label or ` +
            "aria-labelledby.",
        );
      }
    });
    $effect(() => {
      const reasonElsewhere = present(this.#input["aria-describedby"]);
      if (this.#input.invalid === true && this.errors.length === 0 && !reasonElsewhere) {
        console.warn(
          `[@privaty/ui] ${component}: invalid without a reason. Give it an error, or point ` +
            "aria-describedby at the element that says what is wrong.",
        );
      }
    });
    $effect(() => {
      if (this.root && !this.target) {
        console.warn(
          `[@privaty/ui] ${component}: nothing inside it has the field's id. Spread the ` +
            "snippet's props onto the control.",
        );
      }
    });
  }
}
