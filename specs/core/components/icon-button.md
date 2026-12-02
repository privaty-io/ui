# IconButton

Status: Built (2026-12-02) · Tier 1.0 · Phase 1 · v0: new (v0 used `Button` with
padding classes and a hand-written screen-reader label)

## Purpose

A button that shows only an icon: a row action, a toolbar control, the
actions in a tile header. It behaves exactly like a
[`Button`](./button.md); what it adds is a required name and a tooltip that
shows it.

Use something else when:

| Need                                | Use                                                       |
| ----------------------------------- | --------------------------------------------------------- |
| There is room for text              | `Button`, with an `icon` if it helps.                     |
| Going to another page or URL        | [`Link`](./link.md).                                      |
| An icon button that stays on or off | `ToggleButton`.                                           |
| Opening a list of actions           | [`Menu`](./menu.md), with an `IconButton` as its trigger. |

## Anatomy

| Part    | `data-ui`             | Element    | Notes                            |
| ------- | --------------------- | ---------- | -------------------------------- |
| Root    | `icon-button`         | `<button>` | The target element. Square.      |
| Icon    | `icon-button.icon`    | wrapper    | The `icon`. Decorative.          |
| Spinner | `icon-button.spinner` | wrapper    | Replaces the icon while loading. |

The tooltip is a [`Tooltip`](./tooltip.md) and carries that component's
hooks, not parts of this one.

## API

### Types

```ts
/** `text` is left out: an underline needs text to sit under. */
type IconButtonVariant = Exclude<ButtonVariant, "text">;
```

`ButtonVariant` and `ButtonTone` come from [`Button`](./button.md#types).
A variant a project adds to `ButtonVariants` is available here too.

### Props

Rest props go to the `<button>`. The props type extends
`HTMLButtonAttributes`, minus `children`.

| Prop       | Type                              | Default      | Notes                                                                                    |
| ---------- | --------------------------------- | ------------ | ---------------------------------------------------------------------------------------- |
| `icon`     | `IconSource`                      | required     | The icon shown.                                                                          |
| `label`    | `string`                          | required     | The accessible name, and the tooltip's text. A string only; see [Decisions](#decisions). |
| `tooltip`  | `boolean`                         | `true`       | Shows `label` in a tooltip on hover and keyboard focus.                                  |
| `variant`  | `IconButtonVariant`               | `"ghost"`    | As `Button`.                                                                             |
| `tone`     | `ButtonTone`                      | `"neutral"`  | As `Button`.                                                                             |
| `size`     | `Size`                            | from density | Width and height both equal the control height of that size.                             |
| `type`     | `"button" \| "submit" \| "reset"` | `"button"`   | As `Button`.                                                                             |
| `disabled` | `boolean`                         | `false`      | Native `disabled`.                                                                       |
| `loading`  | `boolean`                         | `false`      | As `Button`: shows the spinner, ignores activation, stays focusable.                     |
| `class`    | `ClassValue`                      | —            | Root.                                                                                    |
| `classes`  | parts: `icon`, `spinner`          | —            |                                                                                          |
| `ref`      | `HTMLButtonElement \| null`       | `null`       | Bindable.                                                                                |

There is no `children`, `trailingIcon` or second icon.

### Snippets

None.

### Callbacks

None of its own. Native handlers pass through to the `<button>`. `onclick`
may return a promise, with the same pending behavior as
[`Button`](./button.md#behavior).

### Exported methods

None. Focus it through `ref`.

## Behavior

Everything under [`Button` → Behavior](./button.md#behavior) applies:
activation, disabled, loading, pending from a promise, and resolving
`variant` and `size` from a surrounding
[`ButtonGroup`](./button-group.md). In addition:

- **Shape.** Always square, and exactly as tall as a `Button` or
  `TextInput` of the same size, so it lines up in a row with them.
- **Tooltip.** With `tooltip` on, the label appears as a
  [`Tooltip`](./tooltip.md) on hover and on keyboard focus, with that
  component's delays, placement defaults and dismissal. It does not appear
  on touch, and not while the button is disabled. The tooltip arrives in
  phase 3, with `Tooltip`; until then `tooltip` is accepted and the label
  is the accessible name only.
- **Loading.** The spinner takes the icon's place; the button does not
  change size. The tooltip still works.
- **Touch.** The hit area is at least 44 by 44 px on coarse pointers and at
  least 24 by 24 px always, also at `size="sm"`. The visible size does not
  change.
- **As an overlay trigger.** Spreading a trigger's `props` onto an
  `IconButton` works like on any button. While the overlay it opened is
  open, the tooltip stays hidden.

## Keyboard

| Key                | Action                               |
| ------------------ | ------------------------------------ |
| `Enter`, `Space`   | Activates the button.                |
| `Tab`, `Shift+Tab` | Moves focus to and from the button.  |
| `Escape`           | Hides the tooltip, if it is showing. |

While loading, `Enter` and `Space` do nothing.

## Accessibility

- A native `<button>` named by `label` through `aria-label`.
- The icon and spinner are hidden from assistive technology.
- The tooltip repeats the name for sighted users. It is not also wired as a
  description, so the name is read once.
- Loading sets `aria-busy="true"` and `aria-disabled="true"`, as on
  `Button`, and is announced the same way once the spinner delay has
  passed ([`Button` → Accessibility](./button.md#accessibility)).
- The focus ring shows on keyboard focus only.
- The icon meets 3:1 against its background in every variant and tone; the
  `secondary` outline meets 3:1 against the surface.
- Visible boundary in forced-colors mode for every variant, `ghost`
  included.
- Development warning: an empty `label`.

## Forms

As `Button`: `type="submit"` and `type="reset"` behave natively, a loading
submit button does not submit, and `name`, `value`, `form` and the other
native attributes pass through.

## Styling hooks

**Attributes on the root**: `data-ui="icon-button"`, `data-variant`,
`data-tone`, `data-size` (when `size` is set), `data-loading` (while
loading or pending).

**Recipe** (`recipes.iconButton`). The colors and states of each variant
and tone come from [`recipes.button`](./button.md#styling-hooks) and the
shared `pressable` recipe, so an icon button and a button of the same
variant are skinned identically. This recipe adds only what differs:

| Key    | Styles                              |
| ------ | ----------------------------------- |
| `base` | The square shape; no inline padding |

The sizes and the `icon` and `spinner` parts are the button recipe's: the
height of a size is the control height, and the square shape makes the
width follow. An override of `recipes.iconButton` may still add entries
for them, and they apply after the button's.

**Component tokens**: none of its own. It reads `--ui-button-radius`.

## Configuration

- `defaults.IconButton` — default props.
- Icons: `spinner`.
- Labels: none of its own; the loading announcement uses
  `labels.button.loading`. The tooltip's timing comes from
  `defaults.Tooltip`.

## Usage sketches

```svelte
<IconButton icon={PencilIcon} label="Edit supplier" onclick={edit} />

<IconButton icon={TrashIcon} label="Delete" tone="critical" onclick={() => remove(row)} />

<!-- As a menu trigger -->
<Menu>
  {#snippet trigger({ props })}
    <IconButton {...props} icon={MoreIcon} label="More actions" />
  {/snippet}
  …
</Menu>

<!-- A richer tooltip: turn the built-in one off and wrap it -->
<Tooltip>
  {#snippet trigger({ props })}
    <IconButton {...props} icon={SearchIcon} label="Search" tooltip={false} />
  {/snippet}
  Search <Kbd>/</Kbd>
</Tooltip>
```

## Decisions

- **`label` is required.** In v0 an icon-only control was a `Button` with
  padding classes and a hand-written `sr-only` span, and nothing stopped
  one from shipping without a name.
- **`label` is a string, not `string | Snippet`.** It becomes `aria-label`
  and the tooltip text, and both need plain text. This is a narrowing of
  the shared `label` type, not a different meaning.
- **The tooltip is on by default.** An icon alone is a guess for many
  users; the name is already there, so showing it costs nothing.
- **`tooltip` is a boolean.** Anything richer than the name (a shortcut, a
  second line) is a `Tooltip` written by the consumer.
- **Defaults to `ghost`.** Icon buttons mostly sit in headers, toolbars and
  rows, where an outline on each would be noise. `Button` defaults to
  `secondary`.
- **No `text` variant.** There is no text to underline.
- **Shares the button recipe.** A project that restyles or extends button
  variants gets matching icon buttons without doing it twice.
- **A separate component, not `Button` without children.** The required
  `label` can then be enforced by the type, and `Button` keeps `children`
  required.

Corrections made while building (D30):

- **No sizes or parts of its own in the recipe.** The table listed them;
  they are the button recipe's, and the square shape is all this recipe
  adds.
- **`tooltip` is accepted before `Tooltip` exists**, so code written now
  does not change in phase 3.

## Acceptance checklist

- [x] Renders a square `<button type="button">` with `aria-label` equal to
      `label`.
- [ ] `sm`, `md` and `lg` are exactly as tall as a `Button` and a
      `TextInput` of the same size; without `size`, it follows density. (As
      tall as a `Button` at every size and in both densities. `TextInput`
      waits for phase 2.)
- [x] All 3 variants × 2 tones render from the button recipe, in light and
      dark; a project-added button variant works here.
- [ ] The tooltip shows on hover and keyboard focus, not on touch, not when
      disabled, not while an overlay it triggers is open; `tooltip={false}`
      removes it. (Phase 3, with `Tooltip`.)
- [x] A screen reader reads the name once.
- [x] `disabled`, `loading` and a promise-returning `onclick` behave as on
      `Button`; the size does not change while loading.
- [x] Rest props, native handlers and attachments reach the `<button>`;
      trigger `props` spread onto it work.
- [ ] Hit area is at least 44 px on a coarse pointer and 24 px otherwise, at
      every size. (The 24 px minimum is measured. The 44 px one is in the
      recipe behind `pointer-coarse:`; the test browsers have no coarse
      pointer to measure it with.)
- [x] Visible boundary in forced-colors mode for every variant. (Read from
      computed styles with forced colors emulated in Chromium; not yet seen
      in the contrast themes of Windows.)
- [x] An empty `label` warns in development.

## Open questions

| #   | Question                                                                                | Leaning                                                                                           |
| --- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| IB1 | Should a disabled icon button still show its tooltip, so the user can learn what it is? | No. A disabled button is not focusable, so keyboard users could never see it; keep both the same. |
| IB2 | Should there be a `shortcut` prop that adds a key hint to the built-in tooltip?         | Not in 1.0. Turn the built-in tooltip off and write a `Tooltip` with a `Kbd`.                     |
