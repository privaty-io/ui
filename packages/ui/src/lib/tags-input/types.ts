import type { Snippet } from "svelte";
import type { ClassValue, HTMLInputAttributes } from "svelte/elements";
import type {
  FieldContractProps,
  FieldPartClasses,
  OmittedInputAttributes,
} from "../field/types.js";
import type { IconSource } from "../types.js";

/** Why a value that was typed or pasted did not become a tag. */
export type TagsInputRejectReason = "duplicate" | "limit" | "invalid";

export type TagsInputAction = "add" | "remove" | "clear";

export interface TagsInputChangeDetail {
  action: TagsInputAction;
  /** The tags that were added or removed. */
  tags: string[];
}

export interface TagsInputRejectDetail {
  reason: TagsInputRejectReason;
}

/** The argument of the `tag` snippet. */
export interface TagsInputTagArgs {
  tag: string;
}

export interface TagsInputClasses extends FieldPartClasses {
  control?: ClassValue | null;
  leading?: ClassValue | null;
  content?: ClassValue | null;
  tags?: ClassValue | null;
  input?: ClassValue | null;
  trailing?: ClassValue | null;
  clear?: ClassValue | null;
}

/**
 * A list of short values that are typed: each becomes a tag in the box. Every attribute it
 * does not know goes to the `<input>` the next value is typed into.
 */
export interface TagsInputProps
  extends Omit<HTMLInputAttributes, OmittedInputAttributes | "name">, FieldContractProps {
  /** Bindable. In the order the tags were added. `undefined` is read as none. */
  value?: string[];
  /** What a form reset returns to. Default: the tags it mounted with. */
  defaultValue?: string[];
  /** With it, one hidden input for each tag carries its text under this name. */
  name?: string;
  /**
   * What ends a tag while typing, beside `Enter`. Pasted text is split on them too, and on
   * line breaks and tabs. Default: a comma.
   */
  separators?: readonly string[];
  /**
   * Turns what was typed into the tag to add, or returns `null` to refuse it. Default: without
   * the space around it.
   */
  normalize?: (text: string) => string | null;
  /** Whether a value that is in the list can be added again. Default `false`. */
  allowDuplicates?: boolean;
  /** The most tags it takes. */
  maxTags?: number;
  /** Shows the button that removes every tag. Default `true`. */
  clearable?: boolean;
  /** At the start of the box. */
  icon?: IconSource;
  /** Content before the tags. It replaces `icon`. */
  leading?: Snippet;
  /** Content after the input. */
  trailing?: Snippet;
  /** The content of one tag. The tag and its remove button stay. */
  tag?: Snippet<[TagsInputTagArgs]>;
  /** Fires when the user adds or removes tags, not when the prop is changed from outside. */
  onvaluechange?: (value: string[], detail: TagsInputChangeDetail) => void;
  /** Fires with each change: a tag is in the list or it is not. */
  onvaluecommit?: (value: string[], detail: TagsInputChangeDetail) => void;
  /** A value was typed or pasted and not added. The text stays in the input. */
  onreject?: (text: string, detail: TagsInputRejectDetail) => void;
  class?: ClassValue | null;
  classes?: TagsInputClasses;
  ref?: HTMLInputElement | null;
}
