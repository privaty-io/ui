# Fieldset

Status: Built (2026-12-02) · Tier 1.0 · Phase 2 · v0: new

## Purpose

Groups related fields under one name ("Billing address", "Notifications")
and gives them shared state: one place to disable them, make them read-only,
size them, place their labels and choose their marker policy.

Use something else when:

| Need                                                 | Use                                      |
| ---------------------------------------------------- | ---------------------------------------- |
| Several checkboxes or radios holding one value       | `CheckboxGroup`, `RadioGroup`            |
| One custom control that needs a label                | [`Field`](./field.md)                    |
| Tighter spacing for a whole region, buttons included | [Density](../foundations/density.md)     |
| A visual surface around content                      | `Tile`                                   |
| The same defaults for every form in the project      | [Config](../foundations/config.md#field) |

## Anatomy

| Part        | `data-ui`              | Element      | Notes                                           |
| ----------- | ---------------------- | ------------ | ----------------------------------------------- |
| Root        | `fieldset`             | `<fieldset>` | The target element.                             |
| Legend      | `fieldset.legend`      | `<legend>`   | The `label`. Absent when named by `aria-label`. |
| Description | `fieldset.description` | `<div>`      | Only when `description` is given.               |
| Content     | `fieldset.content`     | `<div>`      | Holds `children`.                               |

## API

### Types

None of its own. `LabelPlacement` and `Size` are shared types; the marker
policy is the one in [config](../foundations/config.md#field).

### Props

Rest props go to the `<fieldset>`. The props type extends
`HTMLFieldsetAttributes`.

| Prop             | Type                                      | Default  | Notes                                                                                     |
| ---------------- | ----------------------------------------- | -------- | ----------------------------------------------------------------------------------------- |
| `label`          | `string \| Snippet`                       | required | The legend; names the group. Required unless `aria-label` or `aria-labelledby` is passed. |
| `description`    | `string \| Snippet`                       | —        | Shown under the legend and linked with `aria-describedby`.                                |
| `disabled`       | `boolean`                                 | `false`  | Disables every control inside. Cannot be undone by a control's own prop.                  |
| `readonly`       | `boolean \| "busy"`                       | —        | Passed to the fields inside. `"busy"`: for the moment only, drawn as without it.          |
| `size`           | `Size`                                    | —        | Passed to the fields inside.                                                              |
| `labelPlacement` | `LabelPlacement`                          | —        | Passed to the fields inside. It does not move the legend, which is always on top.         |
| `marker`         | `"required" \| "optional" \| "none"`      | —        | The marker policy for the fields inside.                                                  |
| `children`       | `Snippet`                                 | required | The fields.                                                                               |
| `class`          | `ClassValue`                              | —        | Root.                                                                                     |
| `classes`        | parts: `legend`, `description`, `content` | —        |                                                                                           |
| `ref`            | `HTMLFieldSetElement \| null`             | `null`   | Bindable.                                                                                 |

A prop left out passes nothing: the fields inside take the value from the
next `Fieldset` out, or from config.

### Snippets

Only `children` (and `label` / `description` in their snippet form).

### Callbacks

None.

### Exported methods

None.

## Behavior

### What is passed down

Through context, to every library form control and every `Field` inside, at
any depth:

| Value            | A control's own prop                                                    |
| ---------------- | ----------------------------------------------------------------------- |
| `disabled`       | Cannot override. A disabled fieldset disables everything.               |
| `readonly`       | Wins.                                                                   |
| `size`           | Wins.                                                                   |
| `labelPlacement` | Wins.                                                                   |
| `marker`         | Controls have no such prop; the nearest fieldset that sets one decides. |

The exact order of sources is in the
[field engine](../engines/field.md#label-placement).

- **Fields only.** `size` reaches form controls, not buttons or other
  components inside. To size everything in a region, use density.
- **Inline controls.** `Checkbox` and `Switch` keep their label at the end
  whatever `labelPlacement` the fieldset passes
  ([conventions §8](../../conventions.md#label-placement)).
- **Nesting.** An inner `Fieldset` inherits what it does not set. `disabled`
  is sticky: an inner fieldset cannot re-enable its fields.
- **Reactive.** Changing a prop updates the fields inside immediately.

### Disabled

- Uses the native `disabled` attribute, so every native control and button
  inside is disabled by the browser as well, including ones that are not
  library components.
- Nothing inside is submitted.
- The legend and description are dimmed with the group.

### Read-only

There is no native read-only state for a fieldset, so `readonly` reaches
library controls only. A bare native element inside is not affected.

`readonly="busy"` locks the fields for the moment, while a section is
being saved: they take no edits and are drawn as they were
([field](../engines/field.md#busy)). The fieldset has `data-readonly` only
for `true`.

### Layout

`Fieldset` has no layout of its own beyond legend, description, content in
that order. Arrange the fields with markup inside `children`, or with
classes on the `content` part.

The browser's default border, padding and minimum width of a `<fieldset>`
are reset, so it sizes and shrinks like a `<div>`.

### Without a visible legend

Pass `aria-label` (or `aria-labelledby`) instead of `label`. The group keeps
its name; no legend is rendered.

## Keyboard

None of its own.

## Accessibility

- A native `<fieldset>` with a `<legend>`: the group role and its name come
  from the platform.
- The description is linked with `aria-describedby`. A description on a
  group is not read reliably when focus lands on a control inside it, so
  nothing a user must know to fill in the fields may live only there: put
  that on the fields' own `description`. Checked with JAWS and VoiceOver
  when building.
- The disabled state is conveyed natively.
- Nested groups are announced as nested. Keep nesting shallow: two levels
  is already a lot to listen to.
- Development warning: no `label` and no `aria-label` / `aria-labelledby`.

## Forms

- A disabled fieldset removes everything inside from the submission.
- Otherwise none: the fieldset holds no value and is not submitted.

## Styling hooks

**Attributes on the root**: `data-ui="fieldset"`, `data-disabled`,
`data-readonly`, `data-size` when `size` is set. `data-disabled` and
`data-readonly` say what holds for the fields inside, so they are also
there when a fieldset around this one sets them.

**Recipe** (`recipes.fieldset`):

| Key                 | Styles                                                         |
| ------------------- | -------------------------------------------------------------- |
| `base`              | The reset, and the gap between legend, description and content |
| `parts.legend`      | The group's heading                                            |
| `parts.description` | Muted supporting text                                          |
| `parts.content`     | The gap between fields                                         |

Shared recipes: none. The legend is a group heading, not a field label,
so it does not take the look of the shared `field` recipe; restyling
`recipes.field` leaves a fieldset's legend and description alone.

**Component tokens**: `--ui-fieldset-gap` (space between the fields inside;
defaults to a multiple of `--ui-field-gap`).

## Configuration

- `defaults.Fieldset` — default props: `size`, `labelPlacement`, `marker`.
- Labels: none.
- Icons: none.

## Usage sketches

```svelte
<Fieldset label="Billing address" description="As it appears on your card">
  <TextInput label="Street" bind:value={address.street} />
  <TextInput label="Postal code" bind:value={address.postalCode} />
  <Select label="Country" options={countries} bind:value={address.country} />
</Fieldset>
```

```svelte
<!-- Lock a section while it is being saved; mark optional fields instead -->
<Fieldset
  label="Profile"
  readonly={saving ? "busy" : false}
  marker="optional"
  labelPlacement="start">…</Fieldset
>
```

```svelte
<!-- A dense filter row: floating labels, small controls, no visible legend -->
<Fieldset
  aria-label="Filters"
  size="sm"
  labelPlacement="floating"
  classes={{ content: "flex gap-2" }}
>
  …
</Fieldset>
```

## Decisions

- **A native `<fieldset>`.** It gives the group role, the name and the
  disabled behavior for free, including for native controls the library
  does not own.
- **`labelPlacement` is for the fields inside, not the legend.** The legend
  of a group is a heading and stays on top. The prop has the same name as
  on a control because it is the same setting, applied to several.
- **`disabled` cannot be overridden from inside.** That is how the native
  element behaves, and a "disabled except this one" section is confusing
  to use.
- **No `error`.** A fieldset holds no value. A message about a combination
  of fields belongs on the field the user must change, or in an `Alert`.
  See FS1.
- **No layout props.** Columns and gaps are one or two utility classes
  ([conventions §2](../../conventions.md#2-naming)).
- **`size` does not reach buttons.** One mechanism per job: fieldsets
  configure fields, density sizes regions.

Corrections made while building (D30):

- **`data-disabled` and `data-readonly` follow the fieldset around it.** A
  fieldset inside a disabled one is disabled whatever its own prop says,
  and its legend has to be dimmed with it.
- **The defaultable props are named.**
- **The context it sets is public** as `setFieldContext`, with
  `getFieldContext` to read it
  ([field engine](../engines/field.md#fieldset)).

Found while building the forms package, on 2026-12-06:

- **`readonly` takes `"busy"`**, as every form control does
  ([field](../engines/field.md#busy)). The usage sketch locked a section
  while it was saved with `readonly={saving}`, which drew every field in
  it read-only for that moment.

## Acceptance checklist

- [x] Renders a `<fieldset>` with a `<legend>`; the group is announced with
      its name and description.
      (The elements, the name and the description link are tested. Heard on
      GitHub's runners on 2026-12-05, under VoiceOver with WebKit and NVDA
      with Chromium and with Firefox: "Billing address, grouping, As it
      appears on your card" as focus enters the group. VoiceOver says the
      description again after each field of the group.)
- [x] `aria-label` instead of `label` renders no legend and keeps the name.
- [x] `disabled` disables every library control, every `Field` and every
      native control inside, and removes them from the submission; an
      inner control's `disabled={false}` does not re-enable it.
- [x] `readonly`, `size` and `labelPlacement` reach library controls and
      `Field`s at any depth; an explicit prop on a control wins.
- [x] `marker` changes the marker policy for the fields inside only.
- [x] `Checkbox` and `Switch` inside keep their label at the end.
      (`fieldset/fieldset.ssr.test.ts`: in a fieldset that places labels at
      the start.)
- [x] Nested fieldsets inherit unset values; `disabled` is sticky.
- [x] Changing a prop updates the fields without remounting them.
- [x] No browser default border, padding or minimum width remains; it
      shrinks inside a flex or grid parent.
- [x] Server-renders and hydrates without warnings.

## Open questions

| #   | Question                                                                                                    | Leaning                                                                                        |
| --- | ----------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| FS1 | Should `Fieldset` take `error`, for validation that concerns the group as a whole ("fill in at least one")? | Not in 1.0. Decide it with the forms package, which knows how cross-field errors are produced. |
| FS2 | Should `disabled` also reach non-form components inside (a `Menu` trigger, `Tabs`)?                         | No. Native buttons inside are already disabled by the browser; that covers the real cases.     |
