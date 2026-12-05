# Badge

Status: Built (2026-12-02) · Tier 1.0 · Phase 1 · v0: `Badge`, extended

## Purpose

A small label that states the status of the thing it sits next to: "Paid",
"3 pending", "Draft", "Beta", a count in a tile header. It is read, never
operated. For a state that is one of a few and changes (online, syncing,
failed) there is a quieter form, a colored dot before plain text
(`variant="dot"`).

**Badge or Tag.** A badge is something the _application_ says about a
thing, and its tone carries meaning. A [`Tag`](./tag.md) is a piece of the
_user's_ data (a chosen option, a typed keyword, an applied filter) and can
be removed. If the user put it there, it is a tag.

Use something else when:

| Need                                    | Use                      |
| --------------------------------------- | ------------------------ |
| A removable token of user data          | `Tag`.                   |
| A message with a title, text or actions | [`Alert`](./alert.md).   |
| Something pressable                     | [`Button`](./button.md). |

## Anatomy

| Part  | `data-ui`     | Element  | Notes                                  |
| ----- | ------------- | -------- | -------------------------------------- |
| Root  | `badge`       | `<span>` | The target element.                    |
| Dot   | `badge.dot`   | `<span>` | Only with `variant="dot"`. Decorative. |
| Icon  | `badge.icon`  | wrapper  | Optional. Decorative.                  |
| Label | `badge.label` | `<span>` | The `children`.                        |

## API

### Types

```ts
type BadgeVariant = "soft" | "solid" | "outline" | "dot";
type BadgeTone = Tone; // all six
```

Both are extendable: `BadgeVariants` and `BadgeTones`
([recipes](../foundations/recipes.md#typing-an-extension)).

### Variants

| Variant   | Looks like                                                             | Use for                                                            |
| --------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------ |
| `soft`    | A quiet tinted background with text in the tone                        | Most statuses. The default.                                        |
| `solid`   | Filled with the tone's solid color                                     | The one status on a view that must not be missed.                  |
| `outline` | A border in the tone on a bare background                              | Secondary metadata, dense tables.                                  |
| `dot`     | A small dot in the tone before plain text; no background and no border | A state that is one of a few and changes: online, syncing, failed. |

### Props

Rest props go to the root. The props type extends
`HTMLAttributes<HTMLSpanElement>`.

| Prop       | Type                          | Default     | Notes                                                                               |
| ---------- | ----------------------------- | ----------- | ----------------------------------------------------------------------------------- |
| `tone`     | `BadgeTone`                   | `"neutral"` | What the status means.                                                              |
| `variant`  | `BadgeVariant`                | `"soft"`    | How loud it is.                                                                     |
| `size`     | `Size`                        | `"md"`      | Does not follow density; see [Decisions](#decisions).                               |
| `icon`     | `IconSource`                  | —           | Leading icon. Not rendered with `variant="dot"`, where the dot is the leading mark. |
| `children` | `Snippet`                     | required    | The text.                                                                           |
| `class`    | `ClassValue`                  | —           | Root.                                                                               |
| `classes`  | parts: `dot`, `icon`, `label` | —           |                                                                                     |
| `ref`      | `HTMLSpanElement \| null`     | `null`      | Bindable.                                                                           |

### Snippets

Only `children`.

### Callbacks

None.

### Exported methods

None.

## Behavior

- **Inline.** A badge flows with text and aligns to the text baseline of
  what surrounds it.
- **One line.** The text does not wrap and is not truncated; a badge grows
  with its text. Keep it to a word or two.
- **Numbers.** A count is ordinary text. Capping ("99+") and formatting
  are the consumer's, through the
  [formatting engine](../engines/formatting.md) where a locale matters.
- **Not interactive.** No hover or focus styles, no pointer cursor, no
  click handling of its own. Wrap it in a button or link if a status must
  be pressable; the badge stays a label.
- **The dot variant** has no box: the dot sits before the text, centered
  on its line, and the text takes the default text color. The dot
  takes the tone's solid color. It scales with `size`.
- **Changes are not announced.** A badge is static text. When a status
  change must be announced, the surrounding region does it (a status
  message, a toast).
- **Small screens and touch.** No special behavior.

## Keyboard

None.

## Accessibility

- A `<span>` of text with no role. The text is the content; a screen
  reader reads it in place.
- **Tone is never the only signal**: the text must say the status
  ("Overdue", not a red dot). The icon is decorative and hidden from
  assistive technology.
- With `variant="dot"` the dot is decorative and hidden from assistive
  technology too; the text is still required and carries the status. The
  dot meets 3:1 against the surface in every tone, and the text is the
  default text color, so it meets 4.5:1 without depending on the tone.
- Text meets 4.5:1 against the badge's background in every tone and
  variant, in light and dark. The `outline` border meets 3:1 against the
  surface.
- In forced-colors mode every variant has a visible border; the dot is
  drawn in a system color.
- A badge that holds only a number should sit next to, or inside, the
  thing it counts, so the number has context when read.

## Forms

None.

## Styling hooks

**Attributes on the root**: `data-ui="badge"`, `data-variant`, `data-tone`,
`data-size` (always: the size does not come from density).

**Recipe** (`recipes.badge`):

| Key                                      | Styles                                                                                                        |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `base`                                   | Layout, radius, weight, no wrapping                                                                           |
| `sizes.sm` / `md` / `lg`                 | Height, padding, text size, icon size                                                                         |
| `tones.<tone>`                           | Points the badge's color tokens (below) at that tone's global tokens                                          |
| `variants.<variant>`                     | Which of the color tokens the background, text and border use. `variants.dot` removes the box and its padding |
| `parts.dot`, `parts.icon`, `parts.label` | The parts                                                                                                     |

Tone and variant are independent: a tone entry only assigns colors and a
variant entry only uses them. A project tone is therefore one class list,
and it works with every variant.

**Component tokens**:

| Token                 | Default for `tone="neutral"` | Used by                              |
| --------------------- | ---------------------------- | ------------------------------------ |
| `--ui-badge-solid`    | `--ui-neutral`               | `solid` background; the dot of `dot` |
| `--ui-badge-on-solid` | `--ui-on-neutral`            | `solid` text                         |
| `--ui-badge-soft`     | `--ui-neutral-soft`          | `soft` background                    |
| `--ui-badge-on-soft`  | `--ui-on-neutral-soft`       | `soft` and `outline` text            |
| `--ui-badge-line`     | `--ui-neutral-line`          | `outline` border                     |
| `--ui-badge-radius`   | `--ui-radius-control`        | all                                  |

## Configuration

- `defaults.Badge` — default props.
- Labels: none. Icons: none.

## Usage sketches

```svelte
<Badge>Draft</Badge>
<Badge tone="positive">Paid</Badge>
<Badge tone="critical" variant="solid" icon={AlertIcon}>Overdue</Badge>
<Badge tone="info" variant="outline" size="sm">Beta</Badge>

<!-- A changing state, shown quietly -->
<Badge variant="dot" tone="positive">Online</Badge>
<Badge variant="dot" tone="warning">Syncing</Badge>

<TileHeader>
  {#snippet title()}Open orders <Badge>{count}</Badge>{/snippet}
</TileHeader>
```

## Decisions

- **All six tones.** v0 had four (`neutral`, `positive`, `warning`,
  `critical`). `info` and `accent` complete the shared `Tone` type, so a
  badge can take any tone an alert or a toast can.
- **`variant` added.** v0 had the soft look only.
- **Soft by default.** Carried over from v0: muted backgrounds, so the
  text carries the meaning and the page keeps one loud element.
- **Tones assign tokens, variants use them.** It keeps the recipe flat
  (six tones plus four variants, not twenty-four entries) and makes a
  project tone or variant a single entry.
- **`size` does not follow density.** A badge is content, not a control;
  its `md` already fits a compact row. Its default is a fixed `md`.
- **Control radius, not a pill.** v0's badge was fully rounded. In v1 the
  pill shape belongs to `Tag`, so the two read differently at a glance.
  One token (`--ui-badge-radius`) brings the pill back.
- **A status dot is a variant, not a component** (D24). The catalogue had
  planned a separate `StatusDot`. It would have had `Badge`'s props, tones
  and rules (text required, never interactive), so it is one more entry on
  the `variant` axis instead. Because tones assign tokens and variants use
  them, every tone works with it for free.
- **Never interactive.** A removable or pressable token is a `Tag` or a
  button; mixing the two made v0's "chip" ambiguous.
- **Rest props are forwarded.** v0's `Badge` dropped them.

Corrections made while building (D30):

- **The dot is drawn as a border**, so forced colors, which drops a
  background, still shows it.

## Acceptance checklist

- [x] All 6 tones × 4 variants × 3 sizes render from the recipe, in light
      and dark.
- [x] `variant="dot"`: a dot in the tone before default-colored text, no
      background or border; the dot is hidden from assistive technology,
      meets 3:1 against the surface and is visible in forced-colors mode; an
      `icon` is not rendered. (Forced colors read from computed styles with
      the mode emulated in Chromium.)
- [x] Text contrast is at least 4.5:1 in every combination; the outline
      border at least 3:1.
- [x] The text does not wrap; the badge grows with it.
- [x] The icon is hidden from assistive technology and sized by `size`.
- [x] No hover, focus or pointer styles.
- [x] A project tone added through `recipes.badge.tones` works with all four
      variants and type-checks after augmenting `BadgeTones`. (Renders in all
      four variants. The declaration was checked once against the built
      declarations of the package, for `ButtonVariants`, `BadgeTones` and
      `TabsVariants`: with it the new value is taken, without it refused. No
      test repeats that: a declaration widens the type for the whole program
      it is in.)
- [x] `--ui-badge-radius` set to the pill radius gives a pill.
- [x] Visible border in forced-colors mode for every variant. (Read from
      computed styles with forced colors emulated in Chromium; not yet seen
      in the contrast themes of Windows.)
- [x] Rest props and attachments reach the root; `ref` is the root.

## Open questions

| #   | Question                                                          | Leaning                                                                                  |
| --- | ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| BD1 | Badge radius: the control radius (proposed) or the pill of v0?    | Control radius, to tell badges from tags. It is one token either way.                    |
| BD2 | Should there be a count mode (`count`, `max`) that caps at "99+"? | Not in 1.0. It is one line of formatting in the consumer's code.                         |
| BD3 | Should the dot be able to pulse slowly for a "live" state?        | Not in 1.0. Add a boolean when a screen needs it; it must be static with reduced motion. |
