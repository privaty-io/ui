# HiddenInput

Status: Built (2026-12-06) · Tier 1.0 · Phase 3 · v0: `HiddenInput`, with a name in
place of a field object

## Purpose

A value that travels with every submission of a form and is never shown or
edited: the id of the row being edited, the id of a parent record, a
locale.

It works with both ways of making a form, which is why it exists as a
component: written once in markup, it does whatever the form's
[backend](../backend.md#how-the-two-backends-differ) needs.

- On a [remote form](../sveltekit.md) it puts a hidden input into the form
  data, under the framework's name for the field. This is the only way to
  send a value that has no control.
- On a form made with [`createForm`](../submission.md) it sets the value
  on the controller, so it is in the object `submit` receives. There the
  same can be done without it: an entry in `initialValues`, or
  `form.setValue`.

Use something else when:

| Need                                         | Use                                                           |
| -------------------------------------------- | ------------------------------------------------------------- |
| A value the user can see or change           | A core control, connected with the [wiring](../wiring.md)     |
| A value that should be shown but not changed | A core control with `readonly`                                |
| A constant on a form made with `createForm`  | An entry in `initialValues`; this component is optional there |
| Data that never needs to reach the server    | Nothing. Keep it in the page's state.                         |

## Anatomy

| Part | `data-ui` | Element                 | Notes                           |
| ---- | --------- | ----------------------- | ------------------------------- |
| Root | —         | `<input type="hidden">` | The target element. Not styled. |

## API

### Types

None.

### Props

Rest props go to the `<input>`.

| Prop    | Type                     | Default              | Notes                                                                                                                                      |
| ------- | ------------------------ | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `name`  | `string`                 | required             | The field's path in the form's value type, as in the wiring. Not the raw attribute: the backend decides how it is spelled in the document. |
| `value` | `string \| number`       | required             | What is sent. On a remote form a number is sent in the same plain format as core's `NumberInput`; with `createForm` it stays a number.     |
| `form`  | `FormController \| null` | the surrounding form | Needed only when rendered outside its `Form`. `null`: no form at the moment; nothing is rendered, without a warning.                       |

### Snippets

None.

### Callbacks

None.

### Exported methods

None.

## Behavior

- Renders one hidden input whose name is the backend's name for the field
  and whose value follows the `value` prop.
- Keeps the controller's value at that path equal to the `value` prop, for
  as long as it is mounted. So `form.values` holds it, and a form made
  with `createForm` sends it.
- It is not a field of the form: it has no dirty state, no touched state,
  no marker, and it shows no messages. Changing `value` does not make the
  form dirty and opens no gate; the browser's rules are re-checked
  silently, so `form.valid` stays true to the values that would be sent.
- A form reset does not change it. It always carries its current prop.
- Issues reported for its path have no field to appear at. They are shown
  by [`FormError`](./form-error.md), as for any path without a mounted
  field, and are a development warning: a constant the server rejects is a
  bug, not something a user can fix.
- Outside the form's element, a `form` prop associates it through the
  native `form` attribute. `form={null}` renders nothing and does not
  warn. Without a `form` prop and without a surrounding `Form`, it renders
  nothing and warns in development.
- `name` may contain index segments, as in the
  [wiring](../wiring.md#methods).

## Keyboard

None.

## Accessibility

A hidden input is not exposed to assistive technology and takes no focus.

## Forms

On a remote form it submits `name=value`, with the name from the
[backend](../backend.md). With `createForm` the value is part of the
values object. In both cases it is sent even while the form's other
controls are read-only.

## Styling hooks

None. It renders nothing visible and has no `data-ui` name, no recipe and
no tokens. This is a recorded exception to "the root carries
`data-ui`" ([conventions §7](../../conventions.md#7-styling-hooks)): the
attribute exists for styling and for finding parts in tests, and a hidden
input is neither styled nor a part of anything visible.

## Configuration

None.

## Usage sketches

```svelte
<Form {form}>
  <HiddenInput name="id" value={supplier.id} />
  <TextInput label="Name" {...form.field("name")} required />
  <SubmitButton />
</Form>
```

```ts
// With createForm the same without the component
const form = createForm({
  initialValues: { id: supplier.id, name: supplier.name },
  submit: (values) => updateSupplier({ body: values }),
});
```

## Decisions

- **Kept, and made to work with both backends.** A remote form needs it:
  what is sent there is the document's form data, and the name is the
  framework's to decide, so a hand-written `<input type="hidden"
  name="id">` would get it wrong. A form made with `createForm` does not
  strictly need it, but markup that carries a hidden value must not have
  to change when the backend does, and a component shared by both (a
  table's row editor) can only write one thing.
- **Kept the name.** It renders exactly a hidden `<input>`; the `…Input`
  suffix otherwise means typed entry
  ([conventions §2](../../conventions.md#2-naming)), and this is the one
  exception, for the sake of matching the element.
- **`name`, not a field object.** v0 took `field={form.fields.id}`. Fields
  are identified by path everywhere in v1.
- **Needs a form.** v0's version worked without a surrounding `Form`
  because the field object carried everything. Resolving a name needs the
  controller; the `form` prop covers placement outside the element.
- **Not registered as a field.** Carried over from v0: a constant carrier
  is not something the user edits, so it must not affect dirty state or
  markers.
- **No `data-ui`.** See Styling hooks.
- **`form` accepts `null`**, as on the other pieces that can sit outside
  the form's element.

Found while building, on 2026-12-06:

- **The value is the form's from the first render, on a server too.** It
  is written into the values and into what a reset returns to, which is
  why it never makes the form dirty and why a reset leaves it.
- **A number is written as `NumberInput` writes one**, without an
  exponent, so both backends read the same text back.
- **The path is typed where the component knows the form's values**: with
  the `form` prop, or with its type parameter. Context cannot carry them.

## Acceptance checklist

- [x] Renders `<input type="hidden">` with the backend's name for the path
      and kind (string or number).
- [x] On a remote form, the submitted value follows the `value` prop.
- [x] On a form made with `createForm`, the object `submit` receives holds
      the value at that path, in its own type.
- [x] Changing `value` leaves `form.dirty` untouched and opens no gate;
      `form.valid` reflects the new value.
- [x] A form reset does not change it.
- [x] An issue for its path is shown by `FormError` and warns in
      development.
- [x] Works outside the form's element with a `form` prop.
- [x] Outside any form and without a `form` prop: renders nothing, with a
      development warning.
- [x] With `form={null}`: renders nothing, no warning.
- [x] The path is type-checked against the form's value type.
      _Where the controller is handed as `form`. Context carries no types, so inside a `Form` the component's own type parameter says them, or the prop._

## Open questions

None.
