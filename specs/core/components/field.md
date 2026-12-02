# Field

Status: Approved · Tier 1.0 · Phase 2 · v0: `FieldFrame`, reworked

## Purpose

The label, marker, description and error frame that every form control in
the library has built in, offered on its own for wrapping a control the
library does not provide: a third-party editor, a project's own widget, a
bare native element.

`Field` is the public face of the [field engine](../engines/field.md). A
control wrapped in it looks and reads exactly like a `TextInput` or a
`Select` next to it.

Use something else when:

| Need                                      | Use                                  |
| ----------------------------------------- | ------------------------------------ |
| A control the library already has         | That control. It is already a field. |
| One label over several controls           | [`Fieldset`](./fieldset.md)          |
| A message that is not tied to one control | `Alert`                              |

## Anatomy

| Part        | `data-ui`           | Element                                 | Notes                                                         |
| ----------- | ------------------- | --------------------------------------- | ------------------------------------------------------------- |
| Root        | `field`             | `<div>`                                 | The target element. Carries `data-field`. Takes `class`.      |
| Label       | `field.label`       | `<label>`                               | Visually hidden for `labelPlacement="hidden"`.                |
| Marker      | `field.marker`      | `<span>`                                | Inside the label, when the marker policy says so.             |
| Control     | `field.control`     | `<div>`                                 | Wraps `children`. With `variant="box"` it is the visible box. |
| Error       | `field.error`       | `<div>`, or `<ul>` for several messages | Only when there is an error.                                  |
| Description | `field.description` | `<div>`                                 | Only when `description` is given.                             |

The wrapped control is the consumer's and has no `data-ui` name.

## API

### Types

```ts
type FieldVariant = "plain" | "box";

/** What the wrapped control must receive. Spread it whole. */
interface FieldControlProps {
  id: string;
  "aria-labelledby"?: string;
  "aria-label"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: true;
  "aria-required"?: true;
  disabled?: true;
  readonly?: true;
}

/** The argument of the `children` snippet. */
interface FieldControlArgs {
  props: FieldControlProps;
  invalid: boolean;
  required: boolean;
  disabled: boolean;
  readonly: boolean;
  /** Whether a floating label is currently in its floated position. */
  floated: boolean;
}
```

### Props

Rest props go to the root `<div>`, with one exception: `aria-label`,
`aria-labelledby` and `aria-describedby` passed to `Field` are delivered to
the control through `props`, because that is the element they describe.

**From the [field contract](../../conventions.md#8-the-field-contract)**,
unchanged: `label`, `labelPlacement`, `description`, `error`, `invalid`,
`required`, `disabled`, `readonly`, `size`, `class`, `classes`.

Not taken: `name`, `value`, `defaultValue`. The wrapped control owns its
value and its form participation.

**Its own, or different here:**

| Prop       | Type                                                        | Default   | Notes                                                                                        |
| ---------- | ----------------------------------------------------------- | --------- | -------------------------------------------------------------------------------------------- |
| `id`       | `string`                                                    | generated | The id of the control. It reaches the control through `props`; it is not put on the root.    |
| `variant`  | `FieldVariant`                                              | `"plain"` | `plain`: the control brings its own look. `box`: the control area is drawn as a library box. |
| `filled`   | `boolean`                                                   | `false`   | Whether the wrapped control currently holds a value. `Field` cannot see it, so it is told.   |
| `children` | `Snippet<[FieldControlArgs]>`                               | required  | Renders the control. See Snippets.                                                           |
| `classes`  | parts: `label`, `marker`, `control`, `description`, `error` | —         |                                                                                              |
| `ref`      | `HTMLDivElement \| null`                                    | `null`    | Bindable. The root.                                                                          |

### Snippets

| Snippet    | Argument                                                    | Notes                                      |
| ---------- | ----------------------------------------------------------- | ------------------------------------------ |
| `children` | `{ props, invalid, required, disabled, readonly, floated }` | Required. Works inline or as an attribute. |

- `props` is a `FieldControlProps`. Spread all of it onto exactly one
  focusable element, or onto a component that forwards rest props to one.
  It carries the id, the name and description wiring, and the state
  attributes.
- `invalid`, `required`, `disabled` and `readonly` are the resolved
  booleans (after any surrounding `Fieldset`), for controls that take them
  under other names.
- `floated` is `true` while a floating label is in its floated position or
  the placement is not `floating`. A control shows its placeholder only
  while `floated` is `true`.

### Callbacks

None. The wrapped control reports its own changes.

### Exported methods

| Method    | Notes                                      |
| --------- | ------------------------------------------ |
| `focus()` | Focuses the element that received `props`. |

## Behavior

Everything in the [field engine](../engines/field.md) applies: structure,
ids, label placement, marker, errors and their announcement. What is
specific to `Field`:

### The wrapped control

- It must put `props` on one focusable element. Development warning when,
  after mounting, no element inside carries the id.
- It must not draw a label or an error of its own.
- It honors `disabled` and `readonly`. A native form element gets both from
  `props`; anything else reads them from the snippet argument.
- Pressing the label focuses the element that received `props`. For a
  native labelable element that is the browser's doing; for any other
  element `Field` does it.

### Naming

`props` always names the control: `aria-labelledby` pointing at the label,
or the `aria-label` / `aria-labelledby` that was passed to `Field`. The
label also has `for`, so both labelable and non-labelable elements are
covered without the consumer saying which it is.

### Variants

| Variant | The control area                                                                                                                                                                                                                               |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `plain` | No border, background or padding. For controls with their own chrome, or with none (a rating, a slider).                                                                                                                                       |
| `box`   | Drawn with the shared `control` recipe: border, background, radius, padding, height for the size, invalid, disabled and read-only appearance, and the focus ring while focus is inside. Pressing an empty part of the box focuses the control. |

A control placed in a `box` should be chromeless: no border, background or
outline of its own, and it should fill the box.

### Label placement

`top`, `start`, `end` and `hidden` work with both variants. `floating`
works with `variant="box"`; with `plain` there is no box to float in and it
renders as `top`.

### What a control must do to support `floating`

1. Be wrapped with `variant="box"`.
2. Report whether it holds a value through `filled`. The label rests while
   `filled` is `false` and focus is outside the box, and is floated
   otherwise. A control whose area is never visually empty passes
   `filled` permanently.
3. Leave the box's own padding alone. The box reserves the room at the top
   for the floated label.
4. Show its placeholder only while the snippet's `floated` is `true`.
5. Have a transparent background, so the resting label shows through.

### Inside a `Fieldset`

`Field` takes `disabled`, `readonly`, `size`, `labelPlacement` and the
marker policy from a surrounding [`Fieldset`](./fieldset.md), as every
library control does.

## Keyboard

None of its own. The wrapped control defines its keys.

## Accessibility

- Per the [field engine](../engines/field.md#ids-and-names): the control is
  named by the label, described by the error and then the description, and
  carries `aria-invalid` and `aria-required` when they apply.
- `props` carries native `disabled` and `readonly`. On an element that
  supports neither, the consumer maps the snippet's booleans to
  `aria-disabled` and `aria-readonly`.
- The error is announced politely, with the field's label, when it appears
  or changes, through the [announcer](../engines/announcer.md).
- Development warning: no `label` and no `aria-label` / `aria-labelledby`.

## Forms

None. `Field` renders no hidden input and does not handle reset; the
wrapped control submits and resets itself.

The rule against browser validation bubbles
([field engine](../engines/field.md#no-browser-validation)) is the wrapped
control's to follow. `Field` never adds a constraint attribute, and it
cannot remove one the consumer wrote.

## Styling hooks

**Attributes on the root**: `data-ui="field"`, `data-variant`, and the
field attributes: `data-field`, `data-label-placement`, `data-filled`,
`data-invalid`, `data-disabled`, `data-readonly`, `data-required`,
`data-size` when `size` is set.

**Recipe**: `Field` has no recipe of its own. It renders the two shared
recipes every form control uses:

| Recipe            | Keys                                                                                                                                                   |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `recipes.field`   | `base`; `placements.top` / `start` / `end` / `floating` / `hidden`; `parts.label`, `parts.marker`, `parts.control`, `parts.description`, `parts.error` |
| `recipes.control` | Applied to `field.control` when `variant="box"`.                                                                                                       |

**Component tokens**: `--ui-field-label-width` (the label column for
`labelPlacement="start"`; default fits the content). The gap between the
parts is the global `--ui-field-gap`.

## Configuration

- `defaults.Field` — default props.
- `field.labelPlacement` and `field.marker` in
  [config](../foundations/config.md#field).
- Labels: `labels.field.required` ("*"), `labels.field.optional`
  ("(optional)"), `labels.field.requiredText` ("required", the visually
  hidden text for a control whose role cannot carry `aria-required`).
- Icons: none.

## Usage sketches

```svelte
<!-- A third-party control with its own look -->
<Field label="Accent color" description="Used for buttons and links" error={errors.accent}>
  {#snippet children({ props, disabled })}
    <ColorWell {...props} bind:value={accent} {disabled} />
  {/snippet}
</Field>
```

```svelte
<!-- A chromeless editor in a library box, with a floating label -->
<Field label="Notes" variant="box" labelPlacement="floating" filled={notes.length > 0} required>
  {#snippet children({ props, floated })}
    <RichText {...props} bind:value={notes} placeholder={floated ? "Write something" : ""} />
  {/snippet}
</Field>
```

```svelte
<!-- The snippet defined once and passed as an attribute -->
{#snippet rangeControl({ props })}
  <input type="range" {...props} bind:value={volume} />
{/snippet}

<Field label="Volume" children={rangeControl} />
```

## Decisions

- **Renamed from `FieldFrame`** (D9). It is the field.
- **The snippet is `children`, not `control`.** v0 named it `control`. The
  control is the field's main content, and `children` always means that.
- **One `props` bag instead of loose ids.** v0 handed the snippet
  `{ id, errorsId }` and left the ARIA wiring to the caller, so each
  wrapped control did it slightly differently.
- **`aria-labelledby` is always in the bag**, next to the label's `for`.
  `Field` cannot know whether the consumer's element is labelable, and the
  two do not conflict.
- **`variant` chooses whether the library draws the box.** `Field` cannot
  tell a bare `<input>` from an editor with its own frame.
- **`filled` is a prop.** v0's floating label depended on the control
  carrying a `peer` class and a blank placeholder, which only a native
  input could do. A boolean works for any control.
- **No `name`, no hidden input.** A control that needs one renders it
  itself; `Field` stays a frame. See FD1.
- **ARIA naming props and `id` are rerouted to the control.** They would
  be wrong on the wrapper, and writing them on both `Field` and the control
  is the kind of duplication this component exists to remove. `Field`'s
  target element for rest props is its root, so this is the one place where
  `id` does not land on the target element: it goes to the wrapped control
  through `props`, where a `<label for>` needs it.

## Acceptance checklist

- [ ] Label, marker, error and description markup is identical to a
      `TextInput` with the same props.
- [ ] `props` on a native `<input>`, a `<button>`, a `<div tabindex="0">`
      and a rest-forwarding component each give a named, described control.
- [ ] A consumer `id` reaches the control; derived ids follow it.
- [ ] `aria-label`, `aria-labelledby` and `aria-describedby` passed to
      `Field` reach the control and not the root.
- [ ] Pressing the label focuses the control, labelable or not.
- [ ] `focus()` focuses the control.
- [ ] `variant="box"` draws the same box as `TextInput` at each size, with
      the focus ring while focus is inside.
- [ ] `floating` with `box`: rests and floats from `filled` and focus;
      `floated` is reported to the snippet; with `plain` it renders as
      `top`.
- [ ] `disabled`, `readonly`, `size`, `labelPlacement` and the marker
      policy are taken from a surrounding `Fieldset`.
- [ ] Warns in development when nothing received `props`, and when there
      is no name.
- [ ] The snippet works inline and as an attribute.
- [ ] Server-renders with stable ids; hydrates without warnings.

## Open questions

| #   | Question                                                                                                                                                       | Leaning                                                                                   |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| FD1 | Should `Field` offer form participation (`name` plus a string `value`, rendered as a hidden input with reset handling) for controls that have no native input? | Not in 1.0. Add it when a real custom control needs it; the engine already has the piece. |
