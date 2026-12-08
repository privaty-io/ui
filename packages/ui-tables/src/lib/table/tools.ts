import type { LabelPlacement } from "@privaty/ui";
import type { SubmitButtonEnabledWhen } from "@privaty/ui-forms";
import type { Snippet } from "svelte";
import type { TableEditor } from "../editor/editor.svelte.js";
import type { TableFormContentArgs } from "../editor/types.js";
import type { TableExpansion } from "./expansion.svelte.js";
import type { TableRemoval } from "./removal.svelte.js";
import type { TableActionsArgs, TableDetailArgs } from "./types.js";

/** What a row of a table is drawn with beside its columns. The getters read the table's props. */
export interface RowTools<Row> {
  /** The table's id, which the ids of what its rows hold start with. */
  readonly id: string;
  readonly expansion: TableExpansion;
  readonly removal: TableRemoval<Row>;
  readonly editor: TableEditor<Row>;
  readonly detail: Snippet<[TableDetailArgs<Row>]> | undefined;
  readonly actions: Snippet<[TableActionsArgs<Row>]> | undefined;
  readonly formContent: Snippet<[TableFormContentArgs<Row>]> | undefined;
  /** The rows have a Delete action. */
  readonly deletable: boolean;
  /** How the controls of an editor show their label. */
  readonly labelPlacement: LabelPlacement;
  /** The gate of an editor's save action. `undefined` is the submit button's own. */
  readonly saveEnabledWhen: SubmitButtonEnabledWhen | undefined;
  /** Says something of the table once, in development. */
  warn: (about: string, message: string) => void;
}
