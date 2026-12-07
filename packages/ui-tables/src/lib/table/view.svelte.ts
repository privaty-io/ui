import type { ColumnEntry } from "../column/entry.js";
import {
  arranged,
  groupCells,
  hasGroups,
  pinnedRoom,
  pinsOf,
  widthStyle,
  type EdgeRoom,
  type GroupCell,
  type Pin,
  type Placed,
} from "./layout.js";
import { sameSizes, unmeasured, type Sizes } from "./measure.js";
import { ColumnRoster } from "./roster.svelte.js";

/** A column the table adds itself: the detail toggles at the start, the row actions at the end. */
export type Side = "toggle" | "actions";

export interface ViewOptions {
  /** The rows have a detail, and so a toggle before their first cell. */
  toggles: () => boolean;
  /** The rows have actions, after their last cell. */
  acting: () => boolean;
  actionsWidth: () => string | undefined;
}

// As wide as the recipe makes a toggle: a length that is right before anything is measured.
const toggleRoom = "var(--ui-table-toggle-room)";

// What a table shows of its columns, for the parts that draw them: the head, the body and the
// foot each ask here where a cell of a column stands.

export class TableView<Row> {
  readonly roster = new ColumnRoster<Row>();
  readonly #given: ViewOptions;
  #sizes = $state.raw<Sizes>(unmeasured);

  constructor(given: ViewOptions) {
    this.#given = given;
  }

  // What was measured, and until then what the column declares.
  #widthOf = (column: Placed): string | number =>
    this.#sizes.widths.get(column.field) ?? column.width ?? 0;

  /** The columns in the order they stand in, on screen and in the markup. */
  readonly columns: ColumnEntry<Row>[] = $derived(arranged(this.roster.columns));
  readonly toggles: boolean = $derived.by(() => this.#given.toggles());
  readonly acting: boolean = $derived.by(() => this.#given.acting());

  // The columns the table adds stand outside the pinned ones, and those keep clear of them.
  // Actions without a width of their own take no room until they are measured.
  readonly #room: EdgeRoom = $derived.by(() => ({
    start: this.toggles ? [this.#sizes.sides.get("toggle") ?? toggleRoom] : [],
    end: this.acting ? [this.#sizes.sides.get("actions") ?? this.#given.actionsWidth() ?? 0] : [],
  }));

  readonly pins: Map<string, Pin> = $derived(pinsOf(this.columns, this.#widthOf, this.#room));
  /** The cells of the group row, where the table has one. */
  readonly groups: GroupCell<ColumnEntry<Row>>[] | undefined = $derived(
    hasGroups(this.columns) ? groupCells(this.columns) : undefined,
  );
  /** The summary row is there once a column has a summary. */
  readonly summarized: boolean = $derived(
    this.columns.some((column) => column.summary !== undefined),
  );
  /** The column whose cells say what a row is, where there is one. */
  readonly rowHeader: ColumnEntry<Row> | undefined = $derived(
    this.columns.find((column) => column.rowHeader),
  );

  get sizes(): Sizes {
    return this.#sizes;
  }

  /** How many columns a cell spans that spans the table. */
  get span(): number {
    return Math.max(1, this.columns.length) + (this.toggles ? 1 : 0) + (this.acting ? 1 : 0);
  }

  /** The room the columns pinned to the start take: what a group's label stays clear of. */
  get pinnedStart(): string {
    return this.#sizes.view === undefined
      ? pinnedRoom("start", this.columns, this.#widthOf, this.#room)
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

  /**
   * The attributes of a cell in a column the table adds. It draws the boundary toward the
   * columns that scroll where no column is pinned beside it.
   */
  side(which: Side): Record<string, string | undefined> {
    const pin = which === "toggle" ? "start" : "end";
    const lone = !this.columns.some((column) => column.pin === pin);
    return {
      "data-side": which,
      "data-pin-edge": lone ? "" : undefined,
      style: which === "actions" ? widthStyle(this.#given.actionsWidth()) : undefined,
    };
  }
}
