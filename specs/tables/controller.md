# Table controller

Status: Built (2026-12-07) · Tier 1.0 · Phase 2 · v0: `TableController`, which held
the editor state and a pending scroll request

## Purpose

One object that holds a table's state and offers its few imperative
actions. It is optional. A table without one keeps its own state, and
every piece of that state is a bindable prop of
[`Table`](components/table.md).

Use a controller when:

| Need                                                                                   | Why a controller                                             |
| -------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| State that survives the table being unmounted (a table inside a tab or a closed panel) | The controller lives where it was created, not in the table. |
| A toolbar, a page header or another component that acts on the table                   | Pass one object instead of six bindings.                     |
| Scrolling to a column from code                                                        | The one thing that is not state.                             |

For a single piece of state used next to the table, bind the prop:
`bind:expanded`, `bind:editing`, `bind:sort`.

A table whose order and page are driven by
[`@privaty/ui-query`](../query-ui/README.md) gets `sort`, `page` and
`pageSize` from that package's query state, as props. The two can be used
together: a prop passed explicitly wins over the controller for that prop
([State](#state)), so the query state drives order and page and the
controller holds the rest.

## API

```ts
class TableController {
  constructor(initial?: {
    sort?: readonly TableSortTerm[];
    page?: number;
    pageSize?: number;
    expanded?: Key[];
    selected?: Key[];
  });

  /** The order. See the data model. */
  sort: readonly TableSortTerm[];
  /** The current page, counted from 1. */
  page: number;
  /** Rows per page. */
  pageSize: number;
  /** Keys of the rows whose detail is open. */
  expanded: Key[];
  /** Keys of the selected rows. Tier 1.x, with row selection. */
  selected: Key[];
  /** The open editor, or `null`. */
  editing: TableEditing;

  /** The form of the open editor session, or `null`. Read-only. */
  readonly form: FormController | null;
  /** True while a table is rendered with this controller. Read-only. */
  readonly attached: boolean;

  startCreate(): void;
  startEdit(key: Key): void;
  closeEditor(): void;

  scrollToColumn(field: string, options?: { behavior?: ScrollBehavior }): void;
}

type TableEditing = null | { mode: "create" } | { mode: "edit"; key: Key };
```

- **Built** (phase 4, 2026-12-07): everything but `selected`, which
  comes with row selection in tier 1.x. The constructor's `initial` is
  the type `TableControllerState`; it holds no `editing`, which starts
  at `null`.
- Every property is reactive. The six state properties can be read and
  assigned from anywhere.
- Create it in a component's script, never at module level: it holds
  per-page state, and module state is shared between requests on the
  server.
- It is passed as `controller` to one `Table`.

## Behavior

### State

- A table with a `controller` reads and writes `sort`, `page`,
  `pageSize`, `expanded`, `selected` and `editing` on the controller,
  exactly as it would its own bindable props. The table's `on…change`
  callbacks fire as usual.
- **A prop passed explicitly wins over the controller for that prop.**
  The table then reads and writes that piece of state through the prop and
  its callback, and the controller's property of the same name is neither
  read nor written. There is no warning: this is how a controller and a
  query state are used on one table. `{...list.table(…)}` supplies `sort`,
  `page` and `pageSize`; the controller keeps `expanded`, `selected`,
  `editing`, the session's `form` and `scrollToColumn`.
- A prop counts as passed when it is given a value other than `undefined`,
  bound or not.
- Assigning a property has the same effect as a consumer changing the
  bound prop: the table follows, and no callback fires
  ([conventions §4](../conventions.md#change-callbacks)).
- The state stays on the controller when the table unmounts, and a table
  mounted later with the same controller starts from it: the same page,
  the same order, the same rows expanded.

### Editor actions

| Method           | Effect                                     |
| ---------------- | ------------------------------------------ |
| `startCreate()`  | Sets `editing` to `{ mode: "create" }`.    |
| `startEdit(key)` | Sets `editing` to `{ mode: "edit", key }`. |
| `closeEditor()`  | Sets `editing` to `null`.                  |

They are shorthands for assigning `editing`; what the table then does is
specified in [editing](editing.md#opening-an-editor). In particular:

- Starting the editor that is already open changes nothing, and its draft
  is kept.
- Starting another editor replaces the open one and drops its draft. While
  the open session's save is in flight the request is held, and applied
  when the save settles ([saving](editing.md#saving)).
- A request the table cannot honour (no such row, rows not creatable or
  not editable) opens nothing, and the table sets `editing` back to
  `null`.
- A request made before a table is attached is honoured when one
  attaches.

`form` is the [`FormController`](../forms/controller.md) of the session
the attached table has open, whether the table made it or the page's
`editorForm` did, so a button elsewhere can act on it:
`<SubmitButton form={controller.form} />`. It is `null` while no editor is
open or no table is attached; the forms package's buttons accept `null`
quietly and are then inert, so such a button needs no guard around it.

A button of the page's own that saves through `controller.form.submit()`
is enabled by [`form.ready`](../forms/controller.md#ready), which says
whether a submit would be handled now. `form.valid` and `form.dirty` are
for deciding whether there is anything worth saving; `valid` reflects the
browser's rules only and does not count what the API answered.

### Scrolling to a column

`scrollToColumn(field)` scrolls the attached table sideways so that the
column lands at the start of the scrolling part, just after the columns
pinned to the start.

- `behavior: "smooth"` animates. With reduced motion every request is
  instant. The default is instant.
- An unknown field is ignored.
- Called before a table is attached, or before its scrolling region can
  be measured, the request is kept and applied once it can be. Only the
  latest request is kept.
- The table's `initialColumn` prop is this, applied once at first mount
  ([`Table`](components/table.md#horizontal-position)).

### One table at a time

A controller drives one table. Rendering a second table with a controller
that is attached is a development warning, and the second table behaves
as if it had none.

### Server rendering

A controller created in a component's script exists for that request, and
the table server-renders from its state. `scrollToColumn` does nothing on
the server.

## Decisions

- **Optional.** In v0 the controller was the only way to open an editor
  from outside the table. The conventions make every such state a
  bindable prop first; the controller is what remains useful on top of
  that.
- **It holds all of the table's state, not only the editor.** That is
  what "state that outlives the component" needs. v0's held the editor
  state only, so a table inside a tab forgot its order and its expanded
  rows.
- **Plain assignable properties.** `controller.expanded = []` is the same
  operation as changing a bound prop. Methods exist only where they read
  better (`startEdit(key)`) or are imperative (`scrollToColumn`).
- **The table reports what it cannot honour by resetting `editing`.** v0
  vetoed the request inside the controller; with `editing` also a
  bindable prop, the table is the one place that can decide.
- **A development warning, not a thrown error,** for a second table.
  Components do not throw for misuse
  ([conventions §6](../conventions.md#6-the-element-contract)); v0 threw.
- **`close()` became `closeEditor()`,** because the controller is no
  longer only about the editor.
- **No internal methods on the public class.** v0 exposed `attach`,
  `resync` and `flushScroll` as public methods marked internal. The
  connection to the table is not part of the type in v1.

- **Found while building phase 2** (2026-12-07):
  - **A table takes its controller in an effect, not as it is created.**
    Where one table takes the place of another, the new one is created
    before the old one is destroyed, and would find the controller
    taken. Its effects run after the old one has let go. `attached` is
    therefore false on a server, where the table still renders from the
    controller's state.
  - **A table that is refused its controller renders from it once**, and
    goes by its own props from the moment it is refused. That is a
    mistake of the page, and the warning says so.
  - **A column asked for before there is a table is where the table
    starts**, held as `initialColumn` is: again when the first rows have
    come, and no longer once the user has moved the table. A request to
    a table that is there ends such a hold.

## Acceptance checklist

- [ ] A table with a controller reads and writes all six state
      properties there; a table without one behaves identically using its
      own props.
      _Phase 2: `sort`, `page` and `pageSize`._
      _Phase 3: `expanded`. Phase 4: `editing`. `selected` comes with row selection in tier 1.x._
- [x] A state prop passed together with a controller wins for that prop,
      without a warning, and the controller's other properties keep
      working: a table driven by a query state's spread still offers
      `controller.form`, `startEdit` and `scrollToColumn`.
      _Phase 2: for those three, with `scrollToColumn` still working._
      _Phase 3: `expanded`. Phase 4: `editing`._
- [x] Assigning a controller property updates the table and fires no
      callback.
      _Phase 2: for those three._
      _Phase 3: `expanded`. Phase 4: `editing`, by assignment and by the three methods._
- [x] State survives unmounting the table and is used by the next table
      mounted with the controller.
      _Phase 2: for those three._
      _Phase 4: an editor that was open is opened again by the next table, without its draft: the draft was the form's, and the form went with the table._
- [x] `startCreate`, `startEdit` and `closeEditor` behave as assignments
      to `editing`; restarting the open editor keeps its draft; a request
      made while a save is in flight is applied after it settles.
- [x] A request before attachment is honoured at attachment; one the
      table cannot honour ends with `editing` at `null`.
- [x] `form` is the open session's form controller and `null` otherwise.
- [ ] `scrollToColumn` lands the column after the start-pinned columns,
      is instant under reduced motion, and is applied after mount when
      called before it.
      _Phase 2: it lands there, and is applied at mount when asked for before.
      Reduced motion is read from the media query, which no test browser
      can switch._
- [x] A second table with an attached controller warns in development and
      runs without it.
- [x] No state leaks between two server requests.

## Open questions

| #    | Question                                                                                                | Leaning                                                                                                               |
| ---- | ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| TA13 | Should the controller exist at all in v1, now that every piece of state is bindable?                    | Yes, small as it is. Outliving the component and `scrollToColumn` have no other home.                                 |
| TA14 | Should it expose what the table currently shows (`rows`, `total`, `loading`) for toolbars and counters? | Not in 1.0. The page already has the rows it passed in; add read-only properties when a toolbar component needs them. |
