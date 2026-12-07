import type { Key } from "@privaty/ui";
import type { FormController } from "@privaty/ui-forms";
import { untrack } from "svelte";
import { sizeOf, usualPageSize } from "../data/paging.js";
import type { TableSortTerm } from "../data/types.js";
import type { TableEditing } from "../editor/types.js";
import { attach, type Attached, type TableLink } from "./link.js";

export interface TableControllerState {
  sort?: readonly TableSortTerm[];
  page?: number;
  pageSize?: number;
  expanded?: Key[];
}

/**
 * The state of one table, held outside it: it is there before the table is and after it has
 * gone, and other code can read and write it. Pass it to a `Table` as `controller`.
 *
 * Create it in a component's script, never in a module: a module's state is shared by every
 * request on a server.
 */
export class TableController {
  /** The order. The table writes a new list and never changes this one. */
  sort: readonly TableSortTerm[] = $state.raw([]);
  /** The current page, counted from 1. */
  page = $state(1);
  /** Rows per page. */
  pageSize = $state(usualPageSize);
  /** The keys of the rows whose detail is open. The table writes a new list. */
  expanded: Key[] = $state.raw([]);
  /** The open editor, or `null`. The table sets it back to `null` where it cannot open it. */
  editing: TableEditing = $state.raw(null);
  #table = $state.raw<TableLink | null>(null);
  #wanted: string | undefined;

  constructor(initial: TableControllerState = {}) {
    this.sort = initial.sort ?? [];
    this.page = initial.page ?? 1;
    this.pageSize = sizeOf(initial.pageSize);
    this.expanded = initial.expanded ?? [];
  }

  /** True while a table is rendered with this controller. */
  get attached(): boolean {
    return this.#table !== null;
  }

  /** The form of the editor that is open, or `null`. */
  get form(): FormController | null {
    return this.#table?.form() ?? null;
  }

  /** Opens the editor of a new row. */
  startCreate(): void {
    this.editing = { mode: "create" };
  }

  /** Opens the editor of the row with that key. */
  startEdit(key: Key): void {
    this.editing = { mode: "edit", key };
  }

  /** Closes the editor. While its save is on its way it stays until that has settled. */
  closeEditor(): void {
    this.editing = null;
  }

  /**
   * Scrolls the table sideways so that the column stands first among those that scroll. Asked
   * before a table is there, the table starts at the column. An unknown field is ignored.
   */
  scrollToColumn(field: string, options: { behavior?: ScrollBehavior } = {}): void {
    const table = untrack(() => this.#table);
    if (table) table.reveal(field, options.behavior ?? "instant");
    else this.#wanted = field;
  }

  /** For `Table`. `undefined` where another table has the controller already. */
  [attach](table: TableLink): Attached | undefined {
    if (untrack(() => this.#table) !== null) return undefined;
    this.#table = table;
    const wanted = this.#wanted;
    this.#wanted = undefined;
    return {
      wanted,
      release: () => {
        if (untrack(() => this.#table) === table) this.#table = null;
      },
    };
  }
}
