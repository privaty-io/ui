import type { Key } from "@privaty/ui";
import { createForm, type FormController } from "@privaty/ui-forms";
import type { ColumnEntry } from "../column/entry.js";
import type { TableController } from "../controller/controller.svelte.js";
import type { Held } from "../table/order.svelte.js";
import { rowId, type KeyedRow } from "../table/rows.js";
import type { TableProps } from "../table/types.js";
import { planOf, type EditorPlan } from "./plan.js";
import type { TableEditing, TableEditingChangeReason, TableEditorValues } from "./types.js";

/**
 * One editor that is open: its form, and what it edits. A session is never changed into
 * another: what is drawn of one reads it for as long as it is in the page.
 */
export interface EditorSession<Row> {
  /** Which editor of its table this is: the first is 1, on a server and in the browser. */
  readonly id: number;
  readonly mode: "create" | "edit";
  /** The row that is edited, as it was last seen among the rows. */
  entry: KeyedRow<Row> | undefined;
  /** Where it stood then. */
  place: number;
  readonly form: FormController;
  readonly plan: EditorPlan;
  /** Opened after the table was in the page: its first control takes the focus. */
  readonly fresh: boolean;
  /** Its save succeeded: it ends as soon as the form has settled. */
  saved: boolean;
}

export interface EditorOptions<Row> {
  /** The table's id, which the ids of its forms and its actions start with. */
  id: string;
  editing: Held<TableEditing>;
  controller: () => TableController | undefined;
  /** The rows on screen. */
  rows: () => readonly KeyedRow<Row>[];
  columns: () => readonly ColumnEntry<Row>[];
  loading: () => boolean;
  /** The props, read where they are used. */
  props: () => Pick<
    TableProps<Row>,
    | "editorSchema"
    | "editorForm"
    | "creatable"
    | "editable"
    | "oncreate"
    | "onupdate"
    | "oneditingchange"
  >;
  /** An editor is about to leave the page: the id of the action that opened it. */
  closing: (opener: string) => void;
}

interface Found<Row> {
  entry: KeyedRow<Row>;
  place: number;
}

type Wanted = Exclude<TableEditing, null>;

/**
 * Which editor of a table is open: where `editing` is held, what it asks for, and the session
 * that answers it. One editor is open at a time, and none ends while its save is on its way.
 */
export class TableEditor<Row> {
  readonly #given: EditorOptions<Row>;
  #session = $state.raw<EditorSession<Row> | null>(null);
  #looked = $state(false);
  #count = 0;
  #mounted = false;

  constructor(given: EditorOptions<Row>) {
    this.#given = given;
  }

  /** What `editing` asks for: the prop, and where that was not given, the controller. */
  readonly wanted: TableEditing = $derived.by(() => {
    const held = this.#given.editing.get();
    return held === undefined ? (this.#given.controller()?.editing ?? null) : held;
  });

  /** Rows can be created: there is a way to save one, and `creatable` does not say no. */
  readonly creatable: boolean = $derived.by(() => {
    const { creatable, oncreate, editorForm } = this.#given.props();
    return (oncreate !== undefined || editorForm !== undefined) && creatable !== false;
  });

  readonly editable: boolean = $derived.by(() => {
    const { editable, onupdate, editorForm } = this.#given.props();
    return (onupdate !== undefined || editorForm !== undefined) && editable !== false;
  });

  get session(): EditorSession<Row> | null {
    return this.#session;
  }

  /** The editor of a new row, while that is the one open. */
  get creating(): EditorSession<Row> | undefined {
    const session = this.#session;
    return session?.mode === "create" ? session : undefined;
  }

  /** A save is on its way: nothing ends the session until it has settled. */
  get saving(): boolean {
    return this.#session?.form.submitting ?? false;
  }

  /**
   * An editor is open. Until the table has looked at its rows, which a server does after its
   * root is written, what `editing` asks for is taken for it.
   */
  get open(): boolean {
    return this.#looked ? this.#session !== null : this.wanted !== null;
  }

  /** The editor of this row, while it is the one open. */
  of(entry: KeyedRow<Row>): EditorSession<Row> | undefined {
    const session = this.#session;
    return session?.mode === "edit" && session.entry?.name === entry.name ? session : undefined;
  }

  /**
   * The rows to draw: those on screen, and among them the row of an editor that cannot end
   * yet though its row has left, where it last stood.
   */
  listed(rows: readonly KeyedRow<Row>[]): readonly KeyedRow<Row>[] {
    const kept = this.#session?.entry;
    if (kept === undefined || rows.some((row) => row.name === kept.name)) return rows;
    const at = Math.min(this.#session?.place ?? 0, rows.length);
    return [...rows.slice(0, at), kept, ...rows.slice(at)];
  }

  /** The Add action, or the Edit action of a row. */
  start(editing: Wanted): void {
    this.#write(editing, "start");
    this.sync();
  }

  /** The Cancel action. */
  cancel(): void {
    const session = this.#session;
    if (session) this.#end(session, "cancel");
  }

  /** The form of a session says that its save succeeded. */
  saved(session: EditorSession<Row>): void {
    session.saved = true;
  }

  /**
   * For the moment a table is created, on a server too: opens what `editing` asks for, and
   * writes nothing. Called once the columns are there.
   */
  first(): void {
    if (this.#session === null && this.wanted !== null) this.#open(this.wanted);
    this.#looked = true;
  }

  /** The table is in the page: an editor that opens from now on takes the focus. */
  mounted(): void {
    this.#mounted = true;
  }

  /**
   * Brings the editor in line with what `editing` asks for, and with the rows. For an effect:
   * it reads what decides, and what it writes leaves nothing more to do.
   */
  sync(): void {
    const session = this.#session;
    if (session && this.#keeps(session)) return;
    // Read again: closing an editor may have written it.
    const wanted = this.wanted;
    if (wanted === null || this.#open(wanted)) return;
    // Rows that are on their way may hold the row yet.
    if (!this.#given.loading()) this.#write(null, "unavailable");
  }

  // Whether the open session stays. One that does not is gone by the time this returns.
  #keeps(session: EditorSession<Row>): boolean {
    const found = this.#find(session.entry?.key);
    if (found) Object.assign(session, found);
    if (session.form.submitting) return true;
    const asked = this.#asksFor(session);
    if (session.saved) this.#end(session, asked ? "success" : undefined);
    else if (!asked) this.#end(session);
    else if (session.mode === "edit" && !found && !this.#given.loading()) {
      this.#end(session, "unavailable");
    } else return true;
    return false;
  }

  #asksFor(session: EditorSession<Row>): boolean {
    const wanted = this.wanted;
    if (wanted?.mode !== session.mode) return false;
    return wanted.mode === "create" || wanted.key === session.entry?.key;
  }

  #find(key: Key | undefined): Found<Row> | undefined {
    if (key === undefined) return undefined;
    const rows = this.#given.rows();
    const place = rows.findIndex((row) => row.key === key);
    const entry = rows.at(place);
    return place === -1 || entry === undefined ? undefined : { entry, place };
  }

  #open(wanted: Wanted): boolean {
    if (wanted.mode === "create") {
      if (this.creatable) this.#session = this.#make();
      return this.creatable;
    }
    const found = this.editable ? this.#find(wanted.key) : undefined;
    if (found) this.#session = this.#make(found);
    return found !== undefined;
  }

  #make(found?: Found<Row>): EditorSession<Row> {
    const { editorForm, editorSchema } = this.#given.props();
    const plan = planOf(this.#given.columns(), found?.entry);
    this.#count += 1;
    const id = this.#count;
    let form: FormController;
    if (editorForm) {
      form = editorForm(found?.entry.row);
      // A form that was used before starts clean, from this row's values.
      form.reset(plan.values);
    } else {
      form = createForm<TableEditorValues>({
        id: `${this.#given.id}-editor-${String(id)}`,
        initialValues: plan.values,
        schema: editorSchema,
        submit: (values) => this.#save(session, values),
      });
    }
    const session: EditorSession<Row> = {
      id,
      mode: found ? "edit" : "create",
      entry: found?.entry,
      place: found?.place ?? 0,
      form,
      plan,
      fresh: this.#mounted,
      saved: false,
    };
    return session;
  }

  // The page's own function: what it throws or rejects with is the form's to read.
  #save(session: EditorSession<Row>, values: TableEditorValues): unknown {
    const { oncreate, onupdate } = this.#given.props();
    const { entry } = session;
    if (entry === undefined) return oncreate?.(values);
    return entry.key === undefined
      ? undefined
      : onupdate?.(values, { row: entry.row, key: entry.key });
  }

  // With a reason the table writes `editing`; without one something else has, already.
  #end(session: EditorSession<Row>, reason?: TableEditingChangeReason): void {
    const { id } = this.#given;
    this.#given.closing(session.entry ? `${rowId(id, session.entry.name)}-edit` : `${id}-add`);
    this.#session = null;
    if (reason !== undefined) this.#write(null, reason);
  }

  #write(editing: TableEditing, reason: TableEditingChangeReason): void {
    const { editing: held, controller } = this.#given;
    const own = controller();
    // A prop that was given wins over the controller, for that prop alone.
    if (held.get() === undefined && own) own.editing = editing;
    else held.set(editing);
    this.#given.props().oneditingchange?.(editing, { reason });
  }
}
