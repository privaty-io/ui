# Kbd

Status: Built (2026-12-02) · Tier 1.0 · Phase 1 · v0: `Kbd`, kept

## Purpose

Shows a keyboard key: a shortcut hint in a menu item or tooltip, "press
<kbd>Esc</kbd> to close" in running text.

Use something else when:

| Need                            | Use                                                  |
| ------------------------------- | ---------------------------------------------------- |
| Showing code or a command       | A `<code>` element, or `CodeBlock` (later).          |
| Making a shortcut actually work | The project's own key handling. `Kbd` only displays. |

## Anatomy

| Part  | `data-ui`   | Element  | Notes                                                                                                                 |
| ----- | ----------- | -------- | --------------------------------------------------------------------------------------------------------------------- |
| Root  | `kbd`       | `<kbd>`  | The target element.                                                                                                   |
| Glyph | `kbd.glyph` | `<span>` | Only with `label`: wraps `children` and hides them from assistive technology. Unstyled.                               |
| Label | —           | `<span>` | Only with `label`: the name as visually hidden text ([`VisuallyHidden`](../foundations/utilities.md#visuallyhidden)). |

## API

### Types

None.

### Props

Rest props go to the root. The props type extends
`HTMLAttributes<HTMLElement>`.

| Prop       | Type                  | Default  | Notes                                                                                        |
| ---------- | --------------------- | -------- | -------------------------------------------------------------------------------------------- |
| `children` | `Snippet`             | required | The key: a letter, a name, a symbol.                                                         |
| `label`    | `string`              | —        | The key's name, for a key shown as a symbol or an abbreviation. Read in place of `children`. |
| `class`    | `ClassValue`          | —        | Root.                                                                                        |
| `ref`      | `HTMLElement \| null` | `null`   | Bindable.                                                                                    |

### Snippets

Only `children`.

### Callbacks

None.

### Exported methods

None.

## Behavior

- **One key per `Kbd`.** A combination is several of them next to each
  other; any separator ("+", "then") is plain text written by the
  consumer.
- **Inline.** Sits on the text baseline and does not change the line
  height of the text it is in.
- **Size.** Follows the text around it, one step smaller. There is no
  `size` prop.
- **Any surface.** It is legible on a tile, in a popup and on the inverse
  surface of a tooltip, because its border and background derive from the
  current text color.
- The text does not wrap.

## Keyboard

None.

## Accessibility

- A native `<kbd>`, which is the semantic element for user input.
- A key shown as a symbol is read poorly or not at all. Give it a name
  with `label`: `<Kbd label="Command">⌘</Kbd>`. The name is rendered as
  visually hidden text and the glyph is hidden from assistive technology.
  `aria-label` would not work here: `<kbd>` has no role, and a name on a
  role-less element is ignored.
- A shortcut hint is supplementary. The action it belongs to must be
  reachable without it.
- The cap's border stays visible in forced-colors mode.

## Forms

None.

## Styling hooks

**Attributes on the root**: `data-ui="kbd"`.

**Recipe** (`recipes.kbd`):

| Key    | Styles                                                      |
| ------ | ----------------------------------------------------------- |
| `base` | The key cap: border, background, radius, padding, mono font |

**Component tokens**: none.

Global tokens used: `--ui-font-mono`, `--ui-radius-control`,
`--ui-line-width`.

## Configuration

- No `defaults` entry: a key cap has no prop to default.
- Labels: none. Icons: none.

## Usage sketches

```svelte
<p>Press <Kbd>Esc</Kbd> to close.</p>

<Kbd label="Control">Ctrl</Kbd> + <Kbd>K</Kbd>

<!-- A key shown as a symbol gets a name -->
<span>Save <Kbd label="Command">⌘</Kbd><Kbd>S</Kbd></span>
```

## Decisions

- **Kept as in v0**: a real `<kbd>` styled as a key cap, content as
  `children`.
- **Rest props and `ref` added.** v0's `Kbd` dropped unknown props.
- **`label`, not `aria-label`, names a symbol key.** ARIA does not allow a
  name on an element without a role, so screen readers ignore it on
  `<kbd>`. Visually hidden text next to a hidden glyph is read
  everywhere.
- **Colors derive from the text color**, not from surface tokens, so one
  recipe works on normal and inverse surfaces. v0 hard-coded a light and
  a dark palette.
- **No `keys` prop and no platform detection.** Rendering "⌘" on a Mac and
  "Ctrl" elsewhere needs the platform, which the server does not know;
  the markup would differ after hydration.
- **No `size` prop.** It scales with the text it annotates.

Corrections made while building (D30):

- **No `defaults.Kbd`**, for the reason given for
  [`Canvas`](./canvas.md#decisions).

## Acceptance checklist

- [x] Renders a `<kbd>` styled as a key cap.
- [x] Sits inline without changing the surrounding line height.
- [x] Legible on a tile, in a menu, and in a tooltip, in light and dark. (Its
      border and fill are mixed from the text color, so it follows the
      surface it is on. Checked on a tile in light and dark. In the bubble of
      a tooltip and on the surface of a menu the text was measured against
      the fill of the cap, in Chromium, in both themes: 10.7 to 1 at the
      least, and 5.7 to 1 in the muted color of a row's shortcut.)
- [x] With `label`, a screen reader reads the label and not the glyph;
      without it, the content is read as is.
- [x] Rest props reach the `<kbd>`; `ref` is the `<kbd>`.
- [x] Border visible in forced-colors mode. (Read from computed styles with
      forced colors emulated in Chromium; not yet seen in the contrast
      themes of Windows.)

## Open questions

| #   | Question                                                                           | Leaning                                                                                        |
| --- | ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| KB1 | Should the library offer a helper that formats a shortcut for the user's platform? | Not in 1.0. It needs a client-only render and a decision on how shortcuts are declared at all. |
