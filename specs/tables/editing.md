# Row editing

Status: Built (2026-12-07) · Tier 1.0 · Phase 3 (delete), Phase 4 (create and edit)
· v0: exists, built directly on SvelteKit remote forms

## Purpose

Creating, editing and deleting rows inside a
[`Table`](components/table.md). A create row or an edit row shows a
control in each editable column and saves them together.

The table adds the orchestration: which editor is open, which values it
starts from, where its form lives, what closes it. Everything about the
form itself (values, validation, submission, messages) is the forms
package's: each editor session has one
[`FormController`](../forms/controller.md), and each editable column is
[wired](../forms/wiring.md) to one of its fields.

There are two ways to give a table its saving, and the table does not care
which made the controller:

| Way                             | The page gives                                                      | The controller                                                                                                                             |
| ------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| **Functions** (the simple path) | `oncreate` and `onupdate`: plain async functions that call the API. | Made by the table, with the forms package's [`createForm`](../forms/submission.md).                                                        |
| **A form per session**          | `editorForm`: a function returning a `FormController`.              | Made by the page, with `createForm` or, in a SvelteKit app, with [`remoteForm`](../forms/sveltekit.md) from `@privaty/ui-forms/sveltekit`. |

This package imports only the forms package's main entry. It never imports
`@privaty/ui-forms/sveltekit`, and so has no dependency on SvelteKit; a
controller made there reaches the table through `editorForm`.

Use something else when:

| Need                                                    | Use                                                                                          |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| A form with more fields than the table has columns      | A [`Dialog`](../core/components/dialog.md) or a page with a `Form`, opened from a row action |
| Changing one value per row with no save step (a switch) | A control in the column's `cell` snippet, saving from its callback                           |
| Editing many rows at once, spreadsheet style            | Not supported ([scope](README.md#scope))                                                     |

## API

### Types

```ts
type TableEditing = null | { mode: "create" } | { mode: "edit"; key: Key };

type TableEditingChangeReason =
  | "start" // the Add or an Edit action
  | "cancel" // the Cancel action
  | "success" // a save succeeded
  | "unavailable"; // the table could not honour the value, or the row left

/** The values of an editor session: one entry per editable column's field. */
type TableEditorValues = Record<string, unknown>;

/** Passed to a column's `editor` snippet. */
interface ColumnEditorArgs<Row> {
  /** Wiring for this column's field. Spread one of its methods onto the control. */
  wire: ColumnWiring;
  /** The session's form, for anything beyond one field. */
  form: FormController;
  /** The form path this column edits. */
  name: string;
  /** The row being edited; `undefined` in the create editor. */
  row: Row | undefined;
  mode: "create" | "edit";
}

/** What the table adds to the wiring of a control. */
interface ColumnWiredProps {
  label: string;
  required: boolean;
}

interface ColumnWiring {
  /** As the forms wiring methods of the same names, for this column's path. */
  field(
    options?: FormWiringOptions<string | null>,
  ): FormFieldProps<string, string | null> & ColumnWiredProps;
  number(
    options?: FormWiringOptions<number | null>,
  ): FormFieldProps<number, number | null> & ColumnWiredProps;
  checked(
    options?: FormWiringOptions<boolean>,
  ): FormCheckedProps & ColumnWiredProps & { labelPlacement: "hidden" | undefined };
  list(
    options?: FormListWiringOptions<string, "string">,
  ): FormFieldProps<string[], string[]> & ColumnWiredProps;
  list(
    options: FormListWiringOptions<number, "number"> & { of: "number" },
  ): FormFieldProps<number[], number[]> & ColumnWiredProps;
  /** For a range column: wires `editField` and `editEndField` as one range. */
  range(options?: FormWiringOptions<DateRange>): FormRangeProps & ColumnWiredProps;
  /** Only what the table adds: `label` and `required`. */
  readonly props: ColumnWiredProps;
}

/** What `onupdate` is told of the row beside its new values. */
interface TableUpdateDetail<Row> {
  row: Row;
  key: Key;
}

/** Passed to the `formContent` snippet. */
interface TableFormContentArgs<Row> {
  form: FormController;
  row: Row | undefined;
  mode: "create" | "edit";
}

interface TableDeleteConfirmation {
  title?: string;
  description?: string;
  confirmLabel?: string;
  /**
   * Opt-in, for critical deletes. The user must type exactly this phrase
   * before the confirm action becomes available.
   */
  confirmPhrase?: string;
}

/** Tier 1.x. Where an editor is shown. */
type TableEditorLayout = "auto" | "row" | "sheet";
```

Each `wire` method returns what the forms package's
[wiring](../forms/wiring.md#methods) method of the same name returns for
the column's path (`FormWiringOptions` and `FormListWiringOptions` are
that package's types; `DateRange` is core's), plus the two things the
forms wiring leaves to the consumer: the column's `label` and its
`required`. All five of the forms wiring methods are there, so every kind
of core form control can be an editor. `wire.list()` passes its options
through unchanged, so a list of numbers is wired with
`wire.list({ of: "number" })`, as with the forms wiring itself.
`wire.range()` needs a column with a second path
([range editors](components/column.md#range-editors)). The native `form` attribute that ties a control in a cell
to the session's form element is already part of every forms spread. `wire.checked()` adds a third, a `labelPlacement`, only
while the table's editor labels are hidden, for the reason given under
[Labels and required columns](#labels-and-required-columns).

### Props on `Table`

| Prop                   | Type                                                                            | Default                             | Notes                                                                                                                                                      |
| ---------------------- | ------------------------------------------------------------------------------- | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `editing`              | `TableEditing`                                                                  | `null`                              | Bindable. The open editor.                                                                                                                                 |
| `editorSchema`         | a Standard Schema                                                               | —                                   | Checks an editor's values in the browser before saving. Used with `oncreate` and `onupdate`. Optional: without it the API's answer is the only validation. |
| `editorForm`           | `(row: Row \| undefined) => FormController`                                     | —                                   | The other way: supplies the session's form. Called once per session, with the row, or with `undefined` for a new row.                                      |
| `creatable`            | `boolean`                                                                       | `oncreate` or `editorForm` is given | Rows can be created.                                                                                                                                       |
| `editable`             | `boolean`                                                                       | `onupdate` or `editorForm` is given | Rows can be edited.                                                                                                                                        |
| `editorLabelPlacement` | core's `LabelPlacement`                                                         | `"floating"`                        | How editor controls show their label. See [Labels and required columns](#labels-and-required-columns).                                                     |
| `saveEnabledWhen`      | the forms package's `SubmitButtonEnabledWhen`                                   | as `SubmitButton`                   | The gate of the save action ([`SubmitButton`](../forms/components/submit-button.md#the-gate)).                                                             |
| `confirmDelete`        | `boolean \| TableDeleteConfirmation \| ((row: Row) => TableDeleteConfirmation)` | `true`                              | Ask before deleting, and optionally require a typed phrase. See [Deleting](#deleting).                                                                     |

### Handlers on `Table`

Plain functions the page writes. Each may return a promise; the table
waits for it.

| Handler    | Arguments                | Notes                                                                                          |
| ---------- | ------------------------ | ---------------------------------------------------------------------------------------------- |
| `oncreate` | `(values)`               | Saves a new row. Makes rows creatable. Resolving means saved; throwing or rejecting means not. |
| `onupdate` | `(values, { row, key })` | Saves an edited row. Makes rows editable. The same rule.                                       |
| `ondelete` | `(row)`                  | Deletes a row. Makes rows deletable. See [Deleting](#deleting).                                |

`values` is a `TableEditorValues`: the editable columns' fields by their
form paths, with the values the controls hold (a number is a number, a
date an ISO string).

### Callbacks on `Table`

| Callback          | Arguments                                         | Notes                            |
| ----------------- | ------------------------------------------------- | -------------------------------- |
| `oneditingchange` | `(editing, { reason: TableEditingChangeReason })` | After the table wrote `editing`. |

### Snippets on `Table`

| Snippet       | Arguments               | Notes                                                                                                                                                    |
| ------------- | ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `formContent` | `({ form, row, mode })` | Rendered inside the session's form element, in the actions cell. For what a form needs that no column shows, such as the forms package's `HiddenInput`s. |

### Props on `Column`

Listed in full in [`Column`](components/column.md#props): `editor` (the
snippet; its presence makes the column editable), `required`,
`createValue`, `editValue`, `editField`, `editEndField`, `editorGroup`.

## Behavior

### What turns editing on

| The table shows                                   | When                                                          |
| ------------------------------------------------- | ------------------------------------------------------------- |
| An Add action in the header of the actions column | `creatable`: by default, `oncreate` or `editorForm` is given. |
| An Edit action on each row                        | `editable`: by default, `onupdate` or `editorForm` is given.  |
| A Delete action on each row                       | `ondelete` is given.                                          |

- `creatable` and `editable` exist so that a table with `editorForm` can
  offer only one of the two, and so that a page can switch an action off
  (a user without the right) without taking its handler away.
- `creatable` without any way to save a new row, or `editable` without any
  way to save an edit, is a development warning and shows no action.
- `editorForm` together with `oncreate` or `onupdate` is a development
  warning: the form from `editorForm` saves, and the two handlers are not
  called.

A column takes part in an editor when it has an `editor` snippet. Columns
without one keep their normal cell in an edit row and are empty in the
create row.

### Opening an editor

An editor opens when `editing` becomes non-null: through the Add or Edit
action, a bound variable, or the [controller](controller.md).

1. **Can it be honoured?** Create needs `creatable`. Edit needs `editable`
   and a row with that key among the rows shown. If not, nothing opens and
   the table sets `editing` to `null` (`reason: "unavailable"`).
2. **The session's values** are worked out from the columns:

   | Editor | Value of each editable column's field                                         |
   | ------ | ----------------------------------------------------------------------------- |
   | Create | The column's `createValue`; empty without one.                                |
   | Edit   | The column's `editValue(row)`; without one, its accessor's value for the row. |

3. **A session starts** with one `FormController`:

   | Way          | The controller                                                                                                                                                                                                                                                                                                                                                                                                           |
   | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
   | Functions    | The table calls the forms package's [`createForm`](../forms/submission.md) with those values as `initialValues`, `editorSchema` as `schema`, and a `submit` that calls `oncreate(values)` or `onupdate(values, { row, key })`. It passes no `mapError`, so the project's configured `form.mapError` applies: by default the [built-in mapper](../forms/submission.md#the-built-in-mapper) for problem-details responses. |
   | `editorForm` | The table calls `editorForm(row)` (`editorForm(undefined)` for a new row), then seeds the columns' fields with [`form.reset(values)`](../forms/controller.md#actions), so a form that was used before starts clean. Fields the columns do not cover keep the initial values the page created the controller with.                                                                                                        |

4. **The editor row renders.** Create: a row at the top of the body, above
   the first row, whatever the order and the page. Edit: in place of the
   row.
5. **Focus** moves to the first editor control of the row, when the
   editor was opened after the table mounted.

One editor is open at a time per table.

- Setting `editing` to the editor that is already open changes nothing;
  its draft is kept.
- Setting it to another editor ends the open session and drops its draft
  without asking ([TA16](#open-questions)).
- **Not while a save is in flight.** A session whose save has not settled
  cannot be ended ([Saving](#saving)).
- The Add action is disabled while the create editor is open.

### The editor row

- Each editable column's cell renders its `editor` snippet. Other cells
  render as in a display row.
- The row has `data-editing` and the editor-row background, so it stands
  out from the rows around it.
- The detail toggle of an edited row keeps working.
- The actions cell holds the session's form element and three actions:

  | Action | Control                                                                                                                                                                  | Effect                                                                                                        |
  | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------- |
  | Save   | Core [`IconButton`](../core/components/icon-button.md), `type="submit"`, the `check` icon. Named `labels.table.add` in a create row, `labels.table.save` in an edit row. | Starts a [submit attempt](../forms/validation.md#submit-attempt). Gated as below; `loading` while submitting. |
  | Reset  | `IconButton`, `type="reset"`, the `reset` icon, `labels.table.reset`.                                                                                                    | Returns the editors to the values the session started from. Disabled while there is nothing to reset.         |
  | Cancel | `IconButton`, the `close` icon, `labels.table.cancel`.                                                                                                                   | Closes the editor (`reason: "cancel"`).                                                                       |

- **The gate of Save** is the forms `SubmitButton`'s, applied to this
  button: it is disabled while the session's
  [`form.ready`](../forms/controller.md#ready) is false (a submit would
  not be handled yet), and otherwise enabled by `saveEnabledWhen`, by
  default when the form is dirty and valid.
- **`valid` is about the browser's rules only.** What the API answered
  does not count: after a rejected save the action stays enabled, so the
  row can be corrected and sent again
  ([server issues](../forms/validation.md#server-issues)). Without
  `editorSchema` the form is always `valid`, and the default gate means
  "something was changed".
- `Enter` in a typed-entry control saves, as in any form, and does
  nothing while Save is disabled.
- **An editor that waits** (a select whose options are still loading)
  says so itself, as core's choosers do with `loading`. It holds back
  nothing: the row, the other editors and the table are there. An `editor`
  snippet that awaits is not part of 1.0
  ([Decisions](#decisions)).
- A column added while a session is open has no field in that session and
  shows its normal cell until the next session.

### The form element

A `<form>` cannot be the parent of table rows or cells, so the session's
[`Form`](../forms/components/form.md) is rendered **inside the actions
cell** of the editor row. It contains the three actions and the
`formContent` snippet. The editor controls in the other cells belong to it
through the native `form` attribute, which the forms wiring supplies and
core's controls pass to the element that submits
([field engine](../core/engines/field.md#form-participation)).

What follows from that:

- The table's markup is the same whether or not an editor is open.
  Opening, switching and closing an editor adds and removes one row and
  never remounts the table, so scroll position, expanded rows and focus
  elsewhere are untouched.
- Forms never nest. A table inside another table's row detail can have
  its own editor open at the same time as its parent.
- Submission, validation, reset and `Enter` behave as for controls inside
  the form: the forms package supports controls associated with a form
  from outside its element
  ([wiring](../forms/wiring.md#controls-outside-the-forms-element)).
- The form's own context does not reach those controls, so the table sets
  what they need itself: the label placement, through core's
  `setFieldContext` ([below](#labels-and-required-columns)).

**Values that no column shows.**

| Way          | How                                                                                                                                                                                                                                                                                           |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Functions    | The handler adds them: `onupdate={(values, { row }) => api.update(row.id, { ...values, version: row.version })}`. The row and its key arrive with every call, so no id field is needed.                                                                                                       |
| `editorForm` | They are part of the form the page made. With `createForm`: entries of its `initialValues`. With a remote form, which sends what is in its element: the forms package's [`HiddenInput`](../forms/components/hidden-input.md), rendered through `formContent` (the row's id is the usual one). |

The table renders no hidden inputs for the page's values. It renders them
for one thing only, which is its own: the key member of each entry of a
[grouped editor](components/column.md#grouped-editors). No control edits
that value, the page cannot supply it (the table owns the numbering of the
entries), and a remote form sends only what is in its element. So for
every grouped column with an editor the table renders a forms
[`HiddenInput`](../forms/components/hidden-input.md) for the entry's key
path, inside the session's form element, next to `formContent`. It does so
for a controller from either forms entry: with `createForm` a
`HiddenInput` simply sets the value, so one code path serves both.

```svelte
<Table
  rows={products}
  editorForm={(row) => remoteForm(row ? updateProduct.for(row.id) : createProduct)}
>
  {#snippet formContent({ row })}
    {#if row}<HiddenInput name="id" value={row.id} />{/if}
  {/snippet}
  …
</Table>
```

### Labels and required columns

Every editor control needs a name, and a user needs to see which columns
must be filled in.

- **The label** of each editor control is its column's `label`, supplied
  by `wire`. It is always the control's accessible name.
- **Placement.** The table sets the label placement for the controls of
  an editor row through core's
  [`setFieldContext`](../core/engines/field.md#fieldset). The prop takes
  any of core's placements; two of them suit a row:

  | `editorLabelPlacement` | Where the name shows                                                                                         | Row height                                              |
  | ---------------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------- |
  | `"floating"` (default) | Inside each control's box, with the marker ([D11](../README.md#decisions-so-far)), and in the column header. | Taller than a display row: the floating control height. |
  | `"hidden"`             | In the column header only. The control's label is visually hidden.                                           | The same as a display row.                              |

  Floating is the default because of big tables: when a row near the
  bottom is edited, the column headers can be far away or out of sight,
  and each editor has to say what it is. The price is that an editing row
  is taller than the display rows around it, so the rows below move when
  an editor opens and closes. That is accepted. A table that would rather
  keep every row the same height sets `"hidden"`.

  `"top"`, `"start"` and `"end"` work as core defines them and make the
  row taller or wider; they are there for completeness, not recommended.
  A control can still set its own `labelPlacement`. Controls without a
  box fall back as the
  [conventions](../conventions.md#label-placement) say.

- **Checkboxes and switches.** Inline controls do not take an ambient
  label placement: core gives them their label beside the box whatever
  surrounds them ([field engine](../core/engines/field.md#label-placement)).
  With floating labels that is what is wanted: a checkbox editor shows its
  name beside the box, as the other editors show theirs inside, and
  `wire.checked()` adds nothing. With `editorLabelPlacement="hidden"` a
  checkbox would be the one editor that still shows its name, so there
  `wire.checked()` supplies `labelPlacement="hidden"` itself.
- **Required.** A column with `required` passes `required` to its control
  (through `wire`), and its **header shows the required marker**. The
  header marker is shown when the table can create or edit and the column
  has an `editor`, whether or not an editor is open, so the header does
  not shift when one opens.
- **Which policy.** The table reads the marker policy in effect around it
  with core's [`getFieldContext`](../core/engines/field.md#fieldset), so a
  `Fieldset` or a form around the table that sets a policy is respected.
  The header marks required columns under both the `required` and the
  `optional` policy, and nothing under `none`. A header has no room for
  "(optional)".
- **What assistive technology gets.** The marker glyph in the header is
  hidden from assistive technology, as it is on a field, and the header
  cell carries core's `labels.field.requiredText` ("required") as visually
  hidden text after the column's label. A column header is not a form
  control and cannot carry `aria-required`; each editor control does.
- **The header marker stays whatever the placement.** With floating
  labels each field also shows its own marker in its box, following the
  ambient policy as in any form. The two serve different moments: the
  header says which columns are required while reading the table, before
  an editor is open; the field says it in the row being edited.
- The table sets no `size`: editor controls take their size from the
  table's [density](components/table.md#density).

### Validation messages

- A field's messages show under its control, in the cell, when the forms
  [validation model](../forms/validation.md) makes them visible. The row
  grows to fit them.
- Messages that belong to no field show in a forms
  [`FormError`](../forms/components/form-error.md), in a row directly
  under the editor row that spans the table and stays within the visible
  width.
- After a blocked or rejected save, focus moves to the first editor with
  a message, which the table scrolls into view clear of pinned columns.

### Saving

1. The save action, or `Enter`, starts a submit attempt on the session's
   form. While it is in flight the editors are read-only and the save
   action is loading. **The session cannot be ended until the save has
   settled**: the editor row and its `Form` stay mounted, Reset and Cancel
   are disabled, the Add action and the other rows' Edit actions are
   disabled, and a change of `editing` from outside (a bound variable, the
   controller) is held and applied when the save settles.
2. **Saved** (the handler resolved, or the page's form reported success):
   if the session is still the open editor, the table closes it
   (`reason: "success"`).
3. **Not saved.** The editor stays open. What came back is the forms
   package's to read: for the simple path, the rejection goes through the
   [error mapping](../forms/submission.md#server-issues); a remote form
   brings its own issues. Either way, issues that name a field show at
   that field and anything else shows in `FormError`. The table adds
   nothing to that.

- **The API is the judge.** Without `editorSchema` nothing is checked in
  the browser, and that is a complete setup: the API validates, and its
  field errors come back to the fields. `editorSchema` adds instant
  feedback before the request; it does not replace the API's answer.
- **The table does not reload rows.** The handler is the page's own
  function, so what follows a save is written there: await the API call,
  then reload or patch the rows. The session counts as submitting until
  the returned promise settles, so a handler that also awaits the reload
  keeps the editor up until the fresh rows are there, and the row never
  flashes its old values.
- **Why a saving session cannot be ended.** Ending it would unmount its
  form with the request still in flight. The forms package then detaches
  the submission
  ([a submission that outlives its form](../forms/validation.md#a-submission-that-outlives-its-form)):
  its answer is applied to nothing, so a rejected save would lose its
  field errors and the user would never see them, and with a controller
  the page reuses (`editorForm`) a late answer could meet the next
  session. Holding the session open for the length of one request avoids
  all of it.
- A held change of `editing` is applied after the save: after a success
  the session has closed and the requested editor opens; after a failure
  the requested editor replaces the failed one and drops its draft, as
  any switch does.
- Focus after closing returns to the row's Edit action, or to the Add
  action for a create session. If the row is gone, focus goes to the
  table's scrolling region.

### When the row leaves

If the row being edited is no longer among the rows shown (deleted
elsewhere, filtered out, another page), the editor closes
(`reason: "unavailable"`) and its draft is dropped. While its save is in
flight the editor stays until the save settles, also when a reload inside
the handler has already taken the row away: a save that then fails still
has a row to show its messages in, and the editor closes right after.

While rows are reloading, the editor row is inert under the
[loading overlay](data.md#loading) and its draft is kept.

### Deleting

`ondelete` adds a Delete action to each display row: an `IconButton` with
the `delete` icon and the critical tone.

- **With confirmation** (`confirmDelete`, the default): the action opens
  core's [`ConfirmDialog`](../core/components/confirm-dialog.md), tone
  `critical`, titled `labels.table.deleteTitle`, described by
  `labels.table.deleteDescription` ("This cannot be undone."), with
  `labels.table.delete` as the confirm action. The description is passed
  by default because the dialog asks for one on a critical confirmation: a
  destructive question should say what is at stake. An object given as
  `confirmDelete` supplies the texts for every row; a function supplies
  them for the row, so the question can name what is deleted. Confirming
  calls `ondelete(row)`; the dialog stays open and busy until a returned
  promise settles, as the dialog specifies.
- **Typing to confirm**, for critical deletes. Opt-in: when the
  confirmation carries a `confirmPhrase`, it is passed to the dialog's
  `confirmPhrase`, and the user must type exactly that phrase before the
  confirm action becomes available. The dialog owns the text field, its
  instruction and the comparison; the table only passes the phrase.

  | Given                                                    | The phrase to type                      |
  | -------------------------------------------------------- | --------------------------------------- |
  | `confirmDelete={{ confirmPhrase: "delete" }}`            | The same word for every row.            |
  | `confirmDelete={(row) => ({ confirmPhrase: row.name })}` | Something of the row, such as its name. |
  | `true`, or a confirmation without `confirmPhrase`        | None: one press on the confirm action.  |

  An empty `confirmPhrase` is treated as none.

- **Without** (`confirmDelete={false}`): the action calls `ondelete(row)`
  directly and is loading until a returned promise settles.
- While a row's delete is in flight, its Delete action is busy, and a
  second activation is ignored.
- Reporting a failed delete is the handler's job. The table catches
  nothing and shows nothing.
- The table does not remove the row. It disappears when the rows are
  reloaded without it.
- The Delete action takes the focus as it is pressed, so the dialog has
  something to give it back to: Safari focuses nothing for a press on a
  button.
- Focus after a confirmed delete is on the table's scrolling region when
  the row is gone, and on the Delete action when it is still there.

### Custom row actions

The `actions` snippet of [`Table`](components/table.md#snippets) replaces
the content of a display row's actions cell and receives the built-in
actions as a snippet to place among its own. Editor rows always show
Save, Reset and Cancel.

### Small screens and touch

Editing stays inline in 1.0. The table scrolls sideways; moving focus
between editors scrolls each into view clear of the pinned columns. The
actions cell of the editor row stays pinned to the end at every width, so
Save and Cancel stay reachable; in a compact container the table releases
its pinned data columns while an editor is open, to leave room for the
editors to scroll past ([small screens](components/table.md#small-screens)).
Popups of the editor controls become sheets as core specifies.

### Later: editing in a sheet

Tier 1.x. On a compact viewport an editor opens as a core
[`Sheet`](../core/components/sheet.md) instead of a row: the same
session, the same `editor` snippets, stacked as an ordinary form with
labels on top, Save and Cancel in the sheet's footer. A prop
`editorLayout` (`TableEditorLayout`: `"auto" | "row" | "sheet"`) chooses,
with `"auto"` giving a sheet on a compact viewport as the
[presentation engine](../core/engines/presentation.md) defines one. It is
not core's `presentation` prop, whose values are for anchored popups.
Nothing in the session model changes; the `editor` snippets must already
work with any label placement, which the field context guarantees.

### Server rendering

A table whose `editing` is non-null at server render renders the editor
row, with the session's starting values. Opening an editor from an action
happens only on the client.

A session made with `createForm` can only be saved by script, so in a
server-rendered editor row Save is disabled until the row's form has
mounted in the browser (`form.ready`); a remote form is ready from the
start.

## To verify when building

- That submission, validation, reset and `Enter` cover controls
  associated through the `form` attribute, for every kind of core control
  and for a controller from either forms entry.
- That `Enter` in an associated text control submits when the form's
  submit button sits in another cell.
- That closing an editor never evaluates editor markup against a session
  that is gone. v0 crashed on this: guards in markup do not protect
  expressions that re-run in the same update as the teardown. v0's fix
  was a session object that is replaced, never cleared.
- That a change of `editing` made during a save is held and applied once
  the save settles, for a bound variable and for the controller, and that
  nothing can end a saving session.
- That an `editor` snippet which awaits does not suspend the table.
  _Not built: an editor that awaits is not part of 1.0._
- That `wire` methods are cheap to call in markup and do not remount the
  control's attachment on every render.

## Decisions

- **Plain functions are the simple path** (decided 2026-12-01; [D26](../README.md#decisions-so-far)). The projects this is built for call their API directly from the browser, and
  the API is the master of validation. So a table needs nothing more than
  "here is how to save": `oncreate`, `onupdate`, `ondelete`. v0 took
  SvelteKit remote forms and schemas; the first v1 draft took functions
  returning a form per action.
- **`editorForm` is the one alternative, and the table does not care who
  made the controller.** A SvelteKit app that wants server-judged field
  errors through a remote form returns `remoteForm(…)` for the row; a page
  that needs its own schema per mode, its own error mapping or extra
  values returns its own `createForm(…)`. The table sees a
  `FormController` either way and imports only the forms package's main
  entry.
- **No `onsuccess` and no `onfailure`.** They existed because the table
  submitted forms the page could not see into. A handler is the page's own
  function: what happens after a save, and what a failure means, are
  written there.
- **No `idField` and no `hiddenValues`.** Both carried values into a
  submission made of form fields. A handler receives the row and its key
  as arguments, and a page that makes its own form puts such values into
  it. `formContent` is the place for what a form needs inside its
  element: a remote form sends only what is in the document, so the row's
  id travels as a `HiddenInput` there.
- **The table renders hidden inputs for grouped entries' keys, and for
  nothing else.** They are the one value of a session that belongs to the
  table: it numbers the entries, so only it knows which key goes with
  which index. Without them a remote form would save the values of a
  grouped editor and lose which month each belongs to.
- **A saving session cannot be ended.** The alternative, letting the user
  switch away and dealing with a late answer, needs rules for an answer
  that arrives for a form that is gone, and still loses a rejected save's
  field errors. One request is a short time to wait.
- **`creatable` and `editable` default from what is given.** Actions still
  appear by presence, as in v0, and the two booleans cover the cases
  presence cannot: one function for both modes, and switching an action
  off without removing the code behind it.
- **`editorSchema` is optional and one schema.** Validation in the browser
  is a convenience on top of the API's. A table whose create and edit
  payloads differ uses `editorForm`.
- **One wiring object per column, `wire`.** The column already knows the
  path, the label and whether it is required, so the editor snippet
  spreads one thing. v0 passed a field object typed as the intersection
  of every input's needs.
- **The form element lives in the actions cell.** v0 wrapped the whole
  table in the form, which forced a remount of the table on every editor
  switch, code to carry scroll position across it, and a rule against
  editors in nested tables. All three are gone.
- **Floating labels by default, and a marker in the header too.**
  Decided 2026-12-01 (D20; was open question TA1). On a big table
  the header is far from a row edited near the bottom, and it is hard to
  tell which field is which; a floating label puts the name and the
  required marker in the cell (D11). The first draft had hidden labels as
  the default, to keep editor rows the height of display rows as v0 did.
  That height is given up; `editorLabelPlacement="hidden"` brings it
  back for a table that prefers it.
- **The header marker does not depend on an editor being open.** A marker
  that appears on opening would shift header text, and knowing what is
  required before pressing Add is useful.
- **The marker shows in the header and, with floating labels, in the
  field.** They answer the same question at different moments, so neither
  replaces the other.
- **`wire.checked()` hides the label only under hidden placement.** Core
  deliberately keeps a checkbox's label beside it whatever the surrounding
  placement is. That is right with floating labels and wrong when every
  other editor's label is hidden.
- **Delete asks first.** New in v1, and confirmed 2026-12-01
  (D23; was TA5). Deleting a row is rarely undoable, and core now has the
  dialog.
- **Typing a phrase is opt-in, through the same prop.** Most deletes do
  not need it, so it is off unless a `confirmPhrase` is given. It rides on
  `TableDeleteConfirmation` instead of a prop of its own, so one function
  of the row can give the title, the description and the phrase together.
- **Sessions are seeded by the table, from the columns.** One accessor
  serves display, sorting and editing, as in v0; `editValue` exists for
  the column whose control needs another form of the value.
- **Switching editors drops the draft silently.** Kept from v0. A table
  row is a small form; a confirmation on every switch would cost more
  than it saves.

- **Found while building phase 3** (2026-12-07):
  - **Focus after a delete is the table's to place.** The spec left it to
    the dialog's rule for an opener that is gone, which puts it on the
    page. The row's Delete action is gone with the row, so the table hands
    the focus to its scrolling region.
  - **The action that is busy is Delete alone.** What the `actions`
    snippet draws is the page's, and the table disables none of it.
  - **A delete that fails is the page's to hear of.** A handler's promise
    that rejects reaches the page as an unhandled rejection. The dialog
    stays open, as core's does, and an action without a question is no
    longer busy.

- **Found while building phase 4** (2026-12-07):
  - **An `editor` snippet that awaits is not part of 1.0.** The spec had
    it show a spinner in its cell. Svelte's asynchronous rendering is
    experimental and switched off in this workspace, and a server would
    render what stands in for the editor and never the editor. A control
    whose options load says so itself (`loading` of a chooser), and that
    holds back nothing.
  - **`wire` has the types of the forms wiring.** `wire.field()`,
    `number()`, `checked()`, `list()` and `range()` return what the
    form's methods of the same names return, so each fits the control it
    is for with no cast. The first draft typed them as one loose record.
    Each is made once for a column and reads the column's label and
    `required` as they are now.
  - **The marker in a header is core's `RequiredMarker`**, which core
    gained for it: the glyph and the hidden word, as a field draws them,
    for what says "required" and is no field. It stands in a part of its
    own, `header-label`, beside a label that may clip and inside the
    control of a sortable header.
  - **With hidden labels the row is exactly as tall as the others.** A
    control is as tall as a row's content, so the cells of an editor give
    up their own room above and below (`data-flush`). Left alone, the row
    was 7px taller.
  - **A control without a box stands level with the boxes beside it.**
    The cells of an editor are aligned at the top, so that a message under
    one control moves none of the others. A checkbox is given the height
    of a box to be centered in.
  - **A cell with a control has a least width**,
    `--ui-table-editor-min-width` (8rem). A control asks for no width of
    its own, and in a column without a `width` it was as narrow as the
    column's header. What a control says of itself under its box wraps in
    the cell's width and adds nothing to it.
  - **The header of the actions is as tall as the other headers with the
    Add action in it**, and as tall as a hit target under a finger
    (`data-adds`).
  - **The focus goes back only from inside the editor.** An editor that
    closes while the focus is elsewhere moves nothing. The control that
    has the focus is left before its editor is taken out of the page:
    taken out with the focus in it, Chromium tells it so after what it
    reads has gone, and Svelte warns of that.
  - **Save and Cancel take the focus as they are pressed, where the
    browser gave it to nothing.** Safari focuses nothing for a press on a
    button and takes the focus from the field that had it. The focus was
    on the page by the time the editor closed, and stayed there: the
    simulator found it, with a finger on Save and on Cancel. A submit
    button of the page's own in `formContent` is covered as Save is, by
    the form's `submit`. No test browser does what Safari does, so the
    test leaves the field and presses by script.
  - **Nothing guards a save against a session that is gone.** The first
    version had such guards in the table. A submit whose form element has
    left the page is dropped by the forms package, so an editor that is
    closed while its rules are still asked saves nothing, and the guards
    could not be reached.
  - **What a form says of itself waits for an attempt to save**, as the
    forms package has it. A rule that belongs to no control shows under
    the row once Save was pressed, and goes when the values pass.
  - **A save that fails for a row that has left closes the editor
    (`reason: "unavailable"`).** The row is kept on screen while the save
    is on its way, so the answer has a row to arrive in. After it there is
    no row to edit.
  - **The warnings about the editing props are the browser's.** They come
    from an effect, like the table's other warnings. A server renders what
    it is given and says nothing.
  - **Tried in the playground and on GitHub.** `/table` has three tiles:
    the page's functions, a group of months with hidden labels, and
    SvelteKit's own remote form, whose check runs in the three browsers
    and with a finger at the width of a phone. The simulator presses Edit,
    Save, Add and Cancel with a finger, sorts a table where it stands down
    its rows, and two journeys take the screen readers through an edit and
    an add.
  - **What the readers say of an editor** (VoiceOver with WebKit, NVDA
    with Chromium and with Firefox, on the playground's `/table`). Edit
    is "Edit", a button, with the name of its row, and Add is "Add row".
    A control is heard by its column's name, with "required" where the
    column is, its kind and its value: "Name, edit, required" to NVDA,
    "Name required edit text" to VoiceOver. A save says "Save: Loading",
    and NVDA says "read only" of the field that had the focus, which is
    what the field is for that moment. After a save and after Cancel the
    focus is on the action that opened the editor, and none of them says
    "blank" there.
  - **Heard there, and left alone.** As the focus comes back to Edit
    after a save, NVDA with Firefox says "Add, button": a piece of the
    Add action over the rows. The page is right at that moment (asked in
    `focusin`: the button is "Edit", described by the row's new name),
    and `Tab` away and back says "Edit, button" with the row. NVDA reads
    a button from its copy of the page, which has not caught up with a
    row that was just written. The same shows as a question closes: NVDA
    with Chromium now and then reads the row from the middle of a word
    and stops in the middle of "Delete". Giving the focus later would
    leave it on the page for a moment, which NVDA calls "blank".

## Acceptance checklist

- [x] Add, Edit and Delete actions appear by `creatable`, `editable` and
      `ondelete`, with the defaults from what is given; `creatable` or
      `editable` with no way to save warns and shows nothing.
- [x] With `oncreate` and `onupdate`, saving calls the handler with the
      columns' values (and the row and key for an update); resolving closes
      the editor; rejecting keeps it open with the mapped messages.
- [x] Without `editorSchema`, an invalid value is caught only by the
      handler's rejection, and its field errors show at the fields.
- [x] With `editorForm`, the function is called once per session with the
      row or `undefined`; the columns' fields are seeded; a controller from
      `createForm` and one from `remoteForm` behave the same in the row.
      _With the fakes of the forms package in the tests, and with SvelteKit's own remote form in the playground, in the three browsers._
- [x] `editorForm` together with `oncreate` or `onupdate` warns, and the
      handlers are not called.
- [x] A form reused for the same row starts from the row's values, not
      from an earlier draft.
- [x] `editing` can be bound, set from outside and set through the
      controller, with the same result; an unhonourable value ends at
      `null` with `reason: "unavailable"`.
- [x] Re-setting the open editor keeps its draft; setting another drops
      it.
- [x] While a save is in flight the session cannot be ended: Reset,
      Cancel, Add and the other rows' Edit actions are disabled, and a
      change of `editing` from outside is applied only after the save
      settles.
- [x] The table element is not remounted when an editor opens, switches
      or closes; scroll position and expanded rows are unchanged.
      _The element and the open details are asserted. The scroll position is not: a new editor takes the focus, and the browser scrolls for that._
- [x] Editors in a parent table and in a table inside its row detail can
      be open together, and each saves only its own fields.
- [x] Every kind of core control in an editor cell takes part in the
      session's form: it is saved, reset and shows its messages.
      _One control for each method of `wire` here. Every core control outside its form's element is the forms package's to test, and it does._
- [x] `Enter` in a text editor saves; the gate follows `saveEnabledWhen`
      and `form.ready`; after a rejected save the action is still enabled.
- [x] `formContent` renders inside the session's form element.
- [x] The table renders no hidden input for the page's values. For each
      grouped column with an editor it renders one for the entry's key,
      inside the session's form, and a remote form then submits keys and
      values together.
- [x] A range column's control, wired with `wire.range()`, saves both of
      its fields.
- [x] A handler that awaits a reload keeps the editor row up until it
      settles.
- [x] Editor controls show floating labels by default, with label and
      marker in the control, and the editing row is taller than a display
      row; `editorLabelPlacement="hidden"` keeps the row height.
- [x] A checkbox or switch editor shows its label beside it under
      floating placement and no visible label under hidden placement.
- [x] A required column's header shows the marker when the table can
      edit and the column has an editor, under the `required` and
      `optional` policies and not under `none`, with the policy read from
      the field context around the table.
- [x] The header of a required column is read out with "required"; the
      marker glyph is not. With floating placement the header keeps its
      marker and each field shows its own as well.
      _By the markup, which is what a field has. No screen reader was taken to a header._
- [x] A save that fails after its row has left the rows shown has the
      editor's row to end in, and the editor closes then
      (`reason: "unavailable"`).
- [x] Focus returns to the Edit or Add action after closing, and to the
      scrolling region when the row is gone.
      _On a phone too: the simulator closes an editor with a finger on Save
      and on Cancel, where Safari gives the pressed button no focus._
- [x] The editor closes when its row leaves, and survives a reload that
      keeps the row.
- [x] Delete with confirmation opens the dialog with a title and a
      description, raising no development warning from `ConfirmDialog`,
      calls `ondelete` on confirm and stays busy until it settles; without
      confirmation the action itself is busy.
- [x] A `confirmPhrase`, from an object or from a function of the row,
      keeps the confirm action unavailable until exactly that phrase is
      typed; without one, or with an empty one, no typing is asked for.
- [ ] An editor that awaits shows a spinner in its cell only.
      _Not built, and not part of 1.0: see the Decisions._
- [x] Server-renders an editor row when `editing` is set; hydrates
      without warnings.
      _Hydration against the playground, at `/table?edit=2` and `?edit=new`, in the three browsers._
- [x] The package imports nothing from `@privaty/ui-forms/sveltekit`.
      _Held by the lint's layering rule._

## Open questions

| #    | Question                                                                                                                         | Leaning                                                                                                                                                                  |
| ---- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| TA16 | Should switching or cancelling an editor with unsaved edits ask first?                                                           | No, as in v0. Revisit when the forms package has `UnsavedChanges`.                                                                                                       |
| TA17 | Should `Escape` in an editor row cancel it?                                                                                      | Not in 1.0. Losing a draft to a stray key is worse than pressing Cancel. Possibly later, for a pristine draft only.                                                      |
| TA18 | The values a handler receives are typed loosely (`Record<string, unknown>`), because columns are declared in markup. Acceptable? | Yes. The handler narrows them where it calls the API, whose client is typed. `editorForm` with a typed `createForm` is there for a page that wants the types end to end. |
| TA30 | Should `editable` and `ondelete`'s availability also be decidable per row (a function of the row)?                               | Not in 1.0. Rows a user may not change are rare enough to wait for a real case; the `actions` snippet covers them meanwhile.                                             |
