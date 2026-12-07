import type { FieldMarker, PartialUiConfig } from "@privaty/ui";
import type { ColumnProps } from "../column/types.js";
import type { TableController } from "../controller/controller.svelte.js";
import type { TableProps } from "../table/types.js";
import type { TableEditing } from "./types.js";

// The page the tests of editing render: a table of items, with a control in each column that
// is edited.

export interface Item {
  id: number;
  name: string;
  price: number | null;
  active: boolean;
  tags: string[];
  from: string | null;
  to: string | null;
  /** A value for each month, which the page edits as one list. */
  months: Record<string, number>;
}

/** Which control a column is edited with, each wired by the method that is for it. */
export type Control = "text" | "number" | "checked" | "list" | "range";

export type EditorColumn = Omit<ColumnProps<Item>, "cell" | "summary" | "editor"> & {
  control?: Control;
};

export interface EditorPage extends Omit<
  TableProps<Item>,
  "children" | "rows" | "detail" | "actions" | "formContent" | "empty" | "controller"
> {
  rows: Item[];
  columns?: readonly EditorColumn[];
  controller?: TableController;
  /** `"plain"` passes `editing` as a value and does not bind it, `"none"` leaves it out. */
  held?: "bound" | "plain" | "none";
  /** Rows have a detail. */
  detailed?: boolean;
  /** A `formContent` snippet with a hidden input, `source`, and the mode as its value. */
  content?: boolean;
  /** A `Fieldset` around the table that sets this marker policy. */
  marker?: FieldMarker;
  /** Classes of the box around the table. */
  box?: string;
  /** A config around the table, read once: its labels and its icons. */
  config?: PartialUiConfig;
}

export const items: Item[] = [
  {
    id: 1,
    name: "Anvil",
    price: 40,
    active: true,
    tags: ["heavy"],
    from: "2027-01-01",
    to: "2027-03-31",
    months: { jan: 3, feb: 5 },
  },
  {
    id: 2,
    name: "Bellows",
    price: null,
    active: false,
    tags: [],
    from: null,
    to: null,
    months: { jan: 0, feb: 1 },
  },
  {
    id: 3,
    name: "Chisel",
    price: 12,
    active: true,
    tags: ["sharp", "small"],
    from: null,
    to: null,
    months: { jan: 7, feb: 7 },
  },
];

/** A name, a price and a switch: the three that every test of opening and saving needs. */
export const basic: EditorColumn[] = [
  { field: "name", label: "Name", rowHeader: true, required: true, control: "text" },
  { field: "price", label: "Price", align: "end", control: "number" },
  { field: "active", label: "Active", createValue: true, control: "checked" },
  { field: "id", label: "Id" },
];

/** One column for each wiring method, a range and two entries of a list among them. */
export const every: EditorColumn[] = [
  { field: "name", label: "Name", required: true, createValue: "", control: "text" },
  { field: "price", label: "Price", control: "number" },
  { field: "active", label: "Active", createValue: false, control: "checked" },
  { field: "tags", label: "Tags", createValue: ["new"], control: "list" },
  {
    field: "period",
    label: "Period",
    accessor: (row) => ({ start: row.from, end: row.to }),
    format: (value) => JSON.stringify(value),
    createValue: { start: "2027-05-01", end: "2027-05-31" },
    editField: "from",
    editEndField: "to",
    control: "range",
  },
  {
    field: "jan",
    label: "January",
    accessor: (row) => row.months.jan,
    createValue: 0,
    editorGroup: { field: "months", key: "jan" },
    control: "number",
  },
  {
    field: "feb",
    label: "February",
    accessor: (row) => row.months.feb,
    createValue: 0,
    editorGroup: { field: "months", key: "feb" },
    control: "number",
  },
];

export type Created = NonNullable<EditorPage["oncreate"]>;
export type Updated = NonNullable<EditorPage["onupdate"]>;
export type Changed = NonNullable<EditorPage["oneditingchange"]>;
export type Made = NonNullable<EditorPage["editorForm"]>;

/** What the page holds of `editing`, as it wrote it on its box. */
export function editingOf(root: ParentNode = document): TableEditing {
  const { editing } = root.querySelector<HTMLElement>('[data-test="box"]')?.dataset ?? {};
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- what the page wrote there
  return JSON.parse(editing ?? "null") as TableEditing;
}

/** A way to answer later: what a save returns while the test decides how it ends. */
export function later(): {
  promise: Promise<void>;
  resolve: () => void;
  reject: (why: unknown) => void;
} {
  const ends: { resolve?: () => void; reject?: (why: unknown) => void } = {};
  const promise = new Promise<void>((done, fail) => {
    ends.resolve = done;
    ends.reject = fail;
  });
  return {
    promise,
    resolve: () => ends.resolve?.(),
    reject: (why) => ends.reject?.(why),
  };
}

type Rules = NonNullable<EditorPage["editorSchema"]>;
type Judged = ReturnType<Rules["~standard"]["validate"]>;

function judge(value: unknown): Awaited<Judged> {
  const { name, price } = value as { name?: unknown; price?: unknown };
  const issues = [
    ...(name === "" || name === undefined ? [{ message: "Give it a name.", path: ["name"] }] : []),
    ...(typeof price === "number" && price > 100 ? [{ message: "Too dear for this list." }] : []),
  ];
  return issues.length > 0 ? { issues } : { value: value as Record<string, unknown> };
}

/** Rules for an editor: a name has to be there, and a price over 100 is refused as a whole. */
export const rules: Rules = {
  "~standard": { version: 1, vendor: "test", validate: judge },
};

/** The same rules, which answer when the test lets them once it has said `slow.held = true`. */
export function slowRules(): { rules: Rules; slow: { held: boolean; release: () => void } } {
  const waiting: (() => void)[] = [];
  const slow = {
    held: false,
    release() {
      slow.held = false;
      for (const answer of waiting.splice(0)) answer();
    },
  };
  const validate = (value: unknown): Judged =>
    slow.held
      ? new Promise((resolve) => {
          waiting.push(() => {
            resolve(judge(value));
          });
        })
      : judge(value);
  return { rules: { "~standard": { version: 1, vendor: "test", validate } }, slow };
}
