# Design tokens

Status: In review · Tier 1.0 · Phase 0 · v0: new; replaces the palette
hard-coded in `coreTheme`

The full token list for the direction set in [theming](theming.md). A token
is a CSS custom property named `--ui-<name>`. Components and recipes use
tokens for every visual value; none of them names a palette color, a pixel
radius or a duration directly.

## Rules

- **Role names, not values.** A token says what it is for (`--ui-surface`),
  never what it looks like (`--ui-stone-100`).
- **One name in CSS and in Tailwind.** The token `--ui-<name>` is the
  utility `<prefix>-ui-<name>`: `--ui-surface` is `bg-ui-surface`,
  `--ui-muted` is `text-ui-muted`, `--ui-radius-control` is
  `rounded-ui-control`.
- **Declared per theme.** Color and shadow tokens get a value in every
  theme. Type, space, shape and motion tokens are declared once and shared
  by all themes, unless a theme chooses to change them.
- **Overridable anywhere.** Setting a token on any element changes it for
  that element's subtree, popups opened from inside it included (popups are
  not moved elsewhere in the DOM, so they inherit).
- **No token is declared in terms of another.** A custom property that is
  declared as `var(--other)` is resolved where it is declared, so a later
  override of `--other` further down the tree would not reach it. Three
  consequences are part of this spec: utilities are registered so that they
  read the `--ui-…` variable directly at the point of use; component tokens
  are never declared, only read with a fallback
  (`var(--ui-button-radius, var(--ui-radius-control))`); and the
  current-size tokens, which are the one deliberate exception, are
  re-declared by every density scope (see
  [The current size](#the-current-size)).
- **Contrast is part of the contract.** A theme's values must keep the
  pairs below at their minimums: text on its surface 4.5:1, control
  boundaries and the focus ring 3:1 against what they sit on.

## Color

### Surfaces

| Token           | Role                                                                 |
| --------------- | -------------------------------------------------------------------- |
| `--ui-canvas`   | The page behind tiles; shows through the gutters.                    |
| `--ui-surface`  | Tiles and other resting surfaces. One shade from the canvas.         |
| `--ui-raised`   | Surfaces above the page: popups, menus, dialogs, drawers, toasts.    |
| `--ui-sunken`   | Recessed areas: a control's wash, a track, a code block.             |
| `--ui-inverse`  | Inverted surfaces: tooltips.                                         |
| `--ui-backdrop` | The veil behind modal surfaces. Includes its own transparency.       |

### Interaction washes

Translucent layers put over a surface, so they work on any of the surfaces
above.

| Token           | Role                                                        |
| --------------- | ----------------------------------------------------------- |
| `--ui-hover`    | Hovered row, item or ghost control.                         |
| `--ui-active`   | The same while pressed, and the keyboard-highlighted item.  |
| `--ui-selected` | A selected row or item at rest.                             |

### Text

| Token               | Role                                              |
| ------------------- | ------------------------------------------------- |
| `--ui-text`         | Default text.                                     |
| `--ui-muted`        | Secondary text: descriptions, labels of lesser weight. |
| `--ui-subtle`       | Tertiary text: placeholders, hints, group labels. |
| `--ui-disabled`     | Text of disabled controls.                        |
| `--ui-on-inverse`   | Text on `--ui-inverse`.                           |

### Lines

| Token                     | Role                                                                      |
| ------------------------- | ------------------------------------------------------------------------- |
| `--ui-line`               | The hairline: a tile's border, a popup's border.                          |
| `--ui-line-hover`         | A surface's border while hovered or focused within. One small step.       |
| `--ui-line-strong`        | Inner lines (dividers, grid lines). One step past `--ui-hover`, so they stay visible on a hovered row. |
| `--ui-line-control`       | A control's boundary. Meets 3:1 against the surface.                      |
| `--ui-line-control-hover` | The same while hovered.                                                   |

### Accent and tones

`accent` is the brand color; `neutral` is the ink used for unbranded
emphasis. The four status tones follow the same shape.

For each `<tone>` of `neutral`, `accent`, `info`, `positive`, `warning`,
`critical`:

| Token                    | Role                                                  |
| ------------------------ | ----------------------------------------------------- |
| `--ui-<tone>`            | The solid color: a filled button, a solid badge.      |
| `--ui-on-<tone>`         | Text and icons on the solid color.                    |
| `--ui-<tone>-soft`       | A quiet background: a soft badge, an alert.           |
| `--ui-on-<tone>-soft`    | Text and icons on the soft background.                |
| `--ui-<tone>-line`       | A border in the tone: an alert's edge, an invalid control. |

Tones that fill pressable things also have interaction steps:
`--ui-accent-hover`, `--ui-accent-active`, `--ui-neutral-hover`,
`--ui-neutral-active`, `--ui-critical-hover`, `--ui-critical-active`.

In the default themes `accent` has the same values as `neutral` (theming
open question T1), so a project gets a brand color by setting the accent
tokens and nothing else.

### Focus

| Token               | Role                                        | Default |
| ------------------- | ------------------------------------------- | ------- |
| `--ui-focus`        | Focus ring color. 3:1 against every surface. | per theme |
| `--ui-focus-width`  | Ring thickness.                             | `2px`   |
| `--ui-focus-offset` | Gap between the element and its ring.       | `2px`   |

The ring is an outline (it survives forced-colors mode and never shifts
layout). A theme may recolor it; it may not remove it.

## Type

| Token                                   | Role                                               |
| --------------------------------------- | -------------------------------------------------- |
| `--ui-font-sans`, `--ui-font-mono`      | Font families.                                     |
| `--ui-font-size-xs` … `-xl`             | Five steps: `xs`, `sm`, `md`, `lg`, `xl`.          |
| `--ui-line-height-xs` … `-xl`           | The line height paired with each size step.        |
| `--ui-font-weight-normal`, `-medium`, `-strong` | Three weights.                             |

## Space and size

| Token                                         | Role                                                                    |
| --------------------------------------------- | ----------------------------------------------------------------------- |
| `--ui-control-height-sm` / `-md` / `-lg`      | Height of every control and button of that size.                        |
| `--ui-control-padding-sm` / `-md` / `-lg`     | Inline padding of a control's box.                                      |
| `--ui-control-font-size-sm` / `-md` / `-lg`   | Text size inside a control.                                             |
| `--ui-control-icon-sm` / `-md` / `-lg`        | Icon size inside a control.                                             |
| `--ui-control-floating-height-sm` / `-md` / `-lg` | Height of a box control with a floating label.                      |
| `--ui-control-gap`                            | Gap between the parts inside a control (icon, text, buttons).           |
| `--ui-item-height-sm` / `-md` / `-lg`         | Minimum height of a row in a list, menu or popup.                       |
| `--ui-item-padding`                           | Inline padding of such a row.                                           |
| `--ui-field-gap`                              | Gap between a field's label, control and messages.                      |
| `--ui-tile-padding`                           | Inner padding of a tile.                                                |
| `--ui-gutter`                                 | Gap between tiles, where the canvas shows through.                      |
| `--ui-popup-padding`                          | Inner padding of popups.                                                |
| `--ui-popup-offset`                           | Gap between an anchor and its popup: the default of the `offset` prop. Component tokens such as `--ui-popover-offset` default to it. |
| `--ui-modal-padding`                          | Inner padding of dialogs, drawers and sheets.                           |
| `--ui-hit-target`                             | Minimum hit area on coarse pointers. `44px`.                            |
| `--ui-hit-target-min`                         | Minimum hit area on any pointer. `24px`.                                |
| `--ui-sheet-max-height`                       | Tallest a bottom sheet gets. `85dvh`.                                   |

### The current size

Each sized token also exists without a size suffix: `--ui-control-height`,
`--ui-control-padding`, `--ui-control-font-size`, `--ui-control-icon`,
`--ui-control-floating-height`, `--ui-item-height`. These are *the size in
effect here*. They default to the `md` values, and
[density](density.md) re-points them.

A component without a `size` prop uses the unsuffixed tokens. A component
with `size="lg"` uses the `-lg` tokens. That is the whole mechanism behind
"size defaults from density".

The unsuffixed tokens are declared as references to the sized ones, on the
root and again on every element that carries a density attribute. So a
project that overrides a sized token (`--ui-control-height-md`) must do it
on the root or on an element with a density attribute; set anywhere else,
it changes explicitly sized controls there but not the default-sized
ones.

## Shape

| Token                 | Role                                                   |
| --------------------- | ------------------------------------------------------ |
| `--ui-radius-control` | Controls, buttons, badges, items.                      |
| `--ui-radius-surface` | Tiles and alerts.                                      |
| `--ui-radius-popup`   | Popups, dialogs, toasts, the top corners of sheets.    |
| `--ui-radius-pill`    | Fully rounded: tags, switches, avatars.                |
| `--ui-line-width`     | Border thickness. `1px`.                               |

## Elevation

| Token               | Role                                 |
| ------------------- | ------------------------------------ |
| `--ui-shadow-popup` | Popups, menus, tooltips, toasts.     |
| `--ui-shadow-modal` | Dialogs, drawers, sheets.            |

Tiles have no shadow in the default look; a border separates them.

## Motion

| Token                  | Role                                                       | Default  |
| ---------------------- | ---------------------------------------------------------- | -------- |
| `--ui-duration-fast`   | State changes: hover, press, check.                        | `100ms`  |
| `--ui-duration-normal` | Popups entering and leaving; collapsing.                   | `160ms`  |
| `--ui-duration-slow`   | Large surfaces: sheets, drawers, dialogs.                  | `280ms`  |
| `--ui-ease-out`        | Entering.                                                  |          |
| `--ui-ease-in`         | Leaving.                                                   |          |
| `--ui-ease-in-out`     | Moving between two resting states.                         |          |
| `--ui-delay-spinner`   | How long a pending control waits before showing a spinner. | `150ms`  |

Under a reduced-motion preference the theme file sets the durations of
movement to zero; opacity changes may remain.

Timings that script has to know as numbers (a tooltip's open delay, a
toast's lifetime) are props with defaults in [config](config.md), not
tokens.

## Breakpoint

The library has one breakpoint: the width below which a viewport is
*compact* ([conventions §11](../../conventions.md#11-responsive-and-touch)).

| Theme value                 | Default  | Gives                                                              |
| --------------------------- | -------- | ------------------------------------------------------------------ |
| `--breakpoint-ui-compact`   | `40rem`  | The Tailwind variants `max-ui-compact:` (compact viewports) and `ui-compact:` (everything wider) |

- It is a Tailwind theme breakpoint, not a `--ui-…` token, because a custom
  property cannot be used inside a media query; Tailwind resolves it when
  the project's CSS is built.
- A project changes it by overriding the theme breakpoint in its own
  stylesheet, below the theme import, and in no other way.
- A theme value that is only used in variants is not emitted as a custom
  property, so the theme file publishes it explicitly as
  `--ui-compact-breakpoint` on the root, derived from the theme
  breakpoint. Script reads that
  ([presentation](../engines/presentation.md)). It follows a project's
  override of the theme breakpoint. Setting `--ui-compact-breakpoint`
  directly is not supported: it would move script and leave the media
  queries behind.
- The same width is also registered as a container size, which gives the
  container-query variants `@max-ui-compact:` and `@ui-compact:`. A
  component that changes its own layout when its container is narrow
  ([conventions §11](../../conventions.md#11-responsive-and-touch)) uses
  those, so "narrow" means the same width whether it is the viewport or a
  container that is measured.
- It is global. It cannot differ per region or per theme.

## Set by the library, read by styles

Engines publish measurements as custom properties on the element they
position. They are for recipes and project CSS to read. Setting them has no
effect.

| Property                  | On                 | Meaning                                              |
| ------------------------- | ------------------ | ---------------------------------------------------- |
| `--ui-anchor-width`       | anchored overlays  | Width of the anchor.                                 |
| `--ui-anchor-height`      | anchored overlays  | Height of the anchor.                                |
| `--ui-available-width`    | anchored overlays  | Room between the anchor and the viewport edge, minus `viewportPadding`. |
| `--ui-available-height`   | anchored overlays  | The same, vertically.                                |
| `--ui-transform-origin`   | anchored overlays  | The corner or edge facing the anchor, for transitions. |
| `--ui-drag-offset`        | sheets, drawers, toasts | How far the surface is currently dragged.       |
| `--ui-content-height`     | collapsible content | The content's natural height, for height transitions. |
| `--ui-visual-viewport-height` | the root element | Height of the visual viewport, which shrinks when an on-screen keyboard opens. |
| `--ui-compact-breakpoint` | the root element   | The compact breakpoint, for script to read ([Breakpoint](#breakpoint)). |
| `--ui-progress-fraction`  | `Progress`         | The completed share, from 0 to 1.                    |
| `--ui-tree-level`         | `Tree` rows        | The row's depth, starting at 0, for indentation.     |
| `--ui-slider-fraction`    | `Slider`           | The thumb's position along the track, from 0 to 1.   |

## Component tokens

A component may define a few tokens of its own, named
`--ui-<component>-<property>` (`--ui-button-radius`). Each one defaults to a
global token, or to a literal where no global token fits (a sidebar's
width), and each is listed in the component's spec under Styling hooks.
Rules:

- The library never declares a component token. A recipe reads it with the
  global token as its fallback, so the token only has a value where a
  project sets one, and overriding the global token on a subtree still
  reaches the component there.

- A component token exists only where tuning one component apart from the
  others is a realistic need. It is not a second copy of the recipe.
- Its name uses the component's kebab-case name.
- Names that are neither listed here nor in a component spec are private
  and may change.

## Themes

`light` and `dark` each give a value to every color and shadow token and
set `color-scheme`, so browser-drawn pieces that remain (scrollbars, text
selection, the caret) follow the theme. The theme file also sets scrollbar
colors from the tokens for the whole page, so every scrolling element is
themed, not only a [`ScrollArea`](../components/scroll-area.md). A project theme does the same under
its own name. Switching is covered in [theme switching](theme-switching.md).

## Tailwind

The theme file registers the tokens with Tailwind so the utilities exist:

| Tokens                         | Utilities, for example                                      |
| ------------------------------ | ----------------------------------------------------------- |
| Colors                         | `bg-ui-surface`, `text-ui-muted`, `border-ui-line`, `ring-ui-focus`, `bg-ui-critical-soft` |
| Radii                          | `rounded-ui-control`, `rounded-ui-popup`                    |
| Shadows                        | `shadow-ui-popup`                                           |
| Fonts and font sizes           | `font-ui-sans`, `text-ui-sm` (size and its line height)     |
| Sizes and spacing              | `h-ui-control`, `h-ui-control-lg`, `px-ui-control`, `gap-ui-control`, `p-ui-tile`, `gap-ui-gutter` |
| Durations and easings          | `duration-ui-fast`, `ease-ui-out`                           |

The registration is inline: a utility's CSS reads the `--ui-…` variable
directly, with no intermediate theme variable declared on the root. That is
what makes an override on a nested element (a themed region, a density
scope) reach the utilities used inside it.

A font-size utility and a text-color utility share the `text-` prefix. The
size steps are `xs`, `sm`, `md`, `lg`, `xl` and no color token uses those
names, so the two never collide.

## To verify when building

- The exact Tailwind v4 theme namespaces that produce the utilities above,
  and that each resolves to the variable at runtime, not to a copied value.
- That spacing-type utilities (`h-ui-control`) can be registered by name,
  or else are written with Tailwind's variable shorthand.
- That `tailwind-merge` is configured to treat the `ui-` utilities as
  members of their groups, so `class="bg-red-500"` beats `bg-ui-surface`.
- That the container-query variants can be registered from the same value
  as the viewport breakpoint, so the two cannot drift.
- That a theme breakpoint declared in the package's `theme.css` produces
  the `max-ui-compact:` and `ui-compact:` variants, can be overridden from
  the project's stylesheet, and is readable from script at runtime.
- Default values for every token in `light` and `dark`, checked against the
  contrast minimums above.

## Decisions

- **Semantic roles only.** v0 named palette steps in every recipe, which is
  why a project could not rebrand.
- **Washes are translucent.** One hover token works on tiles, popups and
  dialogs alike, where v0 needed a hover color per surface.
- **`accent` and `neutral` are both tones.** The default look is neutral
  ink; a brand color is an override of one token family, not a new theme.
- **No z-index tokens.** Overlays use the top layer
  ([layers](../engines/layers.md)).
- **One breakpoint, declared in CSS.** Page shells must be right at first
  paint on a phone, before any script runs, so the compact breakpoint has
  to exist in CSS. Declaring it there and reading it from script gives one
  source; a config value next to it would be a second one to keep in step.
- **Unsuffixed "current size" tokens** make density a pure CSS scope with
  no script and no context ([density](density.md)).

## Acceptance checklist

- [ ] Every token in this document is declared in `theme.css` for `light`
      and `dark`.
- [ ] No recipe or component contains a palette color, a literal radius, a
      literal duration or a `dark:` variant.
- [ ] Overriding a token on `:root` restyles every component that uses it;
      overriding it on an element restyles only that subtree, including
      popups opened from inside it.
- [ ] Every text and boundary pair meets its contrast minimum in both
      themes.
- [ ] Every `ui-` utility in the Tailwind table exists and resolves to its
      variable.
- [ ] A project `class` overrides the matching `ui-` utility.
- [ ] Reduced motion zeroes movement durations.

## Open questions

| #   | Question                                                                                  | Leaning                                                                 |
| --- | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| TK1 | Are five type steps and three control sizes enough, or does the table layout need an `xs` control size? | Enough. Compact density covers dense tables; add a size only when a real screen needs it. |
| TK2 | Should tones also get a `-hover` step for soft backgrounds (hoverable alerts, clickable badges)? | Not in 1.0. The hover wash over a soft background is sufficient.        |
