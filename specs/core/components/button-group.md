# ButtonGroup

Status: In review · Tier 1.x · Phase 6 · v0: new

## Purpose

Buttons joined into one unit because they belong together: undo and redo,
previous and next, a set of toggles for text formatting, a button with a
menu button beside it. The group shares its outer corners, removes the
doubled borders between buttons, and names the set for assistive
technology.

Use something else when:

| Need                                                 | Use                                              |
| ---------------------------------------------------- | ------------------------------------------------ |
| Exactly one of several options                       | [`SegmentedControl`](./segmented-control.md)     |
| A row of mixed controls with one tab stop            | [`Toolbar`](./toolbar.md)                        |
| Buttons that are merely next to each other           | A flex row with a gap                            |
| A primary action with a menu of alternatives         | `SplitButton` (later tier), which is built from this |

## Anatomy

| Part | `data-ui`      | Element | Notes                                           |
| ---- | -------------- | ------- | ----------------------------------------------- |
| Root | `button-group` | `<div>` | The target element. The buttons are its direct children. |

The buttons are the consumer's: `Button`, `IconButton`, `ToggleButton`,
`Link`, and overlay triggers built from them.

## API

### Types

None of its own. `ButtonVariant` comes from [`Button`](./button.md#types).

### Props

Rest props go to the root.

| Prop          | Type                     | Default        | Notes                                                                           |
| ------------- | ------------------------ | -------------- | ------------------------------------------------------------------------------- |
| `orientation` | `Orientation`            | `"horizontal"` | A row or a column.                                                              |
| `variant`     | `ButtonVariant`          | —              | The default `variant` of the buttons inside.                                    |
| `size`        | `Size`                   | —              | The default `size` of the buttons inside.                                       |
| `disabled`    | `boolean`                | `false`        | Disables every button inside.                                                   |
| `children`    | `Snippet`                | required       | The buttons.                                                                    |
| `class`       | `ClassValue`             | —              | Root.                                                                           |
| `ref`         | `HTMLDivElement \| null` | `null`         | Bindable.                                                                       |

The group should have a name: pass `aria-label` or `aria-labelledby`.

### Snippets

Only `children`.

### Callbacks

None.

### Exported methods

None.

## Behavior

- **Joined.** Adjacent buttons touch. Only the group's outer corners are
  rounded, and neighbours share one border line instead of showing two.
  This holds for one, two or many buttons, and when buttons are added or
  removed.
- **Passing defaults down.** A button inside the group resolves `variant`
  and `size` as: its own prop, then the group's, then its entry in config
  `defaults`, then its built-in default. So `<ButtonGroup size="sm">`
  sizes every button, and one button can still differ.
- **`disabled`** on the group disables every button in it, whatever the
  button's own prop says, as a disabled `Fieldset` does for fields.
- **Same height.** Buttons in one group are the same size, so they line
  up. Mixing sizes inside a group is not supported.
- **Mixed variants** are allowed (a `primary` button joined to a
  `secondary` menu button). The shared border takes the stronger of the
  two.
- **Focus.** A focused button's ring is fully visible, above its
  neighbours. Hover and pressed states stay within their own button.
- **Overlay triggers.** A `Menu`, `Popover` or `Tooltip` adds no element
  around its trigger, so a trigger button is a direct child of the group
  and joins like any other.
- **No wrapping.** A horizontal group stays on one line; a wrapped group
  would no longer read as one unit. A group that can run out of room is a
  `Toolbar`, or needs fewer buttons.
- **Small screens and touch.** No special behavior. Each button keeps its
  own hit area of at least 44 px on coarse pointers; hit areas of
  neighbours meet at the shared edge and do not overlap.

## Keyboard

None of its own. Every button remains its own tab stop and has its own
keys. Inside a [`Toolbar`](./toolbar.md) the buttons join the toolbar's
arrow-key sequence.

## Accessibility

- The root has `role="group"` and the name passed in `aria-label` or
  `aria-labelledby`. Development warning without a name.
- Each button keeps its role, name and state. A set of `ToggleButton`s
  exposes each one's `aria-pressed`; the group does not add a state of its
  own.
- The seams between buttons stay visible in forced-colors mode.
- Joining is visual only: reading and tab order are document order.

## Forms

None. Buttons inside behave in a form as they would outside the group.

## Styling hooks

**Attributes on the root**: `data-ui="button-group"`, `data-orientation`,
`data-size` (when `size` is set), `data-disabled`.

**Recipe** (`recipes.buttonGroup`): `base` (the join: corners, shared
borders and focus order of the children, written as child selectors);
`orientations.horizontal` / `vertical`.

The buttons take their skin from their own recipes. The group's recipe
only changes how they meet.

**Component tokens**: none. The outer radius is the buttons' own
`--ui-button-radius`.

## Configuration

- `defaults.ButtonGroup` — default props.
- Labels: none. Icons: none.

## Usage sketches

```svelte
<ButtonGroup aria-label="History">
  <IconButton icon={UndoIcon} label="Undo" onclick={undo} />
  <IconButton icon={RedoIcon} label="Redo" onclick={redo} />
</ButtonGroup>

<!-- Independent toggles -->
<ButtonGroup aria-label="Text style" size="sm" variant="ghost">
  <ToggleButton icon={BoldIcon} label="Bold" bind:pressed={bold} />
  <ToggleButton icon={ItalicIcon} label="Italic" bind:pressed={italic} />
  <ToggleButton icon={UnderlineIcon} label="Underline" bind:pressed={underline} />
</ButtonGroup>

<!-- An action joined to a menu of alternatives -->
<ButtonGroup aria-label="Save">
  <Button variant="primary" onclick={save}>Save</Button>
  <Menu placement="bottom-end">
    {#snippet trigger({ props })}
      <IconButton {...props} variant="primary" icon={ChevronDownIcon} label="More ways to save" />
    {/snippet}
    <MenuItem onclick={saveAsDraft}>Save as draft</MenuItem>
  </Menu>
</ButtonGroup>
```

## Decisions

- **A group of buttons, not a control with a value.** It holds no state.
  An exclusive choice is a `SegmentedControl`, which is a form control
  with radio semantics; putting that behavior behind a prop here would
  give one component two unrelated jobs.
- **`variant`, `size` and `disabled` pass down; `tone` does not.** Size and
  emphasis are properties of the unit. A critical tone belongs to one
  action, and a whole group of destructive buttons is not a case to make
  easy.
- **Not one tab stop.** Two or three joined buttons do not need arrow-key
  navigation, and a group inside a `Toolbar` gets it from the toolbar.
- **Named through `aria-label`**, like `Toolbar`: the name is never
  visible, so it is not the `label` prop.
- **The join lives in this recipe**, as selectors on the children, so no
  button has to know it is in a group and a consumer's own button element
  joins too.

## Acceptance checklist

- [ ] One, two and five buttons join correctly in both orientations: outer
      corners only, single seams.
- [ ] `Button`, `IconButton`, `ToggleButton`, `Link` and a `Menu` trigger
      all join.
- [ ] `variant` and `size` on the group apply to buttons that set neither;
      a button's own prop wins.
- [ ] `disabled` on the group disables every button.
- [ ] The focus ring of any button is fully visible.
- [ ] `role="group"` with its name; a missing name warns in development.
- [ ] Each button is a tab stop outside a toolbar and an item inside one.
- [ ] Buttons added and removed while mounted keep the join correct.
- [ ] Light and dark; both densities; seams visible in forced-colors
      mode; 44 px hit areas on coarse pointers.

## Open questions

| #   | Question                                                                                  | Leaning                                                                        |
| --- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| BG1 | Should box controls (a `TextInput` joined to a `Button`, as in a search bar) join too?    | Not in 1.x. That is an input group with its own border and focus rules; specify it separately if needed. |
