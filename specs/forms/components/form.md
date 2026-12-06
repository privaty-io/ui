# Form

Status: Built (2026-12-06) · Tier 1.0 · Phase 3 · v0: `Form`, reworked

## Purpose

The `<form>` element of a form, connected to its
[controller](../controller.md). It turns the element's submit and reset
events into the [validation model](../validation.md)'s submit attempt and
reset, sets the marker policy for the fields inside, moves focus after a
failed submit, and lets the pieces inside it
([`SubmitButton`](./submit-button.md), [`ResetButton`](./reset-button.md),
[`FormError`](./form-error.md), [`HiddenInput`](./hidden-input.md)) find
the controller.

It is the same component whether the controller came from
[`createForm`](../submission.md) or from
[`remoteForm`](../sveltekit.md).

Use something else when:

| Need                                            | Use                                                               |
| ----------------------------------------------- | ----------------------------------------------------------------- |
| A group of fields inside a form, with a heading | Core's [`Fieldset`](../../core/components/fieldset.md)            |
| Controls that save one by one, with no submit   | No form. Bind the controls and save from their callbacks.         |
| One confirmation question                       | Core's [`ConfirmDialog`](../../core/components/confirm-dialog.md) |

## Anatomy

| Part | `data-ui` | Element  | Notes                                 |
| ---- | --------- | -------- | ------------------------------------- |
| Root | `form`    | `<form>` | The target element. Holds `children`. |

## API

### Types

```ts
/** The three policies from core's config, plus the v0 majority rule. */
type FormMarker = "required" | "optional" | "none" | "auto";
```

### Props

Rest props go to the `<form>`. The props type extends `HTMLFormAttributes`.

Redefined or managed names: `form` is the controller (the element has no
such attribute of its own). `action`, `method`, `enctype` and `novalidate`
are set by the component from the backend and cannot be passed. `id` is
the controller's and cannot be passed either; give the controller an `id`
option instead ([controller](../controller.md#creating-a-controller)).

| Prop                 | Type                      | Default  | Notes                                                                                                                        |
| -------------------- | ------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `form`               | `FormController`          | required | From `createForm(…)` or `remoteForm(…)`. Fixed for the component's lifetime.                                                 |
| `marker`             | `FormMarker`              | —        | The marker policy for the fields inside. Not set: the policy around the form applies. See [Markers](#markers).               |
| `validationDebounce` | `number`                  | `400`    | Milliseconds to wait before a validation that needs the server while the user edits. Only a remote form has such validation. |
| `resetOnSuccess`     | `boolean`                 | `true`   | Return to the initial values after a successful submission.                                                                  |
| `focusOnError`       | `boolean`                 | `true`   | After a blocked or rejected submit, focus the first field with a message.                                                    |
| `children`           | `Snippet`                 | required | The controls and buttons.                                                                                                    |
| `class`              | `ClassValue`              | —        | Root.                                                                                                                        |
| `ref`                | `HTMLFormElement \| null` | `null`   | Bindable.                                                                                                                    |

### Snippets

Only `children`.

### Callbacks

| Callback    | Arguments  | Notes                                                                                                                                                                                                                                                                                                                                          |
| ----------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `onsuccess` | `(result)` | After a successful submission, and before the reset when `resetOnSuccess` is on, so the values that were sent can still be read and are kept if the callback throws. `result` is what `submit` resolved to, or the remote function's result. May return a promise; the form counts as submitting until it settles, and the reset waits for it. |
| `onfailure` | `(error)`  | When the submission failed for a reason that is not about the data: the request, an answer that could not be read, or an error thrown by `onsuccess`. May return a promise.                                                                                                                                                                    |

A rejected submission (the server found the data invalid) calls neither.
It is not a failure; its issues are shown at the fields.

Both callbacks are still called for a submission that settles after this
component has unmounted or after `form.reset()`, and a rejection is then
reported through `onfailure`, since there is no form left to show it in
([validation](../validation.md#a-submission-that-outlives-its-form)).

Native handlers (`onsubmit`, `onreset`, `oninput`, …) reach the `<form>`
and run in addition to the component's own handling.

### Exported methods

None. Act on the form through its controller (`form.submit()`,
`form.reset()`).

### Context

```ts
function getForm<Values = unknown, Result = unknown>(): FormController<Values, Result> | undefined;
```

Returns the controller of the nearest surrounding `Form`, or `undefined`.
Called during component initialization. It is how the package's own
pieces find their form, and how a project's custom piece (a save
indicator, a custom submit control) can.

## Behavior

### Connecting

- The component gives the controller its element, the config in effect
  where it is rendered, and its `validationDebounce`, `resetOnSuccess`,
  `focusOnError` and callbacks.
- The backend's form attributes are applied to the element: for a remote
  form its action and whatever the framework attaches to intercept
  submission; for a form made with `createForm` only a submit handler.
  `method="post"` and `novalidate` are always there.
- The element's `id` is the controller's `id`, so buttons and controls
  placed outside it can refer to it, and already could before this
  component rendered.
- A controller is rendered by one `Form` at a time
  ([controller](../controller.md#one-form-one-controller)).
- Once the component has mounted in the browser the form is _live_ and
  `form.ready` is true ([controller](../controller.md#ready)).

### Submitting

Everything that submits a form natively starts a
[submit attempt](../validation.md#submit-attempt): a submit button inside
it or associated with it, `Enter` in a typed-entry control inside it or
associated with it, and `form.submit()`. The native submit never
navigates: the component, or the framework for a remote form, takes it
over.

An attempt is ignored while a submission is in flight, while the form is
not ready, and while the gate of its
[`SubmitButton`](./submit-button.md#the-gate) is closed. The controller
enforces all three, so they hold however the attempt started. The native
submit event of an ignored attempt is cancelled, so nothing reaches the
backend, or the framework behind a remote form.

While a submission is in flight the wired controls take no edits
(`readonly="busy"`: they look as they did) and the
submit button shows and announces the busy state. The form's root is not
marked busy: `aria-busy` on a container holds back the reading of
everything inside it, and the form's labels, values and messages must stay
readable ([announcer](../../core/engines/announcer.md#rules-for-components)).

### After a failed submit

When an attempt is blocked by validation, or rejected by the server, and
`focusOnError` is on:

- Focus moves to the first mounted field, in document order, that shows a
  message. The form focuses the field's target element, the one that
  carries its `id`; core passes focus on to where the control's own
  `focus()` would put it, so a radio group lands on its checked or first
  enabled option without any special case here
  ([field engine](../../core/engines/field.md#ids-and-names)).
- Document order is that of the whole document, so a field whose control
  is outside the form's element takes its place among the others.
- The field is scrolled into view if needed.
- If no field shows a message (only the form's own issues), focus is left
  where it is; [`FormError`](./form-error.md) announces itself.

After a failure (a thrown error) focus is not moved.

### Resetting

A native reset (a [`ResetButton`](./reset-button.md), `form.reset()`) runs
the model's [reset](../validation.md#reset). Core's controls return to
their `defaultValue`, which the wiring keeps equal to the form's initial
values, so the controls and the controller agree. A native reset reaches
associated controls outside the element as well.

### Controls outside the element

Controls, buttons and hidden inputs of this form may be rendered outside
the `<form>` element: a dialog's footer, the cells of a table row whose
form sits in one cell. They belong to the form through the native `form`
attribute, which the [wiring](../wiring.md#controls-outside-the-forms-element)
puts in every spread and which `SubmitButton`, `ResetButton` and
`HiddenInput` set from their `form` prop.

- Their values are validated and sent with the rest.
- `Enter` in an associated typed-entry control submits this form.
- A reset returns them to their initial values.
- They are tracked as mounted fields, count toward `dirty`, show their
  messages and can receive focus after a failed submit.
- They do not inherit what `Form` provides through context: the marker
  policy below, and `getForm()`. Pieces of this package placed outside
  take a `form` prop; fields placed outside get their marker policy from
  whatever surrounds them.

### Markers

`marker` sets the marker policy
([field engine](../../core/engines/field.md#marker)) for every field
inside the form, the same way a `Fieldset` does: `Form` calls core's
`setFieldContext` ([field engine](../../core/engines/field.md#fieldset))
with the policy and nothing else, so it renders no group and leaves
`disabled`, `readonly`, `size` and `labelPlacement` to whatever surrounds
it. A `Fieldset` inside the form can still set its own.

| Value                                | Result                                                                                                                                           |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| not set                              | The policy around the form applies: an outer `Fieldset`, else config `field.marker`.                                                             |
| `"required"`, `"optional"`, `"none"` | That policy.                                                                                                                                     |
| `"auto"`                             | The v0 rule, "mark the minority": if at least half of the form's fields are required, optional fields are marked; otherwise required fields are. |

`auto` counts the fields in the form and how many of them are required
once they are in the document, and again when fields are added or
removed. Until the first count there are no markers, so server-rendered
markup has none and they appear after hydration. The explicit policies
have no such delay.

### Layout

The form stacks its children vertically with one gap. A `<button>` that
is a child of the form keeps its own width and stands at the start; a row
of buttons is a `<div>` of the page's. Anything else is markup inside
`children` or classes on the root.

### Server rendering

Renders the `<form>` with the backend's attributes and the controls with
their initial values. Nothing is validated or submitted on the server by
the component. The form becomes live when the component mounts in the
browser; what a press does before that is the backend's
([`createForm`](../submission.md#before-the-form-is-live),
[`remoteForm`](../sveltekit.md#without-javascript)).

## Keyboard

| Where                                                     | Key     | Action                                                                                                                                                                                                                                                                                                                                                                                |
| --------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A typed-entry control inside, or associated with the form | `Enter` | Commits the value and starts a submit attempt ([field engine](../../core/engines/field.md#form-participation)). As in any native form, nothing happens when the form's submit button is disabled; core's field engine applies the same rule to controls that submit from script, so the gate of a [`SubmitButton`](./submit-button.md#the-gate) cannot be bypassed from a date input. |

Everything else is the controls' own.

## Accessibility

- A native `<form>`. It becomes a landmark only when it is given a name
  (`aria-label` or `aria-labelledby`), as usual.
- `novalidate` is always set, so no browser validation bubble can appear
  even around a hand-written native input.
- Field messages are announced by core when their gate opens: politely,
  with the field's label, through the
  [announcer](../../core/engines/announcer.md). The form's own messages
  are announced by `FormError`. This component adds no live region.
- A failed submit moves focus to the first problem, which is also what
  tells a screen-reader user that the submit did not go through.
- No `aria-busy` on the root. The busy state is conveyed by the submit
  button, which core's `Button` announces.

## Forms

This is the form. What is sent, and in what form, is the backend's: the
controller's typed values for a form made with `createForm`, the form
data of the named controls for a remote form
([the difference table](../backend.md#how-the-two-backends-differ)).

The element always has `method="post"`, so that no submit, however it
comes about, puts values into the address bar.

Nested forms are invalid HTML and are not supported. A form may not be
rendered inside another form's element.

## Styling hooks

**Attributes on the root**: `data-ui="form"`, `data-submitting` while a
submission is in flight, `data-dirty` while the form is dirty, `data-ready`
once `form.ready` is true.

**Recipe** (`recipes.form`):

| Key    | Styles                         |
| ------ | ------------------------------ |
| `base` | The vertical stack and its gap |

**Component tokens**: `--ui-form-gap` (space between the form's children).
It is read with a fallback and never declared, as core requires of
component tokens ([tokens](../../core/foundations/tokens.md#component-tokens)):
the fallback is `Fieldset`'s `--ui-fieldset-gap` and then that token's own
default, so a form and a fieldset space their fields alike unless a
project sets one of them.

The recipe's classes are found by Tailwind through the package's own
stylesheet, `@privaty/ui-forms/theme.css`
([README](../README.md#scope)).

## Configuration

- `defaults.Form` — default props (`marker`, `validationDebounce`,
  `resetOnSuccess`, `focusOnError`).
- `form.resolveMessage` and `form.mapError` in config
  ([controller](../controller.md#configuration)).
- Labels: none of its own.
- Icons: none.

## Usage sketches

```svelte
<script lang="ts">
  const form = createForm({
    initialValues: { name: "", price: null },
    schema: createItemSchema,
    submit: (values) => createItem({ body: values }),
  });
</script>

<Form {form} onsuccess={() => toast("Item created")}>
  <TextInput label="Name" {...form.field("name")} required />
  <NumberInput label="Price" {...form.number("price")} min={0} />
  <FormError />
  <SubmitButton />
</Form>
```

```svelte
<!-- Editing existing data: start from it, keep the values after saving -->
<script lang="ts">
  const form = createForm({
    initialValues: profile,
    submit: (values) => updateProfile({ path: { id: profile.id }, body: values }),
  });
</script>

<Form {form} resetOnSuccess={false} marker="optional" onsuccess={(saved) => form.reset(saved)}>
  …
</Form>
```

```svelte
<!-- The same markup on a SvelteKit remote form -->
<script lang="ts">
  const form = remoteForm(createItem, { schema: createItemSchema });
</script>

<Form {form}>…</Form>
```

```svelte
<!-- In a dialog: the form in the body, its buttons in the footer -->
<Dialog title="New supplier" bind:open>
  <Form {form} onsuccess={() => (open = false)}>…</Form>

  {#snippet footer({ close })}
    <Button onclick={close}>Cancel</Button>
    <SubmitButton {form} />
  {/snippet}
</Dialog>
```

## Decisions

- **The controller is a prop.** v0 took the remote form and a schema and
  built its state inside. The wiring needs the controller in the page's
  script, so the page creates it and the component receives it.
- **One component for both backends.** It reads the controller and the
  attributes the backend hands it, and has no branch of its own on where
  the form submits.
- **Behavior options are props here, not controller options**, so they
  follow config `defaults` and can differ where one controller type is
  rendered in two places.
- **`onfailure`, not `onerror`.** v0's `onerror` reused the name of a
  native event handler, and the model calls this outcome a failure.
  A rejected submission is deliberately not a failure.
- **`marker` on the form.** The conventions make the marker policy a
  form-wide decision; this is where a form makes it.
- **`auto` is not the default.** It cannot be server-rendered. See FO1 in
  the [README](../README.md#open-questions).
- **Focus goes to the first problem.** New in v1. v0 opened the gates and
  left focus on the button. The form only ever focuses a field's target
  element; what that means for each kind of control is core's.
- **Controls may be outside the element.** The native `form` attribute
  already means "this control belongs to that form" for `Enter`, reset and
  form data; the package makes its own state follow the same rule. It is
  what lets a table keep one form per row without wrapping the row.
- **The element's `id` is the controller's.** A control rendered before
  the form's element, or far from it, needs the id when its props are
  created.
- **`novalidate` and `method="post"` always.** Core's controls never
  create native constraints, and this covers native inputs a project
  writes by hand. The method guarantees that values never end up in a
  URL.
- **No `aria-busy` on the form.** The first draft set it while
  submitting. Core's announcer rule forbids it on an element that contains
  text the user needs to hear, and a form contains little else.
- **No `<fieldset>` wrapper for the submitting lock.** The wiring makes
  controls read-only instead. Carried over from v0's rule against
  disabling.
- Carried over from v0: the component listens to the native submit event
  itself, because a backend's own browser-side gate can drop an attempt
  before any callback runs.

Found while building, on 2026-12-06:

- **`onsuccess` is handed the result in the form's own type.** The
  controller has a second type parameter for it, and so has `Form`. A
  remote form's is `Output | undefined`: the framework has no result while
  a redirect is on its way.
- **`action` and `enctype` are written after the rest props.** A form made
  with `createForm` has neither, and a page's `action` would have landed
  on the element.
- **An attempt that is ignored reaches nobody.** While the gate of the
  submit button is closed, neither the backend nor the page's `onsubmit`
  hears of `Enter` or of `form.submit()`.
- **A `<button>` that is a child of the form keeps its own width.** The
  stack is a grid, and a grid stretches its items. The package's buttons
  are meant to be written straight into the form.
- **`auto` marks nothing until it has counted.** A server renders no
  marker under that policy, and the count follows fields that come and go.
- **`Enter` in a segmented date goes by the submit button.** Core
  submitted the form from script there, whatever the button said. It now
  submits through the form's first submit button, as a browser does for a
  native input, and not at all while that button is disabled.
- **The lock looks like nothing.** The first build handed the controls
  `readonly` while the form was sent, and before a form made with
  `createForm` was live. Core draws a read-only field with a dashed box
  and without its marker, its steppers and its clear button, so every
  such form arrived from the server looking read-only and changed its
  look at hydration, and again for the length of every submission. The
  wiring now hands `readonly="busy"`, which core added for this
  ([field](../../core/engines/field.md#decisions)): no edits, and nothing
  drawn differently.

## Acceptance checklist

- [x] Renders a `<form>` with the backend's attributes, `method="post"`,
      `novalidate` and the controller's `id`.
- [x] A submit button, `Enter` in a text field, and `form.submit()` each
      start one submit attempt, and none of them navigates.
- [x] Every transition of the [validation model](../validation.md) is
      reachable through this component (its checklist runs against a
      rendered `Form`), for a controller from each backend.
      _The tests of the validation model and of submitting render a `Form` since this phase, on both backends._
- [x] `onsuccess` receives the result before the reset; `onfailure`
      receives the thrown error; neither fires for a rejection while the
      form is mounted.
      _In the tests of submitting, which render a `Form`._
- [x] The form counts as submitting until a promise returned by
      `onsuccess` settles, and resets only then; if `onsuccess` throws,
      the values are kept.
- [x] After a blocked or rejected submit, focus is on the first field with
      a message, for a text input, a select trigger, a radio group (its
      checked or first enabled option) and a segmented date input;
      `focusOnError={false}` leaves focus alone.
      _Every form control of core, in its journey ([wiring](../wiring.md#decisions)); `focusOnError={false}` in the tests of what is visible._
- [x] With every control rendered outside the form's element: values are
      sent, `Enter` submits, reset restores, messages show, and focus
      after a failed submit lands on the first problem in document order.
      _Every form control of core, in its journey, which runs inside the element and outside it._
- [x] `Enter` in a typed-entry control, native or scripted, does nothing
      while the form's submit button is disabled.
      _A text field here; a segmented date in core, which now submits through the form's first submit button and not at all while that is disabled (Decisions)._
- [x] `marker` sets the policy for fields inside and not outside; an inner
      `Fieldset` can override it; `auto` marks the minority and recounts
      when fields are added or removed.
- [x] `data-submitting`, `data-dirty` and `data-ready` follow the state;
      the root never has `aria-busy`.
- [ ] An attempt started by `Enter` or by `form.submit()` is ignored while
      the `SubmitButton`'s gate is closed, also when that button is only
      marked `aria-disabled` (inside a core `Toolbar`).
      _Everything but the `Toolbar`, which is tier 1.x of core. The gate is the controller's and asks no attribute, which is what the tests hold._
- [x] `getForm()` returns the controller inside and `undefined` outside.
- [x] A consumer `onsubmit` handler runs as well.
- [x] Rest props, `class` and `ref` reach the `<form>`; `action` and
      `method` cannot be overridden.
- [x] Server-renders with initial values and hydrates without warnings;
      `form.ready` turns true when the component has mounted.
      _On a server in `pieces.ssr.test.ts`; hydration against the playground on a dev server, in three browsers, by the kept check (`pnpm --filter checks forms`)._

## Open questions

| #    | Question                                                                                            | Leaning                                                                                     |
| ---- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| FO14 | Should there be an `onrejected` callback, for projects that log or react to server-side rejections? | Not in 1.0. The issues are in `form` state; add the callback when someone needs the moment. |
