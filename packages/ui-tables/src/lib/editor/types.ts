import type { DateRange, Key } from "@privaty/ui";
import type {
  FormCheckedProps,
  FormController,
  FormFieldProps,
  FormListWiringOptions,
  FormRangeProps,
  FormWiringOptions,
} from "@privaty/ui-forms";

/** The open editor of a table: none, the row for a new one, or the row with that key. */
export type TableEditing = null | { mode: "create" } | { mode: "edit"; key: Key };

/**
 * Why the table wrote `editing`: an Add or Edit action, the Cancel action, a save that
 * succeeded, or an editor it could not open or keep (`unavailable`).
 */
export type TableEditingChangeReason = "start" | "cancel" | "success" | "unavailable";

export interface TableEditingChangeDetail {
  reason: TableEditingChangeReason;
}

/** The values of an editor: what each editable column's control holds, by its form path. */
export type TableEditorValues = Record<string, unknown>;

/** What `onupdate` is told of the row beside its new values. */
export interface TableUpdateDetail<Row> {
  row: Row;
  key: Key;
}

/** Folds a column's editor into one list of the form: a column for each entry. */
export interface ColumnEditorGroup {
  /** The path of the list in the form (`"months"`). */
  field: string;
  /** What this column's entry is known by. It is saved with the entry's value. */
  key: string | number;
  /** The name of the member that holds the key. Default `"key"`. */
  keyName?: string;
  /** The name of the member that holds the value. Default `"value"`. */
  valueName?: string;
}

/** What the table adds to the wiring of a control: its column's label, and whether it is required. */
export interface ColumnWiredProps {
  label: string;
  required: boolean;
}

/**
 * Connects a column's control to the form of the editor. Each method gives what the forms
 * wiring method of that name gives for the column's path, and the column's label and
 * `required` with it: spread it onto the control.
 */
export interface ColumnWiring {
  /** For a control that holds a string: text, a choice among strings, a date or a time. */
  field(
    options?: FormWiringOptions<string | null>,
  ): FormFieldProps<string, string | null> & ColumnWiredProps;
  /** For a control that holds a number. */
  number(
    options?: FormWiringOptions<number | null>,
  ): FormFieldProps<number, number | null> & ColumnWiredProps;
  /** For a checkbox or a switch. Its label is hidden where the table's editor labels are. */
  checked(
    options?: FormWiringOptions<boolean>,
  ): FormCheckedProps & ColumnWiredProps & { labelPlacement: "hidden" | undefined };
  /** For a control that holds a list. A list of numbers says so: `{ of: "number" }`. */
  list(
    options?: FormListWiringOptions<string, "string">,
  ): FormFieldProps<string[], string[]> & ColumnWiredProps;
  list(
    options: FormListWiringOptions<number, "number"> & { of: "number" },
  ): FormFieldProps<number[], number[]> & ColumnWiredProps;
  /** For the one control of a range column, which has an `editEndField`. */
  range(options?: FormWiringOptions<DateRange>): FormRangeProps & ColumnWiredProps;
  /** The label and `required` alone, for a control that is wired by hand. */
  readonly props: ColumnWiredProps;
}

export interface ColumnEditorArgs<Row> {
  /** The wiring for this column's field. Spread what one of its methods gives onto the control. */
  wire: ColumnWiring;
  /** The form of the editor, for what goes beyond one field. */
  form: FormController;
  /** The form path this column edits. */
  name: string;
  /** The row that is edited. `undefined` in the editor of a new row. */
  row: Row | undefined;
  mode: "create" | "edit";
}

export interface TableFormContentArgs<Row> {
  form: FormController;
  /** The row that is edited. `undefined` in the editor of a new row. */
  row: Row | undefined;
  mode: "create" | "edit";
}
