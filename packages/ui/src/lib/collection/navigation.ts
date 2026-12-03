// Moving through a collection with the keyboard: only ever onto an item that is not disabled.

interface Skippable {
  disabled: boolean;
}

/**
 * The index of the next enabled item from `from` in the direction of `step`, or `from` when
 * there is none. `wrap`: past the last item comes the first. A `from` of -1 starts before the
 * first item, or after the last when stepping back.
 */
export function stepFrom(
  items: readonly Skippable[],
  from: number,
  step: 1 | -1,
  wrap: boolean,
): number {
  const count = items.length;
  let index = from === -1 && step === -1 ? count : from;
  for (let tried = 0; tried < count; tried++) {
    index += step;
    if (index < 0 || index >= count) {
      if (!wrap) return from;
      index = (index + count) % count;
    }
    if (!items[index]?.disabled) return index;
  }
  return from;
}

/** The index of the first enabled item, or -1. */
export function firstEnabled(items: readonly Skippable[]): number {
  return items.findIndex((item) => !item.disabled);
}

/** The index of the last enabled item, or -1. */
export function lastEnabled(items: readonly Skippable[]): number {
  return items.findLastIndex((item) => !item.disabled);
}
