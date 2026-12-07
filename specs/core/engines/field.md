# Field engine

Status: Built (2026-12-02) · Tier 1.0 · Phase 2 · v0: `FieldFrame` plus code
repeated in each control

Internal, except `setFieldContext` and `getFieldContext`. The machinery
behind the
[field contract](../../conventions.md#8-the-field-contract): it gives every
form control the same label, marker, description and error display, the
same ids and ARIA wiring, the same form participation and the same reset
behavior. A control's spec states only what it adds. The public
[`Field`](../components/field.md) component exposes this engine for custom
controls.

## Structure

A field renders in this order:

| Part        | `data-ui`             | Element                                  | Present                                                                    |
| ----------- | --------------------- | ---------------------------------------- | -------------------------------------------------------------------------- |
| Root        | `<component>`         | `<div>`                                  | Always. Takes `class`.                                                     |
| Label       | `field.label`         | `<label>` (group: see [Groups](#groups)) | When `label` is given; visually hidden for `hidden`.                       |
| Marker      | `field.marker`        | `<span>` inside the label                | When the marker policy says so.                                            |
| Control     | `<component>.control` | `<div>`                                  | Always. Contains the target element.                                       |
| Error       | `field.error`         | `<div>`; a `<ul>` for several messages   | When there is an error.                                                    |
| Description | `field.description`   | `<div>`                                  | When `description` is given.                                               |
| Form input  | —                     | `<input type="hidden">`                  | When the control needs one. See [Form participation](#form-participation). |

The error sits directly under the control and the description after it, so
the message that needs action is nearest to where it applies and the
description (often the format the error is about) stays visible.

On every form control, `classes` addresses the shared parts as `label`,
`marker`, `description` and `error`, next to the control's own parts.

### Box controls

A box control's `control` part is the visible box. Inside it, in order:

| Part             | `data-ui`              | Notes                                                                                 |
| ---------------- | ---------------------- | ------------------------------------------------------------------------------------- |
| Leading          | `<component>.leading`  | The `icon`, or the `leading` snippet. Not interactive unless the snippet makes it so. |
| Target           | per component          | The `<input>` or trigger. Fills the remaining width.                                  |
| Trailing         | `<component>.trailing` | The `trailing` snippet.                                                               |
| Built-in buttons | per component          | Clear, reveal, steppers, chevron, picker button, as the component defines.            |

- The border, background and focus ring belong to the box, not to the
  input inside it. The ring shows while the target has keyboard focus.
- Pressing an empty part of the box focuses the target. A target that
  already has focus keeps it and sees no blur.
- Read-only is drawn with a dashed border and no fill, and disabled is
  dimmed. Both read without color, and the border survives forced colors.
  A field that is only [busy](#busy) is drawn as it was.
- A built-in button that repeats an editing key of the target (clear,
  which is `Backspace` or `Delete`; the steppers, which are the arrow keys)
  is not a tab stop. Every other built-in button is one: a button that
  opens a popup (the calendar or clock button of a picker) and a button
  with no key at all (reveal password). A sighted keyboard user must be
  able to reach what they can see, unless the key for it is the obvious
  one. All built-in buttons have an accessible name from config and meet
  the hit target minimums; a button that is not a tab stop exposes its key
  through `aria-keyshortcuts` on the target, unless the key is ordinary
  text editing (clear).

## Attributes

On the root, for styling:

| Attribute              | Present when                                                                                                                                              |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `data-field`           | Always. Its value is the id generated for the instance, the same on server and client.                                                                    |
| `data-label-placement` | Always; the placement actually used after fallback.                                                                                                       |
| `data-filled`          | The control holds a value.                                                                                                                                |
| `data-floated`         | The placement is `floating` and the component knows the label is out of the value's place: the control is filled, has focus inside, or is always floated. |
| `data-invalid`         | `invalid`.                                                                                                                                                |
| `data-disabled`        | `disabled`.                                                                                                                                               |
| `data-readonly`        | `readonly` is `true`: read-only by design. A field that is [busy](#busy) does not have it.                                                                |
| `data-required`        | `required`.                                                                                                                                               |
| `data-size`            | `size` is set.                                                                                                                                            |

On the target element, with a floating label: `data-field-probe`, on a
text input and on the control of a `Field` whose `filled` was left out. It
says that the browser is asked whether the field is empty, through this
element's placeholder. See Floating labels.

On the native input of a checkbox, a switch or an option of a group:
`data-invalid` and `data-readonly`, which that element has no state for,
and `data-indeterminate` on a checkbox in its mixed state. The mark drawn
after the input is styled from these and from the input's native state.

On the target element, for assistive technology: `aria-invalid`,
`aria-required`, `aria-readonly` where the role allows it,
`aria-describedby`, and native `disabled` (or `aria-disabled` on elements
that cannot be natively disabled).

## Ids and names

- The base id is the `id` prop, or one generated per instance that is
  identical on server and client. It goes on the target element.
- Derived ids: `<id>-label`, `<id>-description`, `<id>-error`.
- **Name.** The label is associated with `for` when the target is a
  labelable element, and with `aria-labelledby` otherwise. A group's label
  has no `for`: its target is an element a label cannot belong to.
  [`Field`](../components/field.md) cannot tell what it is handed, and
  does both. `aria-label` or `aria-labelledby` passed by the consumer
  replaces the visible label as the name; the `label` prop may then be
  omitted.
- **Description.** `aria-describedby` lists the error id, then the
  description id, after anything the consumer passed in
  `aria-describedby`.
- **The element with the field's `id` can always be focused from
  script**, and doing so has the same effect as the control's `focus()`:
  on a group, whose target element is the group itself, focus is passed on
  to the checked (else first enabled) item. A forms layer can therefore
  focus any field knowing only its id.
- **Pressing the label** moves focus to the control. It does not activate
  it (a select does not open), except for a checkbox, switch or radio,
  which toggle as their native counterparts do. This takes work when the
  target is a `<button>`: a browser forwards a press on an associated label
  to the button as a click. The field's own label therefore cancels that
  and focuses the target, and a trigger ignores a click that was forwarded
  from a label, which also covers a `<label for>` written outside the
  field.
- Development warning: no `label` and no `aria-label` / `aria-labelledby`.

## Label placement

Resolution, first match wins: the instance's `labelPlacement`, the nearest
`Fieldset` (or other [field context](#fieldset)), the component's entry in
config `defaults`, config `field.labelPlacement`. Inline controls
(`Checkbox`, `Switch`) take only the instance's prop and their entry in
`defaults`, and otherwise use `end`. Then the fallback for controls without
a box is applied ([conventions §8](../../conventions.md#label-placement)).

| Placement  | Layout                                                                                                           |
| ---------- | ---------------------------------------------------------------------------------------------------------------- |
| `top`      | Label above the control.                                                                                         |
| `start`    | Label and control in a row, label first, centered on each other. Messages align with the control, not the label. |
| `end`      | The same, control first.                                                                                         |
| `floating` | Label inside the box. See below.                                                                                 |
| `hidden`   | Label rendered for assistive technology only. No marker is visible.                                              |

With `start`, the label column's width is the token
`--ui-field-label-width` (default: fits the content), so a form can align
its labels by setting one variable on an ancestor.

Beside a group, the label stands on the line of the group's first option,
not centered on the whole list.

### Inline controls

A `Checkbox` or a `Switch` is small, and its label is the text beside it:

| Placement  | Layout                                                                  |
| ---------- | ----------------------------------------------------------------------- |
| `end`      | Control, then label. The default, whatever config says.                 |
| `start`    | The label takes the room and the control stands at the end of the row.  |
| `top`      | Label above the control.                                                |
| `floating` | As `end`.                                                               |
| `hidden`   | The control alone; the label is rendered for assistive technology only. |

- Control and label meet on the label's first line, so a label that wraps
  keeps the control at its top.
- The messages stand under the label's text, not under the control.
- The label is no wider than its text. A press on the empty part of the
  row toggles nothing.

### Floating labels

- **Two positions.** _Resting_: in the value's place, at the value's size,
  in the placeholder color. _Floated_: small, at the top inside edge of the
  box, with the value below it.
- **Floated when** the control has focus, has an open popup, or holds a
  value (including text typed so far and partially filled segments).
  Resting otherwise.
- **Always floated** on controls whose box is never visually empty: the
  segmented date and time controls, a control with `leading` or `trailing`
  content that would collide with a resting label, and `Textarea`.
  A component spec says which rule it follows.
- **Placeholder.** Shown only while the label is floated, so the two never
  overlap. It is always in the markup and is transparent while the label
  rests. The field does this for a probed element, whoever wrote its
  placeholder.
- **Marker.** Follows the label in both positions.
- **Height.** The box uses `--ui-control-floating-height`, the same on
  every box control, so floating fields line up with each other.
- **The position is decided in CSS.** The label rests unless one of these
  holds: the root carries `data-floated`; focus is inside the field; an
  input inside is autofilled; an element inside that carries
  `data-field-probe` is not showing its placeholder. The last is why a
  probed element always has a placeholder, a blank one when the consumer
  gives none or an empty one: the browser can then tell by itself that
  there is text. An element that cannot show a placeholder never counts as
  empty, so the label around it stays floated.
- **What is probed.** The target of a library text input, always. The
  control of a `Field`, when its `filled` was left out. The engine puts the
  attribute and the placeholder in the props for the target element.
- **No script needed for the first paint.** A server-rendered field with a
  value shows the floated label immediately (`data-floated` is in the
  server's markup), a field the browser autofills floats its label, and so
  does one the user types into before the page has hydrated.
- **Motion.** The move between positions is a short transition from motion
  tokens; none with reduced motion.
- The label remains a real `<label>`; pressing it focuses the control.

## Marker

The policy comes from the nearest `Fieldset` that sets one, else config
`field.marker`:

| Policy     | Required field                      | Other fields                  |
| ---------- | ----------------------------------- | ----------------------------- |
| `required` | Shows `labels.field.required` (`*`) | Nothing                       |
| `optional` | Nothing                             | Shows `labels.field.optional` |
| `none`     | Nothing                             | Nothing                       |

- The required marker is hidden from assistive technology; `aria-required`
  already says it. The optional marker is read as part of the label.
- Where the target element's role does not support `aria-required` (a
  plain group, a grid), a required field's label gets the visually hidden
  text `labels.field.requiredText` ("required") instead, as the part
  `field.required-text` at the end of the label.
- Disabled and read-only fields show no marker. A field that is only
  [busy](#busy) keeps its own.
- **`RequiredMarker`** draws the required marker and the hidden word after
  it for what says that something is required and is no field: the
  header of a table's column. It is exported with the form controls, has
  no props and follows no policy; whoever renders it asks
  `getFieldContext()` whether a marker is shown here. It uses the `marker`
  part of the field's recipe, so it looks as a field's does, and the
  parts are the same two: `field.marker` and `field.required-text`.

## Busy

`readonly` takes a third value, `"busy"`: the field takes no edits for the
moment, because of something that will pass. A form hands it to its
controls while it is being sent, and until it is live. Read-only by design
(`true`) says what the field is; busy says nothing about the field at all.

|                                          | `readonly`     | `readonly="busy"`                |
| ---------------------------------------- | -------------- | -------------------------------- |
| Takes edits                              | No             | No                               |
| Focusable, submitted                     | Yes            | Yes                              |
| Says so to the browser and to a reader   | Yes            | Yes                              |
| `data-readonly`, the dashed box, no fill | Yes            | No                               |
| Marker                                   | Not shown      | As without it                    |
| Clear button, steppers, a tag's remove   | Not drawn      | Drawn, and do nothing            |
| What opens it (a chevron, a calendar)    | Says it is off | As without it, and does not open |

- A busy field is drawn exactly as the same field without the prop. The
  server's markup of the two differs in what says "read-only" to the
  browser and to a reader, and in nothing a style goes by.
- The cursor and the hover of a busy control stay those of one that can be
  changed. It lasts a moment, and the button that started it shows the
  wait.
- `"busy"` does not undo a `true` around it: inside a `Fieldset` that is
  read-only by design, a control that is handed `"busy"` stays drawn
  read-only. A control's own `true` or `false` counts as before.
- `Fieldset` and `setFieldContext` take the same three values, and
  `getFieldContext` says `readonly` (no edits, for either reason) and
  `busy`.

## Errors

- `error` is a string or a list of strings. An empty string or empty list
  is no error.
- One message renders as text, several as a list.
- `invalid` defaults to "there is an error". It may be set to `true`
  explicitly only when the reason is shown elsewhere and referenced through
  `aria-describedby`; otherwise that is a development warning.
- The error is announced politely, together with the field's label, when
  it appears and when its text changes, and not again while it stays the
  same. The announcement goes through the [announcer](announcer.md); the
  error element itself is not a live region.
- No space is reserved for an error; the field grows when one appears.

## Form participation

- **Which element submits.** If the visible native control holds exactly
  the string to submit, it carries the `name`. If what is shown differs
  from what is submitted (a localized number, date segments, a custom
  trigger), the visible control has no `name` and a hidden input carries
  the canonical value.
- **What is submitted** is the locale-independent value from
  [conventions §13](../../conventions.md#13-language-and-formats). Each
  control's spec gives the exact string.
- **Empty.** A single-value control with no value submits an empty string.
  That includes a `RadioGroup` or `SegmentedControl` with nothing chosen,
  which submit through a hidden input for this reason. Controls that
  natively submit nothing when empty keep that: an unchecked checkbox or
  switch, and a multi-value control with no values. A `FileInput` submits
  through the native file input underneath it, so with no files it submits
  what that element does (one empty file entry).
- **Options do not submit by themselves.** In a group, what is submitted
  always equals `value`. A disabled option is marked `aria-disabled`
  instead of natively disabled, so a value that points at it is still
  submitted.
- **Several values.** A multi-value control renders one hidden input per
  value under the same `name`, so `FormData.getAll(name)` returns them.
  The frame renders them, as it renders a single one.
- **Ranges.** A range control takes `startName` and `endName` instead of
  `name` and submits two fields.
- **`form`.** A `form` attribute passed to the control reaches the element
  that submits, so a control can belong to a form elsewhere on the page.
- **`disabled`** controls are not submitted. **`readonly`** and
  **`loading`** controls are.
- **Reset.** On a native reset of the owning form, the control writes its
  reset target to `value` (or `checked`): `defaultValue` if given (the
  prop's value at the time of the reset, not at mount, so a form can move
  the target after a save), else the value at mount. Bindings see the
  change. Like a native control, it does not fire `onvaluechange` for a
  reset. A reset that a listener cancels changes nothing. A group goes by
  the form it stands in, or the one its `form` names: it may have no
  option to go by, and its options may belong to no form
  ([`RadioGroup`](../components/radio-group.md#decisions)).
- **`defaultValue` is only the reset target.** It never decides what a
  control shows at first; that is `value`.
- **Before hydration.** Text that is in a server-rendered control when the
  page hydrates (typed early, or put back by the browser after a reload)
  is the user's and is kept: the control takes it as its value, writes the
  binding, and fires `onvaluechange` once. The reset target stays what the
  server rendered. The browser says whether the text is the user's: it is
  when it differs from what the markup gave the control. Text the server
  wrote is never read back as input. A checkbox, switch or option pressed
  early is kept in the same way, and asked of the browser in the same way:
  whether its state differs from what the markup gave it. No script was
  there to refuse a press on one that takes none (read-only, busy, a
  disabled option), so that one is put back once the component is in
  place.
- **Submitting with `Enter`.** In a control for typed entry (text and
  number inputs, the segmented date and time controls), `Enter` commits the
  value and then submits the owning form, as a native text input does.
  Controls built from something other than a native input implement this
  themselves, by asking the form to submit through its default button, so
  the rules of native implicit submission hold: a form whose submit button
  is disabled is not submitted. Choosers (`Select`, `MultiSelect`, pickers
  with an open popup) use `Enter` for themselves and never submit with it.
  A consumer's `onkeydown` that prevents the default for `Enter` suppresses
  the submit, on every control, as it would on a native input.

## No browser validation

Controls never cause the browser's validation bubbles and never block a
native submit:

- The native `required`, `pattern`, `min`, `max` and `step` constraint
  attributes are not rendered. Their meaning is carried by ARIA and by the
  control's own behavior.
- Input types with built-in constraint checks (`email`, `url`, `number`,
  `date`, `time`, …) are not rendered. Text controls render a plain text
  input and set `inputmode`, `autocomplete`, `autocapitalize` and
  `spellcheck` to get the right keyboard and autofill.
- `minlength` is never rendered: text that is too short blocks a native
  submit.
- A length limit is enforced by the control itself. The native `maxlength`
  attribute is rendered only while the current value fits within it,
  because a value that is already too long (prefilled, or set from script)
  becomes a constraint failure on the user's next edit.

## Fieldset

A [`Fieldset`](../components/fieldset.md) passes these to every field
inside it, through context: `disabled`, `readonly`, `size`,
`labelPlacement` and the marker policy. An explicit prop on a control wins
over the fieldset, except `disabled`: a disabled fieldset disables
everything inside it, as the native element does.

The function `Fieldset` uses for this is public, so a container that is
not a named group (a form, a table's editing row) can set the same ambient
values without rendering a fieldset:

```ts
interface FieldContext {
  disabled?: boolean;
  readonly?: boolean | "busy";
  size?: Size;
  labelPlacement?: LabelPlacement;
  marker?: "required" | "optional" | "none";
}

function setFieldContext(values: FieldContext | (() => FieldContext)): void;

/** Every value settled, apart from a size that nothing has set. */
interface FieldContextValues {
  disabled: boolean;
  /** No edits, by design or for the moment. */
  readonly: boolean;
  /** …for the moment only. */
  busy: boolean;
  /** Undefined where no container sets one: the density decides. */
  size: Size | undefined;
  labelPlacement: LabelPlacement;
  marker: "required" | "optional" | "none";
}

/** The ambient values in effect here, with config applied. Reads stay reactive. */
function getFieldContext(): FieldContextValues;
```

Called during component initialization; a function keeps the values
reactive. Calls nest: unset keys fall through to the context around it.

`getFieldContext` is for a container that has to act on the policy itself:
a table that marks required columns in its header reads the marker policy
set around it instead of asking for it again.

## Groups

`CheckboxGroup`, `RadioGroup` and other group controls are fields whose
label names a group:

- The root is the group element: a `<div>` with a group role and the
  label as its name. It is no `<fieldset>`, and the label no `<legend>`:
  a legend cannot be placed beside or inside what it names, and the
  label of a group is placed like any other.
- The description and error are linked to the group element, and the
  error also to each focusable item inside it (each checkbox, each radio,
  the first segment of a segmented control, the grid of a `Calendar`). A
  description on a group is not read reliably when focus lands on a child,
  and an item announced as invalid needs its reason.
- `disabled`, `readonly`, `required` and `invalid` apply to the group as a
  whole.
- Each item inside has its own inline label and is not itself a field.
- A group of options that are all visible (`CheckboxGroup`, `RadioGroup`)
  draws them with one shared list: item, native input, mark, icon, label
  and description, and option groups under their labels. The component
  supplies the input and the mark.

## Exposed to components

A control creates one field state from its props while it initializes,
and renders inside the engine's frame, which draws the root, label, marker,
error and description from that state. The control says which kind it is,
and the kind decides where its label can go: `box` (every placement),
`plain` (no box to float in, so `floating` is `top`) or `inline` (the label
stays beside it whatever the form says).

What a control gets from the engine (internal, described so specs can refer
to it):

- the resolved `id`, label placement, size, disabled and read-only state,
  and marker; whether the lock is only for the moment (`busy`), and whether
  the control draws what it has for editing (`tools`: not while disabled
  or read-only by design)
- the props for the target element (id, ARIA wiring, disabled, and with a
  floating label the placeholder and `data-field-probe`), given the
  control's placeholder and whether its target is a text input
- the label, error and description parts, already wired
- the hidden input, given a name and a string value: the frame renders it
  inside the root, disabled with the field, and for the form the control
  was given
- reset handling, given the reset target
- `data-filled` and `data-floated`, given whether the control holds a value
  and whether its box is ever visually empty
- a place under the box, at the end of the line, for a part of its own (a
  counter), with its id added to `aria-describedby` after the description
- the text the user put into a server-rendered control before hydration
- for a control that is typed into: the text and its value, the limit, the
  change and commit callbacks with their reasons, and the handling of
  early text and reset, as one piece that `TextInput`, `Textarea`,
  `PasswordInput` and `SearchInput` share; and the look of the input
  itself, as one part of the box's recipe
- the small button that stands in a box (clear, reveal, a stepper): a
  press on it never takes focus from the input
- for a control built on one native checkbox: the state and its binding,
  a press that is refused, a press before hydration, and reset, as one
  piece that `Checkbox` and `Switch` share
- for a group: the props for its root (id, name and description, without
  the states its role does not take), the state every option's input
  carries, and reset for checkboxes or radios, by the inputs a form owns
  or by the form the group stands in
- further axes for the root's recipe (a group's `orientation`)

## To verify when building

- ~~Whether a native `<fieldset>` and `<legend>` can be laid out for every
  label placement in all three engines.~~ Not tried: groups use a group
  role with `aria-labelledby`. See Decisions.
- That an error announced through the [announcer](announcer.md) is heard
  when it appears, changes and reappears, in the screen readers of each
  supported browser.
- That `inputmode` plus `autocomplete` on a plain text input gives the same
  on-screen keyboard and autofill as the typed input it replaces, on iOS
  and Android.
- That the floated position can be derived without script for typed,
  server-rendered and autofilled values. Verified for typed and
  server-rendered values in all three engines. The rule for autofill is the
  browser's own `:autofill`, which no test browser can be made to match.

## Decisions

- **Every control is a field.** v0 had this for `Input`, `Select` and
  `Textarea`, with `Checkbox` duplicating the code and each control
  re-implementing the wiring.
- **Error above description.** v0 had no description at all; putting the
  error first keeps it next to the control.
- **Pressing the label does not open a popup.** It matches a native select
  and avoids popups opening from a stray press on text.
- **Hidden input for anything whose display is not its value.** v0 leaned
  on native inputs to submit; custom controls cannot.
- **Reset does not fire change callbacks.** Parity with native controls. A
  forms layer that needs to know handles the form's own reset.
- **No constraint attributes.** One invalid native input silently blocks a
  whole form's submit when the bubble is suppressed, so the only safe rule
  is never to create the constraint.
- **The floated label sits inside the box, and the box is taller for it**
  (decided 2026-12-01). It is the look v0 has and it suits the current
  styling; the alternative, a label resting on the box's top border at the
  normal height, was considered and set aside. Looked at again on
  2026-12-02 and set aside for these reasons. The box has a fill, so a
  label on the border lies half on the fill and half on whatever is behind
  the field, even with a real gap in the border line. The focus ring is
  drawn outside the box and would run through the label. The label would
  stick out above the box, where a container that clips cuts it off. The
  lower height was the only gain.
- **Marker policy is ambient** (carried from the conventions) and hidden
  labels show no marker; a dense layout that needs the marker uses a
  floating label (D11).

Corrections made while building (D30):

- **`data-floated` is added, and the floated position is decided in CSS.**
  The spec said the position needs no script and did not say how. Reading
  it from `data-filled` alone would leave a label resting over text the
  component has not been told of yet.
- **A library input with a floating label always has a placeholder**, blank
  when none is given, so `:placeholder-shown` tells the browser whether
  there is text.
- **The placeholder and its hiding belong to the engine, behind
  `data-field-probe`** (2026-12-02). They were `TextInput`'s own, found by
  the name of its input part, which left a `Field` around a native input
  with no way to know of text it was not told about. One attribute now
  serves both, and every text control to come.
- **`data-field` holds the instance's generated id.** The client finds the
  server's markup of the same instance by it, which is how text entered
  before hydration is kept. Svelte puts the server's value back otherwise.
- **Reset goes through the element's own default.** A capturing `reset`
  listener on the document gives the element the reset target as its
  default, so the browser's own reset lands on it, and the prop is written
  once the event has run its course. Writing the prop from a listener on
  the form would run before the browser's reset and be undone by it, and
  could not know that a later listener cancelled the reset.
- **`defaultValue` is only the reset target**, stated: an input with
  `defaultValue` and no `value` is empty.
- **`getFieldContext` returns `size` as it is set**, undefined where
  nothing sets one. `Required<FieldContext>` promised a size the engine
  does not have: without one, the density decides.
- **The label element is absent when the field is named by `aria-label`**
  or `aria-labelledby`. The structure table said "always".
- **`start` and `end` center label and control on each other**, whichever
  is taller, so a label beside a slider and a label beside a box both sit
  right.
- **Read-only has a look of its own**: a dashed border and no fill. A
  different fill alone is not painted in forced colors, and a lighter
  border would fall under the 3:1 a control's boundary has to keep.
- **Clear exposes no `aria-keyshortcuts`.** Deleting text is ordinary
  editing; this spec and `TextInput`'s disagreed.
- **A press on the box does not blur a focused target.** Focus is moved on
  `mousedown`, before the browser takes it away, so a control that commits
  on blur does not commit for a press on its own box.

Settled with the second set of controls (2026-12-02):

- **Early text is told apart by the browser, not by comparing texts.**
  The first build took the server's text for the user's whenever it was
  not what the client would write. That holds for plain text and fails
  for anything the client formats: a number a server wrote in its own
  locale was read back as typing, in the browser's locale, and changed
  the value. An input knows what its markup gave it (`defaultValue`) and
  what it holds now; the two differ only when someone typed or the
  browser restored the text.
- **The hidden input belongs to the frame.** A control passes the name,
  the string and the form; it renders no input of its own. `NumberInput`
  is the first to use it.
- **The four text controls share one piece for their text**, and the box
  has one look for its input. Each had begun as a copy of `TextInput`'s.
- **A button in a box is one component**, with an icon or content of its
  own. It is where "a press does not take focus" lives.

Settled with the third set of controls (2026-12-02):

- **A group is a `<div>` with a role, named by `aria-labelledby`.** The
  question left open was whether a `<fieldset>` with a `<legend>` can be
  laid out for every placement. It was decided from the HTML standard and
  not tried in the three engines: the first legend of a fieldset is
  placed by the browser, in the fieldset's top border, whatever layout
  the fieldset has, so a label at the start, at the end or hidden would
  each have to take the legend out of that role. A label that the group
  names by id is placed like any other.
  [`Fieldset`](../components/fieldset.md) stays the native element: its
  legend is always on top.
- **The label has `for` only where the target can take one.** The first
  build wrote `for` on every label, also a group's, where it named a
  `<div>`. A control now says whether its target is labelable; `Field`
  says it does not know, and its label keeps both `for` and
  `aria-labelledby`.
- **An inline control with its label at the start stands at the end of
  the row.** The spec had label and control side by side. A list of
  settings wants its switches in a column at the end.
- **The label of an inline control is no wider than its text.** It is a
  `<label>`, so every part of it toggles. Stretched across the row, a
  press far from the text would toggle too.
- **The frame renders every hidden input**, one per value, for a group as
  for a number.
- **Checked state before hydration** is kept as early text is, and a
  press that should have been refused is put back.
- **Reset for a group goes by its form, not by its inputs.** The radios of
  a `RadioGroup` belong to no form, and a group with no options has no
  input to go by.
- **`Checkbox` and `Switch` share one piece for their state**, and the two
  groups share one list for their options.
- **Whether a control was left is the engine's to say** (`watchLeaving`),
  for `Combobox` and `TagsInput`, which both do something with text that
  was typed and not taken. Focus that moves between the parts of a control
  has not left it, and neither has focus that only went away for a press
  on one of its buttons (Safari) or with the window.
- **A control whose box may change size as it settles is settled when the
  press that left it ends** (`resizes`). A button that moved from under a
  pointer that is down is not clicked. The press is the pointer's or the
  mouse's: a finger is lifted before its tap takes focus away. It is still
  before the click, and what was settled is flushed, so a form that the
  button submits has it.

Corrections made while building `SegmentedControl` (D30):

- **The frame takes attributes for the element around the control**
  (`controlAttributes`), for a control whose box has state of its own: the
  bar of a `SegmentedControl` says whether it scrolls and which edge has
  more beyond it. An attachment goes in under a key of its own.
- **A field's root can be as wide as its control.** The recipe of the
  control says so on the root, and gives the description and the error no
  width of their own (`w-0 min-w-full`), so that they wrap in the control's
  width and add nothing to it.
- **Under a finger a box takes a press a little above and below itself**
  (was F3). The box of a control is as tall as the control height under
  any pointer, 36 px or less, and
  [conventions §11](../../conventions.md#11-responsive-and-touch) asks a
  hit area as tall as the hit target of every interactive element. The box
  is not made taller. With a coarse pointer it has a band as tall as the
  hit target, centered on it and behind what it holds, so a press on the
  text is still a press on the text. A press on the band is a press on the
  box, which moves focus to the control as a press on its padding does. A
  trigger that fills its box (`Select`, `MultiSelect`) reaches as far, and
  opens its list. The band needs a box that does not clip: the rounding of
  a `Textarea` moved from its box to the textarea. A band adds to what an
  ancestor scrolls, as the hit area of a button does. Checked by emulating
  a touch pointer in Chromium against the playground, in both densities: a
  tap 3 px above and below every low box reaches its control.

Found while building the forms package, on 2026-12-06:

- **`readonly="busy"`.** A form locks its controls while it is sent, and
  before it is live, and had only `readonly` to do it with. The first page
  that showed a whole form arrived from the server with every field in
  the read-only look and without its markers, changed at hydration, and
  did the same again for each submission. Nothing about the fields had
  changed either time. The lock stays what it was for the browser and for
  a reader, and the look is kept: [Busy](#busy). A union on the one prop,
  not a second prop, so that there is one lock with one order of
  precedence, and a wiring hands over one thing.
- **What a control draws and what it does are asked separately.** A
  control used to leave out its clear button and its steppers whenever it
  took no edits. `tools` says whether they are drawn, and what they do
  still asks `readonly`. A stepper looks by the limits alone
  (`hasRoom`), and steps only where the control takes edits.
- **`Enter` in a segmented control submits through the form's first
  submit button** (`submitImplicitly`), and not at all while that button
  is disabled, as a browser does for a native input. It called
  `requestSubmit()` on the form before, which no disabled button holds
  back.

- **`RequiredMarker` is a component of its own** (2026-12-07, with the
  editors of `@privaty/ui-tables`). The header of a column that is
  required has to say so, and the label of the control under it may be
  hidden. The table drew the marker by the field's recipe itself at
  first, which was a second copy of the markup; `fields.ssr.test.ts`
  holds the component to what a field writes.

## Acceptance checklist

The engine is built for every control of phase 2. An item that cannot be
shown in a test browser stays open, with what is missing.

- [x] Every form control in the catalogue is built on this engine and has
      identical label, marker, error and description markup.
      (`fields.ssr.test.ts` renders the 22 controls of tier 1.0 on a server
      and compares the frame of each with `TextInput`'s. The one difference
      is meant: a group says "required" in words in its name. A control of
      tier 1.x joins that list when it is built.)
- [x] Ids are stable across server and client; a consumer `id` lands on
      the target and derived ids follow it.
- [x] `aria-describedby` lists consumer ids, the error, then the
      description, and updates as they appear and disappear.
- [x] Each label placement renders correctly on a box control, a group and
      an inline control, with the documented fallbacks.
- [ ] Floating: resting and floated positions are right when empty,
      focused, filled, server-rendered with a value, and autofilled; the
      placeholder shows only while floated. (All but autofilled are
      tested. Autofill cannot be triggered in a test browser.)
- [x] Marker policy `required`, `optional` and `none`, from config and
      from a `Fieldset`.
- [x] An error is announced when it appears and when it changes.
- [x] `name` submits the documented string; empty single values submit an
      empty string; multi-value controls submit one entry per value.
- [x] `disabled` is not submitted; `readonly` is. (For a control that
      submits itself, for the hidden inputs, and inside a `Fieldset`.)
- [x] A native form reset restores the reset target and updates bindings
      without firing `onvaluechange`. (For text, a number behind a hidden
      input, `checked`, and both groups; from the button and from script,
      and left alone when cancelled.)
- [x] No control produces a browser validation bubble or blocks a native
      submit, in any supported browser. (For every control of phase 2, in
      all three engines.)
- [x] A disabled `Fieldset` disables every control inside it.
- [x] Text entered in a server-rendered control before hydration is kept,
      and reported once; text the server wrote is not taken for it. The
      same holds for a checkbox, a switch and an option pressed early.
      (Checked against the playground in all three engines, the text also
      with a browser in another locale than the server; a test page
      cannot hydrate.)
- [x] `readonly="busy"` takes no edits and is drawn as without it, for
      every form control: the same server markup but for what says
      "read-only", no `data-readonly`, the marker kept, and every button
      it keeps does nothing when pressed. (`fields-busy.ssr.test.ts`,
      `field/busy.svelte.test.ts`; each rule was taken out and its test
      failed.)

## Open questions

| #   | Question                                                                                             | Leaning                                                                                |
| --- | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| F2  | Should a field be able to reserve space for one line of error, to avoid layout shift in dense forms? | Not as a prop. A project can set a minimum height on `field.error` through the recipe. |
