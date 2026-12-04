import type { TagsInputRejectReason } from "./types.js";

// What becomes of text that is to be tags: how it is split, and which pieces are taken.

export interface TagRules {
  normalize: (text: string) => string | null;
  allowDuplicates: boolean;
  maxTags: number | undefined;
}

export interface Refusal {
  text: string;
  reason: TagsInputRejectReason;
}

export interface Taken {
  /** The list with what was added, in a new array. */
  value: string[];
  added: string[];
  refused: Refusal[];
}

/** The default `normalize`: the text without the space around it. */
export function trimmed(text: string): string | null {
  const tag = text.trim();
  return tag === "" ? null : tag;
}

/** Splits text on the separators, on line breaks and on tabs. Empty pieces are kept. */
export function piecesOf(text: string, separators: readonly string[]): string[] {
  let pieces = [text];
  for (const separator of [...separators, "\r\n", "\n", "\r", "\t"]) {
    if (separator !== "") pieces = pieces.flatMap((piece) => piece.split(separator));
  }
  return pieces;
}

function refusalOf(tag: string | null, value: string[], rules: TagRules): Refusal["reason"] | null {
  if (tag === null || tag === "") return "invalid";
  if (!rules.allowDuplicates && value.includes(tag)) return "duplicate";
  if (rules.maxTags !== undefined && value.length >= rules.maxTags) return "limit";
  return null;
}

/**
 * Adds each of `texts` to `current` that may be a tag, in order. A piece of nothing but space
 * is neither added nor refused: nothing was meant by it.
 */
export function take(current: readonly string[], texts: readonly string[], rules: TagRules): Taken {
  const taken: Taken = { value: [...current], added: [], refused: [] };
  for (const piece of texts) {
    const text = piece.trim();
    if (text !== "") {
      const tag = rules.normalize(piece);
      const reason = refusalOf(tag, taken.value, rules);
      if (reason !== null) taken.refused.push({ text, reason });
      else if (tag !== null) {
        taken.value.push(tag);
        taken.added.push(tag);
      }
    }
  }
  return taken;
}
