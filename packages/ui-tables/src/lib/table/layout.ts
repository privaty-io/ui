import type { Alignment } from "@privaty/ui";

// Where the columns of a table stand: their order, what is pinned how far from its edge, and
// which of them share a group header. Nothing here touches the page.

/** What the layout needs to know of a column. */
export interface Placed {
  readonly field: string;
  readonly pin: Alignment | undefined;
  readonly width: string | undefined;
  readonly group: string | undefined;
}

/** The order on screen, which is the order in the markup: pinned to the start, the rest, pinned to the end. */
export function arranged<Column extends Placed>(columns: readonly Column[]): Column[] {
  return [
    ...columns.filter((column) => column.pin === "start"),
    ...columns.filter((column) => column.pin === undefined),
    ...columns.filter((column) => column.pin === "end"),
  ];
}

/** Lengths added up as a CSS length. A number is a measured one, in pixels. */
export function lengthOf(parts: readonly (string | number)[]): string {
  const measured = parts.filter((part) => typeof part === "number");
  if (measured.length === parts.length) {
    return `${String(measured.reduce((sum, part) => sum + part, 0))}px`;
  }
  const written = parts.map((part) => (typeof part === "number" ? `${String(part)}px` : part));
  return `calc(${written.join(" + ")})`;
}

/** A pinned column: its edge, how far from it, and its part in the boundary. */
export interface Pin {
  readonly side: Alignment;
  /** The room the pinned columns before it take, toward its edge. */
  readonly offset: string;
  /** The column at the boundary, which draws the line toward the columns that scroll. */
  readonly edge: boolean;
  /** The first column pinned to the start: the one that stays pinned in a narrow container. */
  readonly lead: boolean;
}

/** The width a pinned column is taken to have: what was measured, else what it declares. */
export type WidthOf = (column: Placed) => string | number;

/** What stands at an edge before the columns pinned there: a column the table adds itself. */
export interface EdgeRoom {
  readonly start: readonly (string | number)[];
  readonly end: readonly (string | number)[];
}

const noRoom: EdgeRoom = { start: [], end: [] };

function pinsAt(
  side: Alignment,
  columns: readonly Placed[],
  widthOf: WidthOf,
  room: readonly (string | number)[],
): [string, Pin][] {
  const before = [...room];
  return columns.map((column, index) => {
    const pin: Pin = {
      side,
      offset: lengthOf(before),
      edge: index === columns.length - 1,
      lead: side === "start" && index === 0,
    };
    before.push(widthOf(column));
    return [column.field, pin];
  });
}

/** The pins of an arranged list of columns, by field. */
export function pinsOf(
  columns: readonly Placed[],
  widthOf: WidthOf,
  room: EdgeRoom = noRoom,
): Map<string, Pin> {
  const start = columns.filter((column) => column.pin === "start");
  // Counted from the end: the last column stands at the edge.
  const end = columns.filter((column) => column.pin === "end").toReversed();
  return new Map([
    ...pinsAt("start", start, widthOf, room.start),
    ...pinsAt("end", end, widthOf, room.end),
  ]);
}

/** The room all columns pinned to one side take. */
export function pinnedRoom(
  side: Alignment,
  columns: readonly Placed[],
  widthOf: WidthOf,
  room: EdgeRoom = noRoom,
): string {
  const pinned = columns.filter((column) => column.pin === side);
  return lengthOf([...room[side], ...pinned.map((column) => widthOf(column))]);
}

/** A cell of the group row: a header over columns that share a group, or the place of one that has none. */
export interface GroupCell<Column> {
  /** `undefined` for a column without a group, and for a pinned one, which has left its group. */
  readonly label: string | undefined;
  readonly columns: readonly Column[];
}

function groupOf(column: Placed): string | undefined {
  return column.pin === undefined ? column.group : undefined;
}

/** Whether a table has a group row: a column that scrolls has a group. */
export function hasGroups(columns: readonly Placed[]): boolean {
  return columns.some((column) => groupOf(column) !== undefined);
}

/** The cells of the group row for an arranged list of columns. */
export function groupCells<Column extends Placed>(columns: readonly Column[]): GroupCell<Column>[] {
  const cells: { label: string | undefined; columns: Column[] }[] = [];
  for (const column of columns) {
    const label = groupOf(column);
    const last = cells.at(-1);
    if (label !== undefined && last?.label === label) last.columns.push(column);
    else cells.push({ label, columns: [column] });
  }
  return cells;
}

/** The inline style that makes a column exactly as wide as it declares. */
export function widthStyle(width: string | undefined): string | undefined {
  return width === undefined
    ? undefined
    : `width: ${width}; min-width: ${width}; max-width: ${width}`;
}
