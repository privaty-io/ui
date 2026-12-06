# Wiring

Status: Built (2026-12-06) · Tier 1.0 · Phase 2 · v0: `wireField`, plus one wrapper
component per control

## Purpose

Connects one field of a form to one control. There is a single mechanism
for every core form control and for any custom control that follows the
same contract: the [controller](controller.md) returns a set of props, and
the control receives them by spread.

```svelte
<TextInput label="Name" {...form.field("name")} required />
```

It replaces v0's wrapper components. It works because every core control
is already a complete field with one
[contract](../conventions.md#8-the-field-contract): the wiring supplies
the props that contract defines and listens to the callbacks it defines,
and never needs to know which control it is talking to.

The wiring is the same for a form made with
[`createForm`](submission.md) and one made with
[`remoteForm`](sveltekit.md). A page can change from one to the other
without touching its markup.

## API

### Methods

Five methods on the controller, one per kind of value. Each takes the
field's path and returns props to spread.

| Method                                     | The field holds                                      | Use it with                                                                                                                                                                                                                                                                                                                             |
| ------------------------------------------ | ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `form.field(name, options?)`               | A string                                             | `TextInput`, `Textarea`, `PasswordInput`, `SearchInput`; `Select`, `Combobox`, `RadioGroup`, `SegmentedControl` and a single-selection `Listbox` with string option values; `DateInput`, `DatePicker`, `MonthPicker`, `WeekPicker`, `TimeInput`, `TimePicker`, `DateTimePicker`, and `Calendar` in its single-value modes (ISO strings) |
| `form.number(name, options?)`              | A number                                             | `NumberInput`, `Slider`; `Select`, `Combobox`, `RadioGroup`, `SegmentedControl` and a single-selection `Listbox` with numeric option values                                                                                                                                                                                             |
| `form.checked(name, options?)`             | A boolean                                            | `Checkbox`, `Switch`                                                                                                                                                                                                                                                                                                                    |
| `form.list(name, options?)`                | A list of strings, or of numbers with `of: "number"` | `MultiSelect`, `CheckboxGroup`, `TagsInput`, and a `Listbox` with `multiple`                                                                                                                                                                                                                                                            |
| `form.range(startName, endName, options?)` | A date range, held as two fields                     | `DateRangePicker`, and `Calendar` in range mode                                                                                                                                                                                                                                                                                         |

That is every form control in core's catalogue except `FileInput`, whose
value is a list of files and which waits for `form.files` (tier 1.x,
[README](README.md#later)). `Slider`, `Listbox` and `DateTimePicker` are
core tier 1.x; their rows hold from the day core builds them, with no
change here.

- `name` is a path into the form's value type: `"name"`,
  `"address.street"`. It is typed: only paths whose value fits the method
  are accepted.
- A path may contain index segments: `"months.0.value"` is the `value` of
  the first entry of `months`. A fixed position in a list is wired like
  any other field. Adding and removing entries is a later feature
  ([README](README.md#later)).
- The methods are called in markup, in the spread. Calling one twice for
  the same path returns equivalent props; it registers nothing twice.

The kind does three jobs. It checks the path's type against the control's
value, so a text input cannot be wired to a number. It decides which props
are supplied (`checked` instead of `value`; two names for a range). And
for a backend that sends form data it tells the backend how the field is
named and read back ([backend](backend.md#formbackend)).

### Options

```ts
interface FormWiringOptions<V> {
  /** Called after the form has handled the change. */
  onvaluechange?: (value: V, detail: unknown) => void;
  /** Called after the form has handled the commit. */
  onvaluecommit?: (value: V, detail: unknown) => void;
}

/** `form.list` only. */
interface FormListWiringOptions<V> extends FormWiringOptions<V[]> {
  /** What the list holds. Default "string". */
  of?: "string" | "number";
}
```

The callbacks exist because the spread already occupies the control's own
`onvaluechange` and `onvaluecommit`; see
[Props written after the spread](#props-written-after-the-spread).

`of` states the element type of a list. The types require it for a path
that holds a list of numbers (`form.list("categoryIds", { of: "number" })`)
and reject it for a list of strings. It matters for a backend that sends
form data, where every entry travels as a string and has to be read back
as what it was; a form made with `createForm` holds the numbers as numbers
and ignores it. Stating it either way is what lets the same markup work
with both backends. Lists of anything other than strings or numbers are
not wired by `form.list`: an object per entry is a field list
([README](README.md#later)).

### What the wiring supplies

The props are an opaque set: spread all of them. For reference, they are:

| Prop            | From                                                                                                                                                                                                                                                                                                                                             |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `name`          | The backend's name for this field: the path itself for a form made with `createForm`, the framework's name for a remote form. `form.range` supplies `startName` and `endName` instead.                                                                                                                                                           |
| `value`         | The field's current value. `form.checked` supplies `checked` instead.                                                                                                                                                                                                                                                                            |
| `defaultValue`  | The field's initial value, so the control's own reset target is the form's. `form.checked` supplies `defaultChecked`.                                                                                                                                                                                                                            |
| `error`         | The field's visible messages: a list, empty while its gate is closed ([validation](validation.md)).                                                                                                                                                                                                                                              |
| `readonly`      | `"busy"` while the form is submitting, and while it is not yet [ready](controller.md#ready) (a form made with `createForm`, before its `Form` has mounted in the browser): the control takes no edits and looks as it did ([field](../core/engines/field.md#busy)). Otherwise not set, so the control's default, a `Fieldset` or config applies. |
| `form`          | The `id` of the form's element (the controller's `id`), as the native `form` attribute. Core puts it on the control's native or hidden input. See [Controls outside the form's element](#controls-outside-the-forms-element).                                                                                                                    |
| `onvaluechange` | Reports an edit to the form. `form.checked` supplies `oncheckedchange` instead.                                                                                                                                                                                                                                                                  |
| `onvaluecommit` | Reports a commit to the form.                                                                                                                                                                                                                                                                                                                    |
| An attachment   | Reaches the control's target element with the other rest props. Tells the form when the control is in the document, and which element it is.                                                                                                                                                                                                     |

Nothing else. In particular the wiring does not set `label`,
`description`, `required`, `disabled`, `invalid`, `placeholder`, `options`
or anything about appearance. Those stay on the control, written by the
consumer.

`invalid` follows from `error`, as on every control.

A range is two paths and one control, so `form.range` treats them as one
field for display: the `error` it supplies is the visible messages of the
start path followed by those of the end path; one commit opens the gate of
both paths; a change to either end counts as a change to both; and the
field is dirty when either end differs from its initial value.
`form.errors(name)` and `form.touched(name)` still answer for a single
path.

### What it listens to

| Callback                           | The form does                                                               |
| ---------------------------------- | --------------------------------------------------------------------------- |
| `onvaluechange(value, detail)`     | Stores the value and requests validation ([edit](validation.md#edit)).      |
| `oncheckedchange(checked, detail)` | The same, for `form.checked`.                                               |
| `onvaluecommit(value, detail)`     | Validates and then opens the field's gate ([commit](validation.md#commit)). |

It listens to no DOM events. A control that follows the conventions
reports every user-caused change through these callbacks, whether it has a
native input or not.

## Behavior

### How the value flows

Bindings cannot be spread, so the wiring does not bind. It passes the
value down and listens for changes, which is the "pass and listen" mode of
[conventions §4](../conventions.md#three-ways-to-hold-state):

1. The form passes the field's current value as `value`.
2. The user edits. The control shows the edit and calls `onvaluechange`
   with the new value.
3. The form stores it. The `value` it passes is now what the control
   already shows.
4. When the form changes the value itself (`setValue`, a reset), the prop
   changes and the control shows the new value. Controls do not call
   `onvaluechange` for a change that arrives through the prop
   ([conventions §4](../conventions.md#change-callbacks)), so there is no
   loop.

The form accepts every value a control reports. It does not refuse or
rewrite edits on the way in. To normalize a value (trim, change case), do
it from the `onvaluecommit` option with `form.setValue`, or in `submit`.

A wired control must not also use `bind:value` or `bind:checked`.

### What is sent

The wiring sends nothing itself, and what is sent depends on the backend
([the difference table](backend.md#how-the-two-backends-differ)):

- A form made with `createForm` sends the values the controller holds, in
  their own types. The control's name and its native or hidden input play
  no part in that; the name is there so that autofill and password
  managers recognize the field.
- A remote form sends the document's form data. The control's own named
  input carries the value, native or hidden, in the string format its spec
  documents
  ([field engine](../core/engines/field.md#form-participation)), under the
  name the backend supplied.

Either way the wiring's job is the same: the control gets the backend's
name and belongs to the form.

### Props written after the spread

Spread order decides, as with any props.

| Written after the spread                          | Effect                                                                                                                                                  |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `required`, `disabled`, `label`, appearance props | Normal; the wiring does not set them.                                                                                                                   |
| `readonly`                                        | Replaces the wiring's. Combine it with the form's state to keep the lock: `readonly={locked \|\| (form.submitting \|\| !form.ready ? "busy" : false)}`. |
| `error`                                           | Replaces the wiring's. To add a message, combine: `error={[...form.errors("name"), extra]}`.                                                            |
| `onvaluechange`, `onvaluecommit`                  | Replaces the wiring's and disconnects the field. Use the options of the wiring method instead.                                                          |
| `name`, `value`, `defaultValue`, `form`           | Breaks the connection. Never do this.                                                                                                                   |

Props written before the spread are replaced by the wiring's where they
collide. Write the spread first or last; the convention in examples is
directly after `label`.

### Required

`required` is the control's own prop. The wiring does not supply it,
because nothing can ask a schema whether a field is required. It sets
`aria-required` and feeds the marker; whether an empty value is actually
rejected is the schema's and the server's decision.

### Mounting and unmounting

The attachment in the props runs when the control's target element enters
the document and again when it leaves.

- A field counts toward `dirty` and can receive focus after a failed
  submit only while it is mounted.
- Fields are known in document order, which is the order "first field
  with a message" refers to. The order is that of the whole document, not
  of the form's element, so it also holds for controls outside it.
- The element the attachment reports is the control's target element, the
  one that carries the field's `id`. To focus a field the form focuses
  that element and nothing more: core guarantees that it can be focused
  from script and passes focus on to where the control's own `focus()`
  would put it, a group included
  ([field engine](../core/engines/field.md#ids-and-names)). The wiring has
  no per-control focus code.
- Unmounting drops the field's touched state
  ([controller](controller.md#fields)).

### Controls outside the form's element

A wired control does not have to be a descendant of the `<form>`. A table
row is the usual case: the form's element sits in one cell and the
controls in others.

- The spread always carries `form`, the `id` of the form's element. For a
  control inside the element it changes nothing. For a control anywhere
  else it is what makes the control belong to the form: `Enter` in it
  submits that form, a native reset reaches it, and on a remote form its
  value is in the form data. The id is the
  [controller's](controller.md#creating-a-controller), so it is known
  wherever the wiring is called, before the `Form` renders and on the
  server.
- It is always supplied, not only for outside controls, because whether
  the form's element is an ancestor is not known when the props are
  created.
- Everything the form does for a field works the same wherever the
  control is: mounted-field tracking and document order (the attachment),
  messages and gates (the callbacks), read-only while submitting, focus on
  the first problem, and reset.
- The form's `Fieldset`-like context does not reach an outside control:
  the marker policy that [`Form`](components/form.md#markers) sets applies
  to the fields rendered inside it. A container that holds outside
  controls sets its own with core's `setFieldContext`.
- A custom control must put `form` on its native or hidden input, as it
  does `name`.

### Custom controls

A control the library does not provide can be wired the same way if it
follows the same contract. It must:

1. Accept `value` (or `checked`), show it, and follow it when it changes.
2. Call `onvaluechange` for every user-caused change and `onvaluecommit`
   when the value is settled, and for neither when the prop changes.
3. Accept `error` and show it; accept `readonly` and honor it.
4. Forward unknown props, attachments included, to its focusable target
   element.
5. Accept `name` and `form` and put both on a native or hidden input that
   carries the value as a string. A form made with `createForm` needs this
   only for `Enter`, a native reset and autofill; a remote form needs it
   for the value to be sent at all.

A component built on core's [`Field`](../core/components/field.md) gets
point 3 and the ARIA wiring for free, and usually spends a dozen lines on
the rest.

For a one-off where writing a component is not worth it, take the props
apart by hand:

```svelte
<Form {form}>
  {@const color = form.field("accent")}

  <Field label="Accent color" error={color.error}>
    {#snippet children({ props })}
      <input
        {...props}
        type="color"
        name={color.name}
        form={color.form}
        value={color.value}
        oninput={(event) => color.onvaluechange(event.currentTarget.value)}
        onchange={(event) => color.onvaluecommit(event.currentTarget.value)}
      />
    {/snippet}
  </Field>
</Form>
```

Used this way the field has no attachment, so the form does not know where
it is: it is treated as mounted for as long as the form is, and is skipped
when focusing the first field with a message. The attachment is part of
the props, under a key that markup cannot write: `attachmentOf(color)`,
from the main entry, hands it out, and `{@attach attachmentOf(color)}` on
the input removes both limits.

### Server rendering

The methods work during server rendering. The first render carries each
field's name and initial value. The attachment does nothing on the
server.

## To verify when building

- That an attachment in spread props reaches the target element of every
  core form control: native inputs, custom triggers, and group roots.
- That a control associated through the `form` attribute behaves like one
  inside the element in every supported browser: reset by a native reset,
  submitting on `Enter`, and included in the form's data, for native
  inputs and for core's hidden inputs alike.
- That passing `value` without a binding, together with `onvaluechange`,
  keeps a control and the form in step for every control, including after
  `setValue` to the value the control already shows and after a native
  reset.
- That one props type fits both a text control, which never reports
  `null`, and a chooser, which does, under strict function types.
- That calling the wiring methods in markup stays cheap and stable: the
  returned props must not change identity in a way that remounts
  attachments on every render.

## Decisions

- **Spread props, not wrapper components.** One mechanism for every
  control, including ones core adds later and ones a project writes.
- **Not bindings.** A binding cannot be spread, and a function binding per
  field would have to be written out at every control. Passing the value
  and listening is the same data flow with nothing to write.
- **One method per kind of value, for both backends.** A form that sends
  form data needs the kind to name and read back a field. A form that
  sends typed values does not, but the kind still type-checks the path
  against the control and picks the right props, and keeping the same five
  methods is what lets one piece of markup work with either backend.
- **The wiring does not set `required`.** Stating it twice (form and
  control) invites disagreement; the control is where it is visible.
- **`readonly` only while submitting or not yet ready.** Supplying `false`
  the rest of the time would override a surrounding `Fieldset`. Before a
  form made with `createForm` is live, an edit could not reach the
  controller, so the field is locked instead of losing what was typed.
- **The lock is `"busy"`, not `true`** (found on 2026-12-06, with the
  first page that showed a whole form). A field that is read-only by
  design is drawn so: a dashed box, no marker, no steppers, no clear
  button. The lock of a form lasts a moment, and a form whose every field
  changed its look at hydration and for each submission was jumpy. A
  field inside a `Fieldset` that is read-only by design stays drawn so
  while the form is sent.
- **A list states its element type in the wiring.** Types disappear at
  runtime, an empty list says nothing about its entries, and a backend
  that sends form data has to know how to read each entry back.
- **Callbacks as options.** A consumer needs to react to a field's
  changes, and writing `onvaluechange` on the control would silently
  disconnect it.
- **An attachment for lifecycle.** The wiring is a function call, not a
  component, so it has no lifecycle of its own. Core guarantees that
  attachments reach the target element
  ([conventions §6](../conventions.md#6-the-element-contract)).
- **Focus goes through the target element, not through `focus()`.** A
  spread of props cannot reach a component's exported method. Core makes
  the element with the field's `id` do the same thing, so the form needs
  nothing per control.
- **`name` and `form` are always in the spread**, whichever backend. A
  field that names itself is what autofill needs; an explicit association
  with the form is what `Enter` and reset need from a control outside the
  element; and a control that already sits inside its form loses nothing.
- **Index segments are plain paths.** A table's grouped editors and any
  fixed-size list need them, and they need no list feature.
- **No DOM event listening.** v0's `Form` listened for `input` events and
  read the `name` from the event target, which is why only native inputs
  worked.

Found while building, on 2026-12-06:

- **One journey for every control.** The table in
  `wiring/controls.fixture.ts` has a row for each form control of core,
  the choosers once with texts and once with numbers: 29 rows for 22
  controls. A row says the method, three values and how a user changes the
  control, and nothing else. `journey.fixture.ts` takes each row through
  one render: the value comes in, passing through reports nothing, an edit
  goes out and is committed, the field leaves the page and returns, a
  submit is refused, a script sets a value, the submission is held, and
  the form is reset. It runs for both backends, with the control inside
  the form's element and outside it. A new form control of core is a row
  there and a line in `wiring/every.fixture.svelte`.
- **The types are checked on a page of their own.**
  `wiring/every.fixture.svelte` spreads each method onto each control it
  is for, with nothing cast, so the type check is what says that one props
  type fits a text control and a chooser. The check refuses a method on a
  control it is not for; that was tried on six of them.
- **A control reports only what its user changed.** The typed controls of
  core compared a commit with the last value they had committed, so a
  value a script had set was reported as a commit the next time the field
  was left, and opened its gate. They now compare with the value the user
  began to change
  ([conventions](../conventions.md#4-state-and-bindings)). Core's three
  engines for typed values were corrected.
- **The target of every control takes focus from a script.** A `Calendar`
  did not: its target had no tab index, so a refused submit left the focus
  on the button. It passes the focus on to its day now.
- **`form` reaches every named input, the reset and `Enter`.** `DateInput`,
  `TimeInput`, the four pickers with a field and `DateRangePicker` took no
  `form` prop: outside the form's element their value was not in the
  form's data. The journey outside the element is what found it.
- **A `SearchInput` shows no message for leaving it.** It commits where a
  search is run or cleared, and `Enter` in a form is a submit attempt. Its
  gate opens with the attempt, or with the clear button.
- **An unchecked box is nothing to a remote form.** Form data has no entry
  for it, so the handler reads the field as missing where `createForm`
  sends `false`. A rule that wants the box checked asks for `true`.
- **`attachmentOf`** is exported from the main entry, for the field wired
  by hand. The attachment is in the props under a symbol, which markup has
  no way to name.
- **Not tried per control:** `setValue` to the value a control already
  shows. The prop does not change then, so the control is given nothing;
  that is an argument and no test.
- **The cost of the journeys** is 348 tests and 80 seconds of test time,
  the three browsers together. The dimension that doubles it, the control
  outside the form's element, is the one that found a bug, so it is kept
  whole.

## Acceptance checklist

Every item holds for a form made with `createForm` and for a remote form.

- [x] Every core form control except `FileInput` is wired by exactly one
      of the five methods with no control-specific code, covered by one
      test per control and backend: value in, edit out, commit, visible
      error, read-only while submitting, what is sent, reset, focus after
      a failed submit, unmount.
      _`FileInput` is tier 1.x of core. Against the stand-in for a remote form here; the framework itself in the kept check (`pnpm --filter checks forms`), with a control of each kind._
- [x] The same tests pass with the control rendered outside the form's
      element.
- [x] A path with an index segment is wired and typed; a remote form sends
      it under the framework's name for it, and `createForm` holds it at
      that position in the values.
- [x] A range shows the messages of both paths, start first, and one
      commit opens both gates.
- [x] `form.list` with `of: "number"` gives a list of numbers to `submit`
      and to a remote form's handler alike; omitting it for a numeric
      path, or passing it for a string path, does not compile.
- [x] A wired control is read-only before a `createForm` form is live and
      while any form submits, and at no other time.
- [x] The name on the control's native or hidden input is the backend's.
- [x] `setValue` and reset update the control without the control firing
      a callback.
- [x] Callbacks given as options run after the form has handled the event.
- [x] A control inside a read-only `Fieldset` stays read-only when the
      form is idle.
- [x] A custom control that follows the five-point contract is wired by
      spread exactly like a core control.
- [x] The by-hand form with `Field` works for a native input.
      _With `attachmentOf` it takes the focus of a refused submit as well._
- [x] A wrong path, or a path whose type does not fit the method, does not
      compile.
- [x] The same markup works unchanged when the controller is swapped
      between the two backends.
- [x] Server-rendered markup contains names and initial values, and
      hydrates without warnings.
      _The markup is tested for every control and both backends. Hydration is the kept check's: the playground's two form pages on a dev server, in three browsers, with nothing said in the console._

## Open questions

| #    | Question                                                                                                    | Leaning                                                                                      |
| ---- | ----------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| FO12 | Should the wiring warn in development when a wired control's `onvaluechange` was replaced after the spread? | Yes, if it can be detected cheaply: an edit that the form never hears of.                    |
| FO13 | Is `form.field` the right name for the string method, next to `form.number` and `form.checked`?             | Yes. It is the common case and reads well; `form.text` would be wrong for dates and selects. |
