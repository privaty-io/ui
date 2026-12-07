import { SvelteSet } from "svelte/reactivity";
import type { TableLabels } from "../config.js";
import type { KeyedRow } from "./rows.js";
import type { TableDeleteConfirmation, TableProps } from "./types.js";

export interface RemovalOptions<Row> {
  /** The props, read where they are used. */
  props: () => Pick<TableProps<Row>, "ondelete" | "confirmDelete">;
  labels: () => TableLabels;
}

interface Asked<Row> {
  readonly entry: KeyedRow<Row>;
  /** The action that was pressed, which has the focus back when the question is answered. */
  readonly opener: HTMLElement;
}

/**
 * Deleting a row: the question that is asked first, the rows whose delete is on its way, and
 * the call of the page's `ondelete`. The table removes no row itself.
 */
export class TableRemoval<Row> {
  readonly #given: RemovalOptions<Row>;
  readonly #flying = new SvelteSet<string>();
  #asked = $state.raw<Asked<Row> | null>(null);
  /** The question is on screen. The dialog writes it as it closes. */
  open = $state(false);

  constructor(given: RemovalOptions<Row>) {
    this.#given = given;
  }

  /** The delete of this row is on its way, by the row's name. */
  busy(name: string): boolean {
    return this.#flying.has(name);
  }

  /** What was pressed to ask. It is there for as long as its row is. */
  get opener(): HTMLElement | null {
    return this.#asked?.opener ?? null;
  }

  /**
   * What the question says: the table's labels, and in their place what the page gave for
   * every row or for this one. It stays as it is while the dialog leaves.
   */
  readonly question: Required<Omit<TableDeleteConfirmation, "confirmPhrase">> &
    Pick<TableDeleteConfirmation, "confirmPhrase"> = $derived.by(() => {
    const labels = this.#given.labels();
    const { confirmDelete } = this.#given.props();
    const asked = this.#asked;
    const given =
      typeof confirmDelete === "function" ? asked && confirmDelete(asked.entry.row) : confirmDelete;
    const own = typeof given === "object" && given !== null ? given : {};
    return {
      title: own.title ?? labels.deleteTitle,
      description: own.description ?? labels.deleteDescription,
      confirmLabel: own.confirmLabel ?? labels.delete,
      confirmPhrase: own.confirmPhrase,
    };
  });

  /** A press on a row's Delete action. A second one while the first is on its way is ignored. */
  press(entry: KeyedRow<Row>, opener: HTMLElement): void {
    if (this.#given.props().confirmDelete === false) {
      void this.#run(entry);
      return;
    }
    // Safari focuses nothing for a press on a button, and the dialog returns the focus to
    // what had it.
    opener.focus({ preventScroll: true });
    this.#asked = { entry, opener };
    this.open = true;
  }

  /** The question was confirmed. The dialog is busy until this settles. */
  confirm(): Promise<void> {
    const asked = this.#asked;
    return asked ? this.#run(asked.entry) : Promise.resolve();
  }

  // What the page's handler throws or rejects with is the page's: nothing is caught here.
  async #run(entry: KeyedRow<Row>): Promise<void> {
    const result = this.#given.props().ondelete?.(entry.row);
    if (!(result instanceof Promise)) return;
    this.#flying.add(entry.name);
    try {
      await result;
    } finally {
      this.#flying.delete(entry.name);
    }
  }
}
