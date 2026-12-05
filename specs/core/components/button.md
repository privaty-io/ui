# Button

Status: Built (2026-12-02) · Tier 1.0 ·
Phase 1 · v0: `Button`, reworked

## Purpose

Triggers an action on the current page: save, submit, open, delete.

Use something else when:

| Need                                      | Use                                                   |
| ----------------------------------------- | ----------------------------------------------------- |
| Going to another page or URL              | `Link`. Same look, same `variant`, `tone` and `size`. |
| A button that shows only an icon          | `IconButton`. It requires a label.                    |
| A button that stays on or off             | `ToggleButton`.                                       |
| One of several mutually exclusive choices | `SegmentedControl`.                                   |

## Anatomy

| Part          | `data-ui`              | Element    | Notes                       |
| ------------- | ---------------------- | ---------- | --------------------------- |
| Root          | `button`               | `<button>` | The target element.         |
| Icon          | `button.icon`          | wrapper    | Leading icon. Decorative.   |
| Label         | `button.label`         | `<span>`   | The `children`.             |
| Trailing icon | `button.trailing-icon` | wrapper    | Decorative.                 |
| Spinner       | `button.spinner`       | wrapper    | Present only while loading. |

## API

### Types

```ts
type ButtonVariant = "primary" | "secondary" | "ghost" | "text";
type ButtonTone = "neutral" | "critical";
```

### Props

Rest props go to the `<button>`. The props type extends
`HTMLButtonAttributes`.

| Prop           | Type                                              | Default       | Notes                                                                |
| -------------- | ------------------------------------------------- | ------------- | -------------------------------------------------------------------- |
| `variant`      | `ButtonVariant`                                   | `"secondary"` | Emphasis. See [Variants](#variants).                                 |
| `tone`         | `ButtonTone`                                      | `"neutral"`   | `critical` for destructive actions. Combines with any variant.       |
| `size`         | `Size`                                            | from density  | Same height as a form control of the same size.                      |
| `type`         | `"button" \| "submit" \| "reset"`                 | `"button"`    | Redefined default: a button never submits a form unless asked to.    |
| `disabled`     | `boolean`                                         | `false`       | Native `disabled`.                                                   |
| `loading`      | `boolean`                                         | `false`       | Shows the spinner and ignores activation. See [Behavior](#behavior). |
| `icon`         | `IconSource`                                      | —             | Leading icon.                                                        |
| `trailingIcon` | `IconSource`                                      | —             | Trailing icon.                                                       |
| `children`     | `Snippet`                                         | required      | The label.                                                           |
| `class`        | `ClassValue`                                      | —             | Root.                                                                |
| `classes`      | parts: `icon`, `label`, `trailingIcon`, `spinner` | —             |                                                                      |
| `ref`          | `HTMLButtonElement \| null`                       | `null`        | Bindable.                                                            |

Inside a [`ButtonGroup`](./button-group.md), `variant` and `size` resolve
as: the button's own prop, then the group's, then config `defaults`, then
the built-in default. A disabled group disables every button in it.

### Snippets

Only `children`.

### Callbacks

No callbacks of its own. Native handlers (`onclick`, `onkeydown`,
`onfocus`, …) pass through to the `<button>`.

`onclick` has one addition: it may return a promise
([Behavior](#behavior)).

### Exported methods

None. Focus it through `ref`.

### Variants

| Variant     | Looks like                           | Use for                                                      |
| ----------- | ------------------------------------ | ------------------------------------------------------------ |
| `primary`   | Filled with the accent color         | The one main action of a view or form. At most one per tile. |
| `secondary` | A hairline outline on a bare surface | Everything else that should look like a button. The default. |
| `ghost`     | No outline; a wash appears on hover  | Toolbars, navigation items, repeated row actions.            |
| `text`      | Underlined text with tight padding   | Actions inside running text.                                 |

`tone="critical"` recolors any variant with the critical tone: a filled
critical button for the confirm step of a deletion, a ghost critical button
for a delete action in a row.

The `text` variant is inline: it takes its height from the text around it
and does not follow `size`. Chromium and WebKit lay a `<button>` out as one
box whatever `display` says, so a long label wraps inside the button and
does not continue on the line of the text before it. Keep the label of a
text button short.

## Behavior

- **Activation**: click, tap, Enter or Space, all from the native element.
- **Disabled**: not focusable, not activatable, visibly dimmed. Inside a
  [`Toolbar`](./toolbar.md) a disabled button is marked `aria-disabled`
  instead and stays focusable, so the toolbar's arrow keys can still land
  on it and say what it is.
- **Loading**: when `loading` is true the button
  - stays focusable and keeps its place in the tab order,
  - ignores activation (pointer and keyboard), including submitting a form;
    the ignored click stops at the button, so listeners on the elements
    around it do not see it either, as with a native disabled button,
  - shows the spinner in place of the leading icon, or centered over the
    label when there is no icon,
  - keeps its exact width; the label stays in the accessibility tree as the
    button's name.
- **Pending from a promise** (D16): when the `onclick` handler returns a
  promise, the button is loading until it settles.
  - Further activations are ignored from the first moment, so a double
    click cannot run the action twice.
  - The spinner appears only if the promise is still pending after a short
    delay (a motion token, about 150 ms), so fast actions do not flicker.
  - When the promise settles, either way, the button returns to normal. A
    rejection is not caught or hidden; it surfaces exactly as it would
    without the button's involvement.
  - An explicit `loading` prop takes precedence and shows the spinner
    immediately.
- **Label**: does not wrap and is never truncated. A button grows with its
  label.
- **Touch**: on coarse pointers the hit area is at least 44 by 44 px, also
  for `size="sm"`. The visible size does not change.
- **Small screens**: no special behavior. Making a button full width is a
  layout decision made with `class`.

## Keyboard

| Key                | Action                              |
| ------------------ | ----------------------------------- |
| `Enter`, `Space`   | Activates the button.               |
| `Tab`, `Shift+Tab` | Moves focus to and from the button. |

While loading, `Enter` and `Space` do nothing.

## Accessibility

- A native `<button>`; no role is added.
- The accessible name is the label. Icons and the spinner are hidden from
  assistive technology.
- Loading sets `aria-busy="true"` and `aria-disabled="true"`. Native
  `disabled` is not used for loading, so focus is not lost.
- `aria-busy` is not voiced on a button by every screen reader, so a
  loading state the user is waiting on is also announced: once the spinner
  delay has passed, the button's name and `labels.button.loading` are
  announced politely through the
  [announcer](../engines/announcer.md) ("Save: Loading"). An action that
  finishes sooner announces nothing. What happened when it finished is the
  action's own result (a toast, a navigation, changed content), not the
  button's to announce.
- The focus ring shows on keyboard focus only.
- In every variant and tone, the label meets 4.5:1 against its background.
  The `secondary` outline meets 3:1 against the surface.
- In forced-colors mode every variant has a visible boundary, `ghost` and
  `text` included.
- Development warning: no `children` and no `aria-label`.

## Forms

- `type="submit"` and `type="reset"` behave natively.
- A loading submit button does not submit.
- `name`, `value`, `form`, `formaction` and the other native attributes
  pass through.

## Styling hooks

**Attributes on the root**: `data-ui="button"`, `data-variant`,
`data-tone`, `data-size`, `data-loading` (while loading or pending).

**Recipe** (`recipes.button`):

| Key                                                                | Styles                                                       |
| ------------------------------------------------------------------ | ------------------------------------------------------------ |
| `base`                                                             | Layout, radius, focus ring, transitions, disabled appearance |
| `sizes.sm` / `md` / `lg`                                           | Height, padding, text size, gap, icon size                   |
| `variants.<variant>`                                               | Colors and states of each variant in the neutral tone        |
| `tones.critical.<variant>`                                         | The same for the critical tone                               |
| `parts.icon`, `parts.label`, `parts.trailingIcon`, `parts.spinner` | The parts                                                    |

Shared recipes: [`pressable`](../foundations/recipes.md#shared-recipes)
for hover, pressed and focus-ring behavior, applied before this recipe.

`Link` and `IconButton` use this same recipe, so the three can never drift
apart. Interaction states must therefore work on both a `<button>` and an
`<a>`, and the disabled appearance applies to native `:disabled` and to
`aria-disabled="true"` when the element is not loading, which is how a
disabled `Link` is marked.

**Component tokens**: `--ui-button-radius`, `--ui-button-gap`,
`--ui-button-font-weight`. Heights and paddings come from the shared
control-size tokens.

## Configuration

- `defaults.Button` — default props.
- Icons: `spinner`.
- Labels: `labels.button.loading` ("Loading"), announced while loading.

## Usage sketches

```svelte
<Button variant="primary" type="submit">Save</Button>

<Button icon={PlusIcon}>Add supplier</Button>

<Button variant="ghost" tone="critical" icon={TrashIcon} onclick={() => remove(row)}>Delete</Button>

<!-- remove() returns a promise: the button is busy until it settles -->
```

## Decisions

- **`type` defaults to `"button"`.** v0 passed the browser default through,
  which is `submit`: any button inside a form submitted it unless told
  otherwise. Submitting is now always written out.
- **`variant` defaults to `"secondary"`.** v0 defaulted to `primary`. The
  primary button is meant to be the one loud element of a view, so it
  should be a deliberate choice, and the default should be what most
  buttons are.
- **`tone` is separate from `variant`.** A destructive action is not a
  fifth variant; it is a meaning that applies to every level of emphasis.
- **No `href`.** Navigation is `Link`. A button that is secretly an anchor
  gets the keyboard and screen-reader behavior of neither right.
- **No `fullWidth` or `block` prop.** One utility class does it.
- **Loading keeps focus.** Switching to native `disabled` would drop focus
  and, in a form, drop the button's value from the submission.
- Carried over from v0: interaction styles are written so they also apply
  to anchors, because `Link` shares the recipe.

Corrections made while building (D30):

- **An ignored click stops at the button.** A loading or pending button does
  with a click what a disabled one does: nothing, for anyone. The first
  version only said that the button's own handler does not run.
- **A text button is one box in Chromium and WebKit.** Those engines never
  lay a `<button>` out as plain inline text. It still takes its height from
  the text around it, which is what the variant is for.

## Acceptance checklist

- [x] Renders a `<button type="button">` by default; `type` can be set.
- [x] All 4 variants × 2 tones × 3 sizes render from the recipe, in light
      and dark.
- [x] A `sm`, `md` and `lg` button is exactly as tall as a `TextInput` of the
      same size. (`theme/sizes.svelte.test.ts` holds every control that is a
      box to the control height of its size, in both densities.)
- [x] `disabled`: not focusable, handler not called.
- [x] `loading`: focusable, handler not called by pointer or keyboard, form
      not submitted, `aria-busy` and `aria-disabled` set, width unchanged;
      the loading label is announced once the spinner delay has passed and
      not for a shorter action.
- [x] A handler returning a promise: second activation ignored; spinner
      only after the delay; state cleared on resolve and on reject; the
      rejection still reaches the page.
- [x] Icons and spinner are hidden from assistive technology.
- [x] Rest props, native handlers and attachments reach the `<button>`;
      `ref` is the `<button>`.
- [x] `class` overrides recipe classes; `classes` reach their parts.
- [ ] Hit area is at least 44 px on a coarse pointer at every size. (The 24
      px minimum is measured. The 44 px one is in the recipe behind
      `pointer-coarse:`; the test browsers have no coarse pointer to measure
      it with.)
- [x] Visible boundary in forced-colors mode for every variant. (Read from
      computed styles with forced colors emulated in Chromium; not yet seen
      in the contrast themes of Windows.)
- [x] A project-added variant renders and type-checks. (Renders, and an
      unknown value warns in development. The declaration was checked once
      against the built declarations of the package, for `ButtonVariants`,
      `BadgeTones` and `TabsVariants`: with it the new value is taken,
      without it refused. No test repeats that: a declaration widens the type
      for the whole program it is in.)

## Open questions

None. The default `variant` and the promise-driven loading state were
settled as D15 and D16.
