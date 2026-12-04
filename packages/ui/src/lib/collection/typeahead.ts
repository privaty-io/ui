import { fold } from "./text.js";

// Jumping to an item by typing how its text starts.

interface Typed {
  text: string;
  disabled: boolean;
}

/** Whether a key press types a character, and no shortcut. */
export function typesCharacter(event: KeyboardEvent): boolean {
  return (
    event.key.length === 1 &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.altKey &&
    !event.isComposing
  );
}

// How long the typed text is kept without another character.
const pause = 500;

export class Typeahead {
  // One entry for each character typed.
  #typed: string[] = [];
  #last = Number.NEGATIVE_INFINITY;

  /** Whether a search is being typed. A space then belongs to it, and chooses nothing. */
  typing(now = performance.now()): boolean {
    return this.#typed.length > 0 && now - this.#last <= pause;
  }

  /**
   * Takes a typed character and returns the index of the item it leads to, or -1. `from` is
   * the active item. One character, typed once or again and again, goes on to the next item
   * that starts with it; a longer text stays on the active item while that still matches.
   */
  type(character: string, items: readonly Typed[], from: number, now = performance.now()): number {
    if (now - this.#last > pause) this.#typed = [];
    this.#last = now;
    this.#typed.push(fold(character));
    const [first = ""] = this.#typed;
    const cycling = this.#typed.every((typed) => typed === first);
    const search = cycling ? first : this.#typed.join("");
    const start = cycling ? from + 1 : Math.max(from, 0);
    const count = items.length;
    for (let step = 0; step < count; step++) {
      const index = (start + step) % count;
      const item = items.at(index);
      if (item && !item.disabled && fold(item.text).startsWith(search)) return index;
    }
    return -1;
  }

  reset(): void {
    this.#typed = [];
  }
}
