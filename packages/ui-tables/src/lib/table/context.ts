import { getContext, setContext } from "svelte";
import type { ColumnRoster } from "./roster.svelte.js";

const contextKey = Symbol("privaty-ui.table.columns");

/** For `Table`: where the `Column`s inside it say what they are. */
export function setColumns<Row>(roster: ColumnRoster<Row>): void {
  setContext(contextKey, roster);
}

/**
 * For `Column`: the columns of the table around it, or `undefined` where there is none. A
 * column cannot learn its table's row type, so it names its own.
 */
export function getColumns<Row>(): ColumnRoster<Row> | undefined {
  return getContext<ColumnRoster<Row> | undefined>(contextKey);
}
