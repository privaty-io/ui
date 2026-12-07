import type { FormController } from "@privaty/ui-forms";

// What a table and its controller say to each other. None of it is the package's surface.

/** The key of the method a table attaches itself with. */
export const attach: unique symbol = Symbol("privaty-ui.table.attach");

/** A table, as the controller that drives it knows it. */
export interface TableLink {
  /** Scrolls the table sideways to a column. */
  reveal: (field: string, behavior: ScrollBehavior) => void;
  /** The form of the editor that is open. */
  form: () => FormController | null;
}

/** What a table gets for attaching itself. */
export interface Attached {
  /** The column that was asked for while no table was there to scroll. */
  wanted: string | undefined;
  release: () => void;
}
