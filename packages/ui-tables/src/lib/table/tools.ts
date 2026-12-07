import type { Snippet } from "svelte";
import type { TableExpansion } from "./expansion.svelte.js";
import type { TableRemoval } from "./removal.svelte.js";
import type { TableActionsArgs, TableDetailArgs } from "./types.js";

/** What a row of a table is drawn with beside its columns. The getters read the table's props. */
export interface RowTools<Row> {
  /** The table's id, which the ids of what its rows hold start with. */
  readonly id: string;
  readonly expansion: TableExpansion;
  readonly removal: TableRemoval<Row>;
  readonly detail: Snippet<[TableDetailArgs<Row>]> | undefined;
  readonly actions: Snippet<[TableActionsArgs<Row>]> | undefined;
  /** The rows have a Delete action. */
  readonly deletable: boolean;
}
