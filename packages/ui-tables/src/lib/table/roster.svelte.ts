import { untrack } from "svelte";
import type { ColumnEntry } from "../column/entry.js";

// The columns of one table, as its `Column` children declared them.

export class ColumnRoster<Row> {
  #declared = $state.raw<ColumnEntry<Row>[]>([]);

  /** Every column that was declared, in the order they are written. */
  get declared(): readonly ColumnEntry<Row>[] {
    return this.#declared;
  }

  /** The columns of the table. Of two with one field the first is the column. */
  get columns(): ColumnEntry<Row>[] {
    const fields = new Set<string>();
    return this.#declared.filter((entry) => {
      const first = !fields.has(entry.field);
      fields.add(entry.field);
      return first;
    });
  }

  /** Adds a column. Returns what takes it out again. */
  add(entry: ColumnEntry<Row>): () => void {
    this.#declared = [...untrack(() => this.#declared), entry];
    return () => {
      this.#declared = untrack(() => this.#declared).filter((other) => other !== entry);
    };
  }

  /**
   * Children are met in the order they are created, so a column that is added later is met
   * last. Where it is written is where its marker stands in the page: `markers` is that order.
   */
  arrange(markers: readonly string[]): void {
    const now = untrack(() => this.#declared);
    const place = (entry: ColumnEntry<Row>): number => {
      const at = markers.indexOf(entry.marker);
      return at === -1 ? markers.length : at;
    };
    const sorted = now.toSorted((a, b) => place(a) - place(b));
    if (sorted.some((entry, index) => entry !== now.at(index))) this.#declared = sorted;
  }
}
