# Field engine

Status: Approved · Tier 1.0 · Phase 2 · v0: `FieldFrame` plus code repeated
in each control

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
| Label       | `field.label`         | `<label>` (group: see [Groups](#groups)) | Always; visually hidden for `hidden`.                                      |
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
- Pressing an empty part of the box focuses the target.
- A built-in button that repeats an editing key of the target (clear,
  which is `Backspace` or `Delete`; the steppers, which are the arrow keys)
  is not a tab stop. Every other built-in button is one: a button that
  opens a popup (the calendar or clock button of a picker) and a button
  with no key at all (reveal password). A sighted keyboard user must be
  able to reach what they can see, unless the key for it is the obvious
  one. All built-in buttons have an accessible name from config and meet
  the hit target minimums; a button that is not a tab stop exposes its key
  through `aria-keyshortcuts` on the target.

## Attributes

On the root, for styling:

| Attribute              | Present when                                        |
| ---------------------- | --------------------------------------------------- |
| `data-field`           | Always.                                             |
| `data-label-placement` | Always; the placement actually used after fallback. |
| `data-filled`          | The control holds a value.                          |
| `data-invalid`         | `invalid`.                                          |
| `data-disabled`        | `disabled`.                                         |
| `data-readonly`        | `readonly`.                                         |
| `data-required`        | `required`.                                         |
| `data-size`            | `size` is set.                                      |

On the target element, for assistive technology: `aria-invalid`,
`aria-required`, `aria-readonly` where the role allows it,
`aria-describedby`, and native `disabled` (or `aria-disabled` on elements
that cannot be natively disabled).

## Ids and names

- The base id is the `id` prop, or one generated per instance that is
  identical on server and client. It goes on the target element.
- Derived ids: `<id>-label`, `<id>-description`, `<id>-error`.
- **Name.** The label is associated with `for` when the target is a
  labelable element, and with `aria-labelledby` otherwise. `aria-label` or
  `aria-labelledby` passed by the consumer replaces the visible label as
  the name; the `label` prop may then be omitted.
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

| Placement  | Layout                                                                                   |
| ---------- | ---------------------------------------------------------------------------------------- |
| `top`      | Label above the control.                                                                 |
| `start`    | Label and control in a row, label first. Messages align with the control, not the label. |
| `end`      | The same, control first.                                                                 |
| `floating` | Label inside the box. See below.                                                         |
| `hidden`   | Label rendered for assistive technology only. No marker is visible.                      |

With `start`, the label column's width is the token
`--ui-field-label-width` (default: fits the content), so a form can align
its labels by setting one variable on an ancestor.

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
  overlap.
- **Marker.** Follows the label in both positions.
- **Height.** The box uses `--ui-control-floating-height`, the same on
  every box control, so floating fields line up with each other.
- **No script needed for the first paint.** A server-rendered field with a
  value shows the floated label immediately, and a field the browser
  autofills floats its label.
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
  text `labels.field.requiredText` ("required") instead.
- Disabled and read-only fields show no marker.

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
- **Ranges.** A range control takes `startName` and `endName` instead of
  `name` and submits two fields.
- **`form`.** A `form` attribute passed to the control reaches the element
  that submits, so a control can belong to a form elsewhere on the page.
- **`disabled`** controls are not submitted. **`readonly`** and
  **`loading`** controls are.
- **Reset.** On a native reset of the owning form, the control writes its
  reset target to `value` (or `checked`): `defaultValue` if given (the
  prop's value at the time of the reset, not at mount, so a form can move
  the target after a save), else the value at mount. Bindings see the change. Like a native control, it does
  not fire `onvaluechange` for a reset.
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
  readonly?: boolean;
  size?: Size;
  labelPlacement?: LabelPlacement;
  marker?: "required" | "optional" | "none";
}

function setFieldContext(values: FieldContext | (() => FieldContext)): void;

/** The ambient values in effect here, with config applied. Reads stay reactive. */
function getFieldContext(): Required<FieldContext>;
```

Called during component initialization; a function keeps the values
reactive. Calls nest: unset keys fall through to the context around it.

`getFieldContext` is for a container that has to act on the policy itself:
a table that marks required columns in its header reads the marker policy
set around it instead of asking for it again.

## Groups

`CheckboxGroup`, `RadioGroup` and other group controls are fields whose
label names a group:

- The root is the group element, with a group role and the label as its
  name.
- The description and error are linked to the group element, and the
  error also to each focusable item inside it (each checkbox, each radio,
  the first segment of a segmented control, the grid of a `Calendar`). A description on a group is
  not read reliably when focus lands on a child, and an item announced as
  invalid needs its reason.
- `disabled`, `readonly`, `required` and `invalid` apply to the group as a
  whole.
- Each item inside has its own inline label and is not itself a field.

## Exposed to components

What a control gets from the engine (internal, described so specs can refer
to it):

- the resolved `id`, label placement, size, disabled and read-only state,
  and marker
- the props for the target element (id, ARIA wiring, disabled)
- the label, error and description parts, already wired
- the hidden input, given a string value
- reset handling, given the reset target
- `data-filled`, given whether the control holds a value

## To verify when building

- Whether a native `<fieldset>` and `<legend>` can be laid out for every
  label placement in all three engines; otherwise groups use a group role
  with `aria-labelledby`.
- That an error announced through the [announcer](announcer.md) is heard
  when it appears, changes and reappears, in the screen readers of each
  supported browser.
- That `inputmode` plus `autocomplete` on a plain text input gives the same
  on-screen keyboard and autofill as the typed input it replaces, on iOS
  and Android.
- That the floated position can be derived without script for typed,
  server-rendered and autofilled values.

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
  normal height, was considered and set aside.
- **Marker policy is ambient** (carried from the conventions) and hidden
  labels show no marker; a dense layout that needs the marker uses a
  floating label (D11).

## Acceptance checklist

- [ ] Every form control in the catalogue is built on this engine and has
      identical label, marker, error and description markup.
- [ ] Ids are stable across server and client; a consumer `id` lands on
      the target and derived ids follow it.
- [ ] `aria-describedby` lists consumer ids, the error, then the
      description, and updates as they appear and disappear.
- [ ] Each label placement renders correctly on a box control, a group and
      an inline control, with the documented fallbacks.
- [ ] Floating: resting and floated positions are right when empty,
      focused, filled, server-rendered with a value, and autofilled; the
      placeholder shows only while floated.
- [ ] Marker policy `required`, `optional` and `none`, from config and
      from a `Fieldset`.
- [ ] An error is announced when it appears and when it changes.
- [ ] `name` submits the documented string; empty single values submit an
      empty string; multi-value controls submit one entry per value.
- [ ] `disabled` is not submitted; `readonly` is.
- [ ] A native form reset restores the reset target and updates bindings
      without firing `onvaluechange`.
- [ ] No control produces a browser validation bubble or blocks a native
      submit, in any supported browser.
- [ ] A disabled `Fieldset` disables every control inside it.

## Open questions

| #   | Question                                                                                             | Leaning                                                                                |
| --- | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| F2  | Should a field be able to reserve space for one line of error, to avoid layout shift in dense forms? | Not as a prop. A project can set a minimum height on `field.error` through the recipe. |
