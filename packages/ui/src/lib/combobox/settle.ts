import type { CollectionItem } from "../collection/options.js";
import { fold } from "../collection/text.js";
import type { OptionItem, OptionValue } from "../collection/types.js";

// What becomes of the text in a combobox when the user is done with it: they left the field,
// or pressed Enter with no row to choose.

export type Settled<V extends OptionValue, O extends OptionItem<OptionValue>> =
  /** The field shows what its value shows as: nothing to do. */
  | { to: "keep" }
  /** The text is the label of one option, which is chosen. */
  | { to: "option"; item: CollectionItem<V, O> }
  /** The field was emptied, and may be: no value. */
  | { to: "empty" }
  /** The text is the value as it stands, trimmed. */
  | { to: "text"; text: string }
  /** The text cannot be kept: the field shows its value again. */
  | { to: "restore" };

export interface SettleRules {
  freeText: boolean;
  clearable: boolean;
}

/**
 * `text` is what the field holds, `resting` what it shows while nothing has been typed: the
 * label of its value. A label is matched without case and diacritics, and only when exactly
 * one enabled option has it.
 */
export function settleText<V extends OptionValue, O extends OptionItem<OptionValue>>(
  text: string,
  resting: string,
  items: readonly CollectionItem<V, O>[],
  rules: SettleRules,
): Settled<V, O> {
  if (text === resting) return { to: "keep" };
  const typed = fold(text.trim());
  if (typed === "") return rules.clearable ? { to: "empty" } : { to: "restore" };
  const named = items.filter((item) => !item.disabled && fold(item.text.trim()) === typed);
  const only = named.at(0);
  if (only && named.length === 1) return { to: "option", item: only };
  return rules.freeText ? { to: "text", text: text.trim() } : { to: "restore" };
}
