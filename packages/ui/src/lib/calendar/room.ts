import { lengthAt } from "../positioning/anchor-to.js";

// Whether two months fit beside each other in the room a calendar has.

/** The width two months need in the box of `control`, with the box's own edges. */
export function twoMonthsWidth(control: HTMLElement, weekNumbers: boolean): number {
  const months = control.querySelector('[data-ui="calendar.months"]');
  const edges = months
    ? control.getBoundingClientRect().width - months.getBoundingClientRect().width
    : 0;
  const cells = weekNumbers ? 16 : 14;
  return edges + lengthAt(control, `calc(var(--calendar-cell) * ${String(cells)} + 1rem)`);
}

/**
 * Tells `report` whether two months fit in the width of `ruler`, now and whenever that width
 * changes. The ruler is as wide as the field and no taller than nothing, so what the answer
 * does to the panel never changes the ruler: an observer that resizes what it observes is a
 * loop to the browser.
 */
export function watchRoom(
  ruler: HTMLElement,
  weekNumbers: boolean,
  report: (fits: boolean) => void,
): () => void {
  const observer = new ResizeObserver(() => {
    const control = ruler.parentElement?.querySelector<HTMLElement>(
      ':scope > [data-ui="calendar.control"]',
    );
    if (!control) return;
    report(ruler.getBoundingClientRect().width >= twoMonthsWidth(control, weekNumbers) - 0.5);
  });
  observer.observe(ruler);
  return () => {
    observer.disconnect();
  };
}
