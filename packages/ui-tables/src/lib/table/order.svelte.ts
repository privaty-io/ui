import type { ColumnEntry } from "../column/entry.js";
import type { TableController } from "../controller/controller.svelte.js";
import { pageCountOf, pageForSize, pageOf, pageWithin, rangeOf, sizeOf } from "../data/paging.js";
import { ordered, pressed, sortFieldOf } from "../data/sorting.js";
import type {
  TablePageChangeReason,
  TableProcessing,
  TableSortDirection,
  TableSortTerm,
} from "../data/types.js";
import type { TableProps } from "./types.js";

/** A bindable prop of the table: what it was given, and how it is written. */
export interface Held<Value> {
  get: () => Value | undefined;
  set: (value: Value) => void;
}

export interface OrderOptions<Row> {
  /** Every row the table holds. */
  rows: () => readonly Row[];
  /** Whether the rows are there to be counted: a source that has not loaded has none yet. */
  loaded: () => boolean;
  columns: () => readonly ColumnEntry<Row>[];
  /** The props that are read where they are used. */
  props: () => Pick<
    TableProps<Row>,
    "processing" | "paginated" | "total" | "onsortchange" | "onpagechange" | "onpagesizechange"
  >;
  controller: () => TableController | undefined;
  locale: () => string | undefined;
  sort: Held<readonly TableSortTerm[]>;
  page: Held<number>;
  pageSize: Held<number>;
  /** A sort term that no column answers to, under internal processing. */
  unknown: (field: string) => void;
}

const unsorted: readonly TableSortTerm[] = [];

// A prop that was given wins over the controller, for that prop alone.
function put<Value>(held: Held<Value>, own: ((value: Value) => void) | undefined, value: Value) {
  if (held.get() === undefined && own) own(value);
  else held.set(value);
}

/**
 * The order and the page of a table: where the three pieces of state are held, the rows they
 * leave on screen, and what a press writes.
 */
export class TableOrder<Row> {
  readonly #given: OrderOptions<Row>;

  constructor(given: OrderOptions<Row>) {
    this.#given = given;
  }

  get #internal(): boolean {
    return (
      (this.#given.props().processing ?? "internal") === ("internal" satisfies TableProcessing)
    );
  }

  // Read in a function: the options are not there yet where a field is declared.
  readonly sort: readonly TableSortTerm[] = $derived.by(
    () => this.#given.sort.get() ?? this.#given.controller()?.sort ?? unsorted,
  );
  /** The page as it was asked for, which may be one there is no page for. */
  readonly asked: number | undefined = $derived.by(
    () => this.#given.page.get() ?? this.#given.controller()?.page,
  );
  readonly pageSize: number = $derived.by(() =>
    sizeOf(this.#given.pageSize.get() ?? this.#given.controller()?.pageSize),
  );

  /** Every row, in the order they are shown in: sorted here, or as they were given. */
  readonly all: readonly Row[] = $derived.by(() => {
    const { rows, columns, locale, unknown } = this.#given;
    return this.#internal ? ordered(rows(), this.sort, columns(), locale(), unknown) : rows();
  });

  /** How many rows there are before paging, where that is known. */
  readonly total: number | undefined = $derived.by(() => {
    if (!this.#internal) return this.#given.props().total;
    return this.#given.loaded() ? this.#given.rows().length : undefined;
  });

  readonly pageCount: number = $derived(pageCountOf(this.total, this.pageSize));
  /** The page that is shown. */
  readonly page: number = $derived(pageWithin(this.asked, this.pageCount));

  /** Whether there is a pagination to show: the pages of rows held elsewhere need a total. */
  readonly paged: boolean = $derived.by(
    () => (this.#given.props().paginated ?? false) && (this.#internal || this.total !== undefined),
  );

  /** The rows on screen. */
  readonly shown: readonly Row[] = $derived(
    this.paged && this.#internal ? pageOf(this.all, this.page, this.pageSize) : this.all,
  );

  /** Which rows are on screen, where the total is known and there are any. */
  readonly range: { from: number; to: number; total: number } | undefined = $derived.by(() => {
    const range = rangeOf(this.page, this.pageSize, this.shown.length);
    return range && this.total !== undefined ? { ...range, total: this.total } : undefined;
  });

  /**
   * Where the rows stand among all there are, for a table that holds one page of them: the
   * place of the first row on screen and how many rows there are in all, with the rows of
   * the head and of the foot counted in, as a browser counts them.
   */
  places(head: number, foot: number): { first: number; count: number } | undefined {
    if (!this.paged || this.total === undefined) return undefined;
    return { first: head + (this.page - 1) * this.pageSize + 1, count: head + this.total + foot };
  }

  /** A press on a column's header. The direction the column has after it. */
  press(column: ColumnEntry<Row>): TableSortDirection | null {
    const { sort, ...detail } = pressed(this.sort, sortFieldOf(column));
    const controller = this.#given.controller();
    put(this.#given.sort, controller && ((next) => (controller.sort = next)), sort);
    this.#given.props().onsortchange?.(sort, detail);
    // A new order starts at its first page.
    this.goTo(1, "sort");
    return detail.direction;
  }

  goTo(page: number, reason: TablePageChangeReason): void {
    if (page === (this.asked ?? 1)) return;
    const controller = this.#given.controller();
    put(this.#given.page, controller && ((next) => (controller.page = next)), page);
    this.#given.props().onpagechange?.(page, { reason });
  }

  /** A page size was chosen. The first row that was shown stays on screen. */
  resize(pageSize: number): void {
    const before = this.pageSize;
    if (pageSize === before) return;
    const moved = pageForSize(this.page, before, pageSize);
    const controller = this.#given.controller();
    put(this.#given.pageSize, controller && ((next) => (controller.pageSize = next)), pageSize);
    this.#given.props().onpagesizechange?.(pageSize, {});
    this.goTo(moved, "page-size");
  }

  /** The page that was asked for is gone: the last one there is takes its place. */
  correct(): void {
    if (this.paged && this.total !== undefined && (this.asked ?? 1) > this.pageCount) {
      this.goTo(this.pageCount, "correction");
    }
  }
}
