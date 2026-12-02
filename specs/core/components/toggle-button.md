# ToggleButton

Status: Built (2026-12-02) · Tier 1.0 · Phase 1 · v0: new

## Purpose

A button that stays on or off: bold in an editor, "show archived" above a
list, a filter chip, pinning a panel. It looks like a
[`Button`](./button.md) and shows which state it is in.

Use something else when:

| Need                                        | Use                                                     |
| ------------------------------------------- | ------------------------------------------------------- |
| A setting in a form, with a label beside it | [`Switch`](./switch.md) or [`Checkbox`](./checkbox.md)  |
| Exactly one of several options              | [`SegmentedControl`](./segmented-control.md)            |
| Several independent toggles side by side    | `ToggleButton`s in a [`ButtonGroup`](./button-group.md) |
| An action that happens once                 | `Button`, `IconButton`                                  |
| A value that must submit with a form        | `Checkbox`, `Switch`                                    |

## Anatomy

| Part          | `data-ui`                     | Element    | Notes                                         |
| ------------- | ----------------------------- | ---------- | --------------------------------------------- |
| Root          | `toggle-button`               | `<button>` | The target element.                           |
| Icon          | `toggle-button.icon`          | wrapper    | Leading icon. Decorative.                     |
| Label         | `toggle-button.label`         | `<span>`   | The `children`. Absent in the icon-only form. |
| Trailing icon | `toggle-button.trailing-icon` | wrapper    | Decorative.                                   |
| Spinner       | `toggle-button.spinner`       | wrapper    | Present only while loading.                   |

## API

### Types

```ts
/** `text` is left out: a pressed state needs a surface to show on. */
type ToggleButtonVariant = Exclude<ButtonVariant, "text">;
```

`ButtonVariant` and `ButtonTone` come from [`Button`](./button.md#types).

### Props

Rest props go to the `<button>`. The props type extends
`HTMLButtonAttributes`.

| Prop           | Type                                              | Default       | Notes                                                                                     |
| -------------- | ------------------------------------------------- | ------------- | ----------------------------------------------------------------------------------------- |
| `pressed`      | `boolean`                                         | `false`       | Bindable. `undefined` is read as `false`.                                                 |
| `children`     | `Snippet`                                         | —             | The visible text. Required unless this is the icon-only form.                             |
| `icon`         | `IconSource`                                      | —             | Leading icon. With no `children`, the button is icon-only.                                |
| `trailingIcon` | `IconSource`                                      | —             | Trailing icon. Not in the icon-only form.                                                 |
| `label`        | `string`                                          | —             | The accessible name of the icon-only form, where it is required. Ignored with `children`. |
| `tooltip`      | `boolean`                                         | `true`        | Icon-only form: shows `label` in a tooltip, as [`IconButton`](./icon-button.md) does.     |
| `variant`      | `ToggleButtonVariant`                             | `"secondary"` | As `Button`.                                                                              |
| `tone`         | `ButtonTone`                                      | `"neutral"`   | As `Button`.                                                                              |
| `size`         | `Size`                                            | from density  | As `Button`. The icon-only form is square.                                                |
| `disabled`     | `boolean`                                         | `false`       | Native `disabled`.                                                                        |
| `loading`      | `boolean`                                         | `false`       | As `Button`: spinner, activation ignored, stays focusable.                                |
| `class`        | `ClassValue`                                      | —             | Root.                                                                                     |
| `classes`      | parts: `icon`, `label`, `trailingIcon`, `spinner` | —             |                                                                                           |
| `ref`          | `HTMLButtonElement \| null`                       | `null`        | Bindable.                                                                                 |

`type` is not a prop: a toggle button is always `type="button"`.

Inside a `ButtonGroup`, `variant` and `size` default to the group's.

### Snippets

Only `children`.

### Callbacks

| Callback          | Arguments           | Notes                                                          |
| ----------------- | ------------------- | -------------------------------------------------------------- |
| `onpressedchange` | `(pressed, detail)` | User-caused changes only. `detail` is an empty object for now. |

Native handlers pass through to the `<button>`.

### Exported methods

None. Focus it through `ref`.

## Behavior

- **Toggling.** Activation (click, tap, `Enter`, `Space`) flips `pressed`.
- **The pressed look.** A pressed button keeps its variant and takes that
  variant's pressed style: a `secondary` or `ghost` button gets the
  selected wash and a stronger boundary, a `primary` one its active step.
  The difference from the unpressed state does not rely on color alone:
  the boundary or the weight changes too.
- **Stable size.** The button is the same width pressed and unpressed.
- **Stable content.** The label and icon do not change with the state.
  A control whose text flips ("Mute" / "Unmute") is a plain `Button` whose
  handler changes its label, not a toggle button.
- **Disabled**: not focusable, cannot be toggled, keeps showing its state,
  dimmed.
- **Loading**: as on `Button`. It ignores activation and keeps showing the
  current state.
- **Icon-only form**: square, named by `label`, with the tooltip behavior
  of `IconButton` (hover and keyboard focus, not on touch, not while
  disabled). The component is built in phase 1; like `IconButton`, it shows
  the tooltip from phase 3, when [`Tooltip`](./tooltip.md) exists. Until
  then the label is the accessible name only.
- **Touch.** Hit area of at least 44 by 44 px on coarse pointers at every
  size.
- **Small screens.** No special behavior.

## Keyboard

| Key                | Action                              |
| ------------------ | ----------------------------------- |
| `Enter`, `Space`   | Toggles.                            |
| `Tab`, `Shift+Tab` | Moves focus to and from the button. |
| `Escape`           | Icon-only form: hides the tooltip.  |

Inside a `Toolbar` it is one of the toolbar's items, and when disabled it
is marked `aria-disabled` and stays focusable, as `Button` is there.

## Accessibility

- Follows the ARIA "button" pattern in its toggle form: a native
  `<button>` with `aria-pressed` set to `true` or `false`.
- The name is the visible text, or `label` (as `aria-label`) in the
  icon-only form. The name never changes with the state; the state is
  conveyed by `aria-pressed`.
- Icons and the spinner are hidden from assistive technology.
- Loading sets `aria-busy="true"` and `aria-disabled="true"`.
- Pressed and unpressed are distinguishable in forced-colors mode.
- Development warnings: no `children` and no `label`; `label` together
  with `children`.

## Forms

None. A toggle button is never a submit button and submits no value. A
state that belongs in a form's data is a `Checkbox` or `Switch`.

## Styling hooks

**Attributes on the root**: `data-ui="toggle-button"`, `data-variant`,
`data-tone`, `data-size` (when `size` is set), `data-loading`, and
`data-icon-only` in the icon-only form. The pressed state is styled from
`aria-pressed`.

**Recipe** (`recipes.toggleButton`). Shape, sizes and the unpressed colors
of each variant and tone come from
[`recipes.button`](./button.md#styling-hooks) and the shared `pressable`
recipe. This recipe adds:

| Key                                                                | Styles                            |
| ------------------------------------------------------------------ | --------------------------------- |
| `base`                                                             | The icon-only shape               |
| `variants.<variant>`                                               | The pressed style of each variant |
| `tones.critical.<variant>`                                         | The same for the critical tone    |
| `parts.icon`, `parts.label`, `parts.trailingIcon`, `parts.spinner` | The parts                         |

**Component tokens**: none of its own. It reads `--ui-button-radius` and
`--ui-selected`.

## Configuration

- `defaults.ToggleButton` — default props.
- Icons: `spinner`.
- Labels: none.

## Usage sketches

```svelte
<ToggleButton bind:pressed={showArchived} icon={ArchiveIcon}>Show archived</ToggleButton>

<!-- Icon-only, in a group -->
<ButtonGroup aria-label="Text style" variant="ghost">
  <ToggleButton icon={BoldIcon} label="Bold" bind:pressed={bold} />
  <ToggleButton icon={ItalicIcon} label="Italic" bind:pressed={italic} />
</ButtonGroup>

<!-- Controlled: the change is applied elsewhere and may be refused -->
<ToggleButton
  bind:pressed={() => pinned, (next) => setPinned(next)}
  icon={PinIcon}
  label="Pin panel"
/>
```

## Decisions

- **One component for both forms.** `Button` and `IconButton` are split so
  that `children` and `label` can each be required by the type. Here the
  two forms share everything else (state, callback, pressed styles), so
  the type is a union instead: either `children`, or `icon` with `label`.
- **`pressed`, ARIA's name**, as the shared vocabulary has it, and not
  `checked` (a checkbox) or `selected` (an item of a collection).
- **Defaults to `secondary`**, like `Button`. Toggles in a group or
  toolbar usually want `ghost`; the group passes it down.
- **No `text` variant.** There is nowhere to show the pressed state.
- **The name is fixed.** Changing the label and setting `aria-pressed`
  says the state twice, and contradicts itself half the time ("Unmute,
  pressed").
- **Not a form control.** It has no `name`, no hidden input and no field
  frame. The same state as a labelled setting is a `Switch`.
- **Shares the button recipe**, so a project's button variants give
  matching toggle buttons.
- **`loading` is a prop only.** Whether a promise returned from
  `onpressedchange` should drive it is left to follow `Switch` (TGB1).

Corrections made while building (D30):

- **A `label` next to text is ignored, with a warning in development.**
  `label` is the name of the icon-only form; the spec named the warning for
  a missing one only.

## Acceptance checklist

- [x] Renders a `<button type="button">` with `aria-pressed`.
- [x] Click, `Enter` and `Space` toggle; `bind:pressed` works both ways; a
      function binding can refuse a change.
- [x] `onpressedchange` fires for user changes only.
- [x] Pressed and unpressed differ by more than color in every variant and
      tone, in light, dark and forced-colors mode. (Forced colors paints a
      pressed button in the system's highlight colors: read from computed
      styles with the mode emulated in Chromium.)
- [x] The width is the same in both states.
- [ ] Icon-only form: square, `aria-label` from `label`, tooltip as
      `IconButton`; a missing `label` warns in development. (Square, named
      by `label`, and the warning. The tooltip is phase 3.)
- [x] `disabled` and `loading` behave as on `Button` and keep showing the
      state.
- [ ] Inside a `ButtonGroup`: joins, and takes the group's `variant` and
      `size`. (Phase 6, with `ButtonGroup`.)
- [x] Same height as a `Button` at each size; follows density without
      `size`.
- [x] Rest props, native handlers and attachments reach the `<button>`.
- [ ] 44 px hit area on coarse pointers. (The 24 px minimum is measured. The
      44 px one is in the recipe behind `pointer-coarse:`; the test browsers
      have no coarse pointer to measure it with.)

## Open questions

| #    | Question                                                                                              | Leaning                                                                                     |
| ---- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| TGB1 | Should a promise returned from `onpressedchange` show the loading state and revert on rejection?      | Do whatever is settled for `Switch` (its SW1), so the two toggles behave alike. Not before. |
| TGB2 | Should a filter chip (a small, pill-shaped toggle) be a `size` or variant here, or its own component? | A project-added variant through the recipe. No new component.                               |
