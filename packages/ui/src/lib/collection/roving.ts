import { firstEnabled, lastEnabled, stepFrom } from "./navigation.js";

// Moving through items that take focus themselves: the collection is one tab stop, and the
// arrow keys move focus inside it. `Menu`, `Tabs` and `SegmentedControl` work this way.

export interface RovingOptions {
  /** Which arrows move: down and up, or the two that follow the direction of the text. */
  orientation: "vertical" | "horizontal";
  /** Past the last item comes the first. */
  wrap: boolean;
  /** Text runs from right to left: the horizontal arrows change places. */
  rtl?: boolean;
}

interface Skippable {
  disabled: boolean;
}

type Arrow = Pick<KeyboardEvent, "key" | "altKey" | "ctrlKey" | "metaKey">;

/** Whether an item is skipped: it says it is disabled. */
export function isDisabledItem(item: Element): boolean {
  return item.ariaDisabled === "true" || item.matches(":disabled");
}

/**
 * The index an arrow, `Home` or `End` leads to from the item at `from`, or undefined when the
 * key moves nothing here. A `from` of -1 is no item: the first arrow goes to an end.
 */
export function rovingIndex(
  event: Arrow,
  items: readonly Skippable[],
  from: number,
  options: RovingOptions,
): number | undefined {
  if (event.altKey || event.ctrlKey || event.metaKey) return undefined;
  const across = options.rtl === true ? ["ArrowLeft", "ArrowRight"] : ["ArrowRight", "ArrowLeft"];
  const [next, previous] = options.orientation === "vertical" ? ["ArrowDown", "ArrowUp"] : across;
  let index = -1;
  if (event.key === next) index = stepFrom(items, from, 1, options.wrap);
  else if (event.key === previous) index = stepFrom(items, from, -1, options.wrap);
  else if (event.key === "Home") index = firstEnabled(items);
  else if (event.key === "End") index = lastEnabled(items);
  else return undefined;
  return index === -1 ? undefined : index;
}
