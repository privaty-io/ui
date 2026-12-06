# ResetButton

Status: Built (2026-12-06) · Tier 1.0 · Phase 3 · v0: `Reset`, reworked

## Purpose

Returns a form to its initial values. A core
[`Button`](../../core/components/button.md) that is only available when
there is something to undo.

Use something else when:

| Need                                            | Use                                                                 |
| ----------------------------------------------- | ------------------------------------------------------------------- |
| Leaving the form (closing a dialog, going back) | A plain `Button` with its own handler. Cancel is not reset.         |
| Clearing one field                              | The control's own clear affordance.                                 |
| Resetting to other values from code             | `form.reset(values)` on the [controller](../controller.md#actions). |

## Anatomy

| Part | `data-ui`      | Element    | Notes                                                         |
| ---- | -------------- | ---------- | ------------------------------------------------------------- |
| Root | `reset-button` | `<button>` | The target element. The root of the core `Button` it renders. |

It wraps exactly one core `Button`: the root carries this component's
name and the parts inside keep `Button`'s
([conventions §7](../../conventions.md#7-styling-hooks),
[`Button` anatomy](../../core/components/button.md#anatomy)).

## API

### Types

None.

### Props

Rest props go to the `Button`; every `Button` prop works. The props type
extends `Button`'s.

Redefined or fixed names: `type` is always `"reset"` and cannot be passed.
`form` is the controller, not the native attribute.

| Prop       | Type                     | Default                    | Notes                                                                                                                                 |
| ---------- | ------------------------ | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `form`     | `FormController \| null` | the surrounding form       | Needed only when the button is rendered outside its `Form`. `null`: no form at the moment; the button is disabled, without a warning. |
| `disabled` | `boolean`                | `false`                    | Disables it in addition to "nothing to reset".                                                                                        |
| `children` | `Snippet`                | `labels.resetButton.label` | The label.                                                                                                                            |

`variant` keeps `Button`'s default, `"secondary"`.

### Snippets

Only `children`.

### Callbacks

None of its own. Native handlers pass through to the button.

### Exported methods

None.

## Behavior

- **Disabled while pristine** (`form.dirty` is false) and **while the form
  is submitting**. A form is pristine until its first edit, so the button
  is also disabled before the form is live.
- **Pressing it** fires a native reset of the form, which runs the
  model's [reset](../validation.md#reset): initial values restored, every
  gate closed, the submit error and server issues cleared, one silent
  validation.
- It asks no confirmation. A form where a mistaken reset is costly should
  not offer one.
- It behaves the same for a form made with `createForm` and for a remote
  form.
- **Outside the form's element**, a `form` prop associates it through the
  native `form` attribute. `form={null}` renders it disabled and inert
  with no warning, as on [`SubmitButton`](./submit-button.md#outside-the-forms-element).
  Without a `form` prop and without a surrounding `Form`, it renders a
  plain disabled button and warns in development.

## Keyboard

As [`Button`](../../core/components/button.md#keyboard).

## Accessibility

As `Button`. A disabled reset button is reported as unavailable; that is
accurate, since there is nothing to reset.

## Forms

`type="reset"`. Resets the surrounding form, or the form given by the
`form` prop.

## Styling hooks

**Attributes on the root**: `data-ui="reset-button"`, plus `Button`'s own.
No recipe and no tokens of its own: the look is `recipes.button`.

## Configuration

- `defaults.ResetButton` — default props.
- Labels: `labels.resetButton.label` ("Reset").
- Icons: none.

## Usage sketches

```svelte
<SubmitButton />
<ResetButton />

<ResetButton variant="ghost">Discard changes</ResetButton>
```

## Decisions

- **Renamed from `Reset`** to follow the `…Button` suffix.
- **A native reset, not a method call.** Carried over from v0. The form's
  reset event is the one path, so a native reset from anywhere behaves the
  same.
- **Disabled while pristine.** Carried over: there is nothing to undo.
- **Never throws** outside a form; it warns. `form={null}` is a normal
  state and does not warn.
- **Its own `data-ui` on the root**, as on `SubmitButton`.

## Acceptance checklist

- [x] Renders a core `Button` with `type="reset"`; every `Button` prop
      passes through. The root is `data-ui="reset-button"`.
- [x] Disabled while pristine and while submitting; enabled as soon as a
      field differs from its initial value, and disabled again when it is
      edited back.
- [x] Pressing it restores every wired control, of every kind, and closes
      all gates, with a controller from either backend.
      _The press on text fields here, on both backends; every kind of control through the form's native reset, in its journey ([wiring](../wiring.md#decisions))._
- [x] The default label comes from `labels.resetButton.label`.
- [x] Works outside the form's element with a `form` prop.
- [x] Outside any form and without a `form` prop: disabled, with a
      development warning.
- [x] With `form={null}`: disabled, no warning.

## Open questions

None.
