/**
 * Runs a step for each item, one after the other. A check drives one browser or one phone,
 * and every step of it waits for the one before.
 */
export function inTurn<Item>(
  items: readonly Item[],
  step: (item: Item, index: number) => Promise<void>,
): Promise<void> {
  return items.reduce(
    (before, item, index) => before.then(() => step(item, index)),
    Promise.resolve(),
  );
}

export function pause(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}
