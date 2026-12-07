import type { ColumnEntry } from "../column/entry.js";
import {
  arranged,
  groupCells,
  hasGroups,
  pinnedRoom,
  pinsOf,
  widthStyle,
  type GroupCell,
  type Pin,
  type Placed,
} from "./layout.js";
import { sameSizes, unmeasured, type Sizes } from "./measure.js";
import { ColumnRoster } from "./roster.svelte.js";

// What a table shows of its columns, for the parts that draw them: the head, the body and the
// foot each ask here where a cell of a column stands.

export class TableView<Row> {
  readonly roster = new ColumnRoster<Row>();
  #sizes = $state.raw<Sizes>(unmeasured);

  // What was measured, and until then what the column declares.
  #widthOf = (column: Placed): string | number =>
    this.#sizes.widths.get(column.field) ?? column.width ?? 0;

  /** The columns in the order they stand in, on screen and in the markup. */
  readonly columns: ColumnEntry<Row>[] = $derived(arranged(this.roster.columns));
  readonly pins: Map<string, Pin> = $derived(pinsOf(this.columns, this.#widthOf));
  /** The cells of the group row, where the table has one. */
  readonly groups: GroupCell<ColumnEntry<Row>>[] | undefined = $derived(
    hasGroups(this.columns) ? groupCells(this.columns) : undefined,
  );
  /** The summary row is there once a column has a summary. */
  readonly summarized: boolean = $derived(
    this.columns.some((column) => column.summary !== undefined),
  );

  get sizes(): Sizes {
    return this.#sizes;
  }

  /** How many columns a cell spans that spans the table. */
  get span(): number {
    return Math.max(1, this.columns.length);
  }

  /** The room the columns pinned to the start take: what a group's label stays clear of. */
  get pinnedStart(): string {
    return this.#sizes.view === undefined
      ? pinnedRoom("start", this.columns, this.#widthOf)
      : `${String(this.#sizes.start)}px`;
  }

  measured(sizes: Sizes): void {
    if (!sameSizes(sizes, this.#sizes)) this.#sizes = sizes;
  }

  /** The attributes that place a cell of a column: its width, its side and its pin. */
  place(column: ColumnEntry<Row>): Record<string, string | undefined> {
    const pin = this.pins.get(column.field);
    const styles = [
      widthStyle(column.width),
      pin === undefined ? undefined : `inset-inline-${pin.side}: ${pin.offset}`,
    ].filter((style) => style !== undefined);
    return {
      "data-column": column.field,
      "data-align": column.align,
      "data-pin": pin?.side,
      "data-pin-edge": pin?.edge === true ? "" : undefined,
      "data-pin-lead": pin?.lead === true ? "" : undefined,
      "data-clip": column.width === undefined ? undefined : "",
      style: styles.length === 0 ? undefined : styles.join("; "),
    };
  }
}
