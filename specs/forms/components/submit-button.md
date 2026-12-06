# SubmitButton

Status: Built (2026-12-06) · Tier 1.0 · Phase 3 · v0: `Submit`, reworked

## Purpose

The button that submits a form. It is a core
[`Button`](../../core/components/button.md) that knows its form: busy while
the form submits, and optionally disabled until there is something valid
to send.

Use something else when:

| Need                                            | Use                                                                                                                                                     |
| ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| An icon-only submit (a table row's save action) | Core's `IconButton` with `type="submit"`, `loading={form.submitting}`, `disabled={!form.ready}` and the gate of your choice from the controller's state |
| A second action that submits something else     | A plain `Button` with its own handler. One form has one submit.                                                                                         |
| Returning to the initial values                 | [`ResetButton`](./reset-button.md)                                                                                                                      |

## Anatomy

| Part | `data-ui`       | Element    | Notes                                                         |
| ---- | --------------- | ---------- | ------------------------------------------------------------- |
| Root | `submit-button` | `<button>` | The target element. The root of the core `Button` it renders. |

It wraps exactly one core `Button`. As
[conventions §7](../../conventions.md#7-styling-hooks) sets for such a
component, the root carries this component's name and the parts inside
keep `Button`'s names (`button.icon`, `button.label`, `button.spinner`,
[`Button` anatomy](../../core/components/button.md#anatomy)).

## API

### Types

```ts
type SubmitButtonEnabledWhen = "dirty-and-valid" | "valid" | "always";
```

### Props

Rest props go to the `Button`, so every `Button` prop works (`size`,
`icon`, `tone`, `class`, `classes`, `ref`, …). The props type extends
`Button`'s.

Redefined or fixed names: `type` is always `"submit"` and cannot be
passed. `form` is the controller, not the native attribute.

| Prop          | Type                      | Default                     | Notes                                                                                                                                                                             |
| ------------- | ------------------------- | --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `enabledWhen` | `SubmitButtonEnabledWhen` | `"dirty-and-valid"`         | The gate. See [The gate](#the-gate).                                                                                                                                              |
| `form`        | `FormController \| null`  | the surrounding form        | Needed only when the button is rendered outside its `Form` (a dialog footer). `null` means "no form at the moment": see [Outside the form's element](#outside-the-forms-element). |
| `variant`     | `ButtonVariant`           | `"primary"`                 | `Button`'s default is `secondary`; a submit is the main action.                                                                                                                   |
| `disabled`    | `boolean`                 | `false`                     | Disables it in addition to the gate.                                                                                                                                              |
| `loading`     | `boolean`                 | `false`                     | Shows it busy in addition to "the form is submitting".                                                                                                                            |
| `children`    | `Snippet`                 | `labels.submitButton.label` | The label.                                                                                                                                                                        |

### Snippets

Only `children`.

### Callbacks

None of its own. Submission outcomes are reported on
[`Form`](./form.md#callbacks). Native handlers pass through to the button.

### Exported methods

None.

## Behavior

### The gate

| `enabledWhen`       | Enabled when                   |
| ------------------- | ------------------------------ |
| `"dirty-and-valid"` | `form.dirty` and `form.valid`. |
| `"valid"`           | `form.valid`.                  |
| `"always"`          | Always.                        |

- A gated button is natively disabled: not focusable, and `Enter` in a
  field does not submit, as in any form whose submit button is disabled.
  That holds for every typed-entry control, including the ones that submit
  from script (a segmented date input): core's
  [field engine](../../core/engines/field.md#form-participation) makes
  them follow the native rule.
- The gate does not rest on the button being natively disabled. The button
  registers its gate with the controller while it is mounted, and the
  controller ignores every submit attempt while the gate is closed
  ([validation](../validation.md#submit-attempt)): `Enter`, a press, and
  `form.submit()` alike. So the gate also holds where core keeps a
  disabled button focusable and only marks it `aria-disabled`, as inside a
  [`Toolbar`](../../core/components/button.md#behavior). The gate is
  closed when `enabledWhen` says so, when the `disabled` prop is set, and
  while the form is not ready.
- A form normally has one `SubmitButton`. With several mounted for the
  same form, an attempt is ignored only while all of their gates are
  closed.
- `valid` is about the rules that run in the browser
  ([controller](../controller.md#state)). It is current on every edit and,
  with a schema, from the moment the form is live. Without a schema it is
  always true, so `"dirty-and-valid"` then means "dirty".
- Issues the server reported never close the gate. A form that was
  rejected can always be sent again.
- With `"always"`, pressing the button on an invalid form is a blocked
  [submit attempt](../validation.md#submit-attempt): every message becomes
  visible and focus moves to the first problem. That is the way to tell
  the user what is missing.

### Before the form is live

The button is also disabled while `form.ready` is false
([controller](../controller.md#ready)), whatever `enabledWhen` says.

- A form made with [`createForm`](../submission.md#before-the-form-is-live)
  can only be submitted by script, so its button is disabled, and looks
  disabled, until the form's `Form` has mounted in the browser. A disabled
  default button also keeps `Enter` from submitting natively in that
  window.
- A [remote form](../sveltekit.md) is ready from the start, so its button
  is never held back for this reason.
- Server markup and the browser's first render agree; the button enables
  itself after mount, with no mismatch.

### While submitting

The button is in `Button`'s
[loading state](../../core/components/button.md#behavior): spinner, same
width, still focusable, activation ignored. It is not disabled, so focus
is not lost.

### Outside the form's element

With a `form` prop the button is associated with the form's element
through the native `form` attribute, so it submits that form and is its
default button for `Enter`.

`form={null}` is a valid state, not a mistake: the place that renders the
button has no form right now (a table with no row being edited). The
button then renders disabled and inert, with no warning. The development
warning is for the other case: no `form` prop at all and no surrounding
`Form`, where it also renders a plain disabled submit button.

## Keyboard

As [`Button`](../../core/components/button.md#keyboard).

## Accessibility

- As `Button`. The name is the label.
- Busy is conveyed by `aria-busy` and `aria-disabled`, from `Button`.
- A gated button is `disabled`, so assistive technology reports it as
  unavailable; nothing explains why. See FO2.

## Forms

`type="submit"`. It submits the surrounding form, or the form given by the
`form` prop. A busy button does not submit
([`Button`](../../core/components/button.md#forms)).

## Styling hooks

**Attributes on the root**: `data-ui="submit-button"`, plus `Button`'s
own (`data-variant`, `data-tone`, `data-size`, `data-loading`).

No recipe and no tokens of its own: the look is `recipes.button`. A style
that should reach submit buttons only selects the root's `data-ui`.

## Configuration

- `defaults.SubmitButton` — default props (`enabledWhen`, `variant`,
  `size`).
- Labels: `labels.submitButton.label` ("Submit").
- Icons: none of its own (`spinner` through `Button`).

## Usage sketches

```svelte
<SubmitButton />

<SubmitButton icon={SaveIcon}>Save changes</SubmitButton>

<!-- Always pressable: an invalid submit shows what is wrong -->
<SubmitButton enabledWhen="always">Create account</SubmitButton>

<!-- In a dialog footer, outside the form's element -->
<SubmitButton {form}>Add supplier</SubmitButton>
```

## Decisions

- **Renamed from `Submit`** to follow the `…Button` suffix.
- **A `Button`, entirely.** v0 rebuilt the spinner, the busy state and the
  accessible name by hand. Core's `Button` has `loading` now.
- **Loading, not disabled, while submitting.** v0 disabled the button,
  which drops focus.
- **No `submittingLabel`.** `Button` keeps its label and width while
  busy; swapping the text made the button jump.
- **`enabledWhen` replaces `disabledUntil`.** Same three behaviors; the
  name says what turns the button on, and `"none"` became `"always"`.
- **The v0 default gate is kept** (`"dirty-and-valid"`), pending FO2.
- **Server issues never close the gate.** The form cannot tell whether
  the user has dealt with them; only another submit can.
- **The controller enforces the gate, not the `disabled` attribute.** Core
  keeps a disabled button focusable in a toolbar, and `form.submit()`
  never touches the button at all. A gate that only existed as an
  attribute would have two ways around it.
- **Disabled until the form can submit.** A button that looks ready and
  does nothing is worse than one that looks disabled for a moment. It
  follows `form.ready`, so the button needs no knowledge of the backend.
- **A `form` prop for buttons outside the element.** Dialog footers are
  outside the body's `<form>`; the native `form` attribute is the right
  tool and needs the form's id, which the controller knows.
- **Never throws.** v0 threw outside a `Form`; components warn instead
  ([conventions §6](../../conventions.md#6-the-element-contract)).
- **`form` accepts `null`.** A table's toolbar renders its buttons whether
  or not a row is open; a warning each time no editor is open would be
  noise about a normal state.
- **Its own `data-ui` on the root.** The first draft kept `Button`'s and
  added `data-form-action`. One name per component is the rule for a
  component that wraps another, and it makes the extra attribute
  unnecessary.

Found while building, on 2026-12-06:

- **The gate is a function the button hands the controller**, kept in
  `gates` of the form's core while the button is in the page. A form with
  two submit buttons is open while one of them is.
- **A remote form's button is off in the server's markup under the
  default gate.** The form is ready, but it is pristine, and
  `"dirty-and-valid"` asks for an edit. With `enabledWhen="always"` it is
  on from the first paint. The package promises nothing for a page whose
  script never runs ([README](../README.md#scope)), so this was left as
  the gate has it; it is one more argument in FO2.
- **Its own `loading` and `disabled` add to the form's.** Either one keeps
  a press from submitting, and `disabled` closes the gate for `Enter` as
  well.

## Acceptance checklist

- [x] Renders a core `Button` with `type="submit"` and `variant="primary"`
      by default; every `Button` prop passes through. The root is
      `data-ui="submit-button"` and the inner parts keep `Button`'s
      names.
- [x] Each `enabledWhen` value gates as in the table, updating on every
      edit.
- [x] A server issue left from a rejection does not disable the button.
- [x] For a form made with `createForm`: disabled in server markup and
      until the `Form` has mounted, then enabled as the gate allows, with
      no hydration warning. For a remote form: not held back.
      _On a server in `pieces.ssr.test.ts`, in the browser once the form is live, and hydration by the kept check._
- [x] While the form submits: loading, focusable, a second activation
      does nothing.
- [x] The default label comes from `labels.submitButton.label`;
      `children` replaces it.
- [ ] While the gate is closed, `Enter` does not submit from a text input
      or from a segmented date input, `form.submit()` does nothing, and a
      button inside a core `Toolbar` (focusable, `aria-disabled`) does not
      submit when activated.
      _Everything but the `Toolbar`, which is tier 1.x of core. A segmented date is tested in core (`date-input-form.svelte.test.ts`)._
- [x] With a `form` prop outside the form's element, it submits that form
      and `Enter` in a field uses it as the default button.
- [x] Outside any form and without a `form` prop: disabled, with a
      development warning, no throw.
- [x] With `form={null}`: disabled, no warning; it starts working when a
      controller is passed.
- [x] `disabled` and `loading` props combine with the form's state.

## Open questions

| #   | Question                                                       | Leaning                                                                                                                                                                                                                                                                 |
| --- | -------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FO2 | Default `enabledWhen`: `"dirty-and-valid"` (v0) or `"always"`? | Keep v0's for now. A disabled submit cannot say what is missing, and untouched fields show no message, so `"always"` plus focus-on-error is arguably the better default, more so for a form without a schema, whose only rules are the API's. Decide in the playground. |
