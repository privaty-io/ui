import type { TableRowsSource } from "../data/types.js";

/** A rows source a test drives. */
export interface FakeRowsSource<Row> extends TableRowsSource<Row> {
  /** A load begins: `loading` is true until `finish`. */
  start: () => void;
  /** The load ends, with the rows it brought. Without any, the rows that were there stay. */
  finish: (rows?: readonly Row[]) => void;
  /** Sets the rows with no load. `undefined` is a source that has yet to load. */
  set: (rows: readonly Row[] | undefined) => void;
}

/**
 * A rows source for a test of a table, or of a page with one. Given rows, it has loaded them.
 * Given none, its first load is on its way: `current` is `undefined` and `loading` is true, as
 * a source is that was just made.
 */
export function fakeRowsSource<Row>(rows?: readonly Row[]): FakeRowsSource<Row> {
  let current = $state.raw(rows);
  let loading = $state(rows === undefined);
  return {
    get current() {
      return current;
    },
    get loading() {
      return loading;
    },
    start() {
      loading = true;
    },
    finish(brought) {
      if (brought !== undefined) current = brought;
      loading = false;
    },
    set(next) {
      current = next;
    },
  };
}
