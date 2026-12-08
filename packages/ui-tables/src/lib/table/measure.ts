// What a table can only learn from the page: how much of it is seen, how tall its sticky parts
// are, and how wide its pinned columns came out.

export interface Sizes {
  /** How wide the scroller is inside its scrollbar. `undefined` until it was measured. */
  readonly view: number | undefined;
  readonly head: number;
  readonly foot: number;
  /** How tall the table is: what the scroller holds stays that tall while rows come and go. */
  readonly tall: number;
  /** The room the columns take that stick to each edge at the moment. */
  readonly start: number;
  readonly end: number;
  /** The width of every pinned column, by field. */
  readonly widths: ReadonlyMap<string, number>;
  /** The width of the columns the table adds itself, by what they are (`data-side`). */
  readonly sides: ReadonlyMap<string, number>;
}

export const unmeasured: Sizes = {
  view: undefined,
  head: 0,
  foot: 0,
  tall: 0,
  start: 0,
  end: 0,
  widths: new Map(),
  sides: new Map(),
};

function pinnedHeaders(table: HTMLTableElement): HTMLElement[] {
  return [
    ...table.querySelectorAll<HTMLElement>(
      ":scope > thead > tr:last-child > :is([data-pin], [data-side])",
    ),
  ];
}

function read(scroller: HTMLElement, table: HTMLTableElement): Sizes {
  const widths = new Map<string, number>();
  const sides = new Map<string, number>();
  const room = { start: 0, end: 0 };
  for (const header of pinnedHeaders(table)) {
    const { width } = header.getBoundingClientRect();
    const { column, side } = header.dataset;
    if (side === undefined) widths.set(column ?? "", width);
    else sides.set(side, width);
    // A pin that a narrow container has released takes no room at its edge.
    if (getComputedStyle(header).position === "sticky") {
      room[header.dataset.pin === "end" || side === "actions" ? "end" : "start"] += width;
    }
  }
  return {
    view: scroller.clientWidth,
    head: table.tHead?.offsetHeight ?? 0,
    foot: table.tFoot?.offsetHeight ?? 0,
    // Never taller than the table is: half a pixel more would be something to scroll.
    tall: Math.floor(table.getBoundingClientRect().height),
    ...room,
    widths,
    sides,
  };
}

export function sameSizes(a: Sizes, b: Sizes): boolean {
  return (
    a.view === b.view &&
    a.head === b.head &&
    a.foot === b.foot &&
    a.tall === b.tall &&
    a.start === b.start &&
    a.end === b.end &&
    a.widths.size === b.widths.size &&
    a.sides.size === b.sides.size &&
    [...a.widths].every(([field, width]) => b.widths.get(field) === width) &&
    [...a.sides].every(([side, width]) => b.sides.get(side) === width)
  );
}

/**
 * Reports the sizes of a table now and whenever one of them may have changed. What is watched
 * is the scroller, the table, whose growing brings a scrollbar no outer box shows, and the
 * pinned headers as they are now: start over when the columns change.
 */
export function watchSizes(
  scroller: HTMLElement,
  table: HTMLTableElement,
  report: (sizes: Sizes) => void,
): () => void {
  const observer = new ResizeObserver(() => {
    report(read(scroller, table));
  });
  observer.observe(scroller);
  observer.observe(table);
  for (const header of pinnedHeaders(table)) observer.observe(header);
  return () => {
    observer.disconnect();
  };
}
