# Progress

Status: Built (2026-12-02) · Tier 1.0 · Phase 1 · v0: new

## Purpose

A bar that shows how far along something is: an upload, an import, steps
completed, a quota used. With no value it shows that work is under way
without saying how much is left. Where a bar does not fit (a button-sized
slot, the corner of a tile) the same thing is drawn as a ring
(`variant="circle"`).

Use something else when:

| Need                              | Use                          |
| --------------------------------- | ---------------------------- |
| A small "busy" signal             | [`Spinner`](./spinner.md).   |
| A placeholder for loading content | [`Skeleton`](./skeleton.md). |
| Position in a multi-step flow     | `Stepper` (later).           |
| A number the user sets            | `Slider` (1.x).              |

## Anatomy

| Part      | `data-ui`            | Element                                        | Notes                                                                                                                             |
| --------- | -------------------- | ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Root      | `progress`           | `<div>`                                        | Wraps everything. Takes `class`.                                                                                                  |
| Label     | `progress.label`     | `<span>`                                       | Visible unless `labelPlacement="hidden"`.                                                                                         |
| Value     | `progress.value`     | `<span>`                                       | The value as text. Only with `showValue` and a value.                                                                             |
| Track     | `progress.track`     | `<div>`                                        | The target element. Carries the progressbar role. The groove of the bar; with `variant="circle"`, the square that holds the ring. |
| Ring      | `progress.ring`      | SVG circle                                     | `variant="circle"` only. The unfilled ring.                                                                                       |
| Indicator | `progress.indicator` | `<div>`; an SVG circle with `variant="circle"` | The filled part: the bar's fill, or the ring's arc.                                                                               |

With `variant="circle"` the ring and the arc are drawn in one `<svg>`
inside the track, hidden from assistive technology, and the value text sits
in the middle of the ring.

## API

### Types

```ts
type ProgressVariant = "bar" | "circle";
type ProgressTone = Tone; // all six
```

Extendable: `ProgressVariants`, `ProgressTones`.

### Props

Rest props go to the track, before the role and the value attributes, so
nothing spread onto it can replace those. The props type extends
`HTMLAttributes<HTMLDivElement>`.

| Prop             | Type                                                  | Default        | Notes                                                                                                  |
| ---------------- | ----------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------ |
| `variant`        | `ProgressVariant`                                     | `"bar"`        | `circle` draws a ring instead of a bar. Same API and semantics. See [The circle](#the-circle).         |
| `value`          | `number \| null`                                      | `null`         | How far along, from `0` to `max`. `null` (or omitted) is indeterminate. Not bindable.                  |
| `max`            | `number`                                              | `100`          | The value that means complete. Must be greater than 0.                                                 |
| `label`          | `string \| Snippet`                                   | required       | What is progressing. The accessible name. Required unless `aria-label` or `aria-labelledby` is passed. |
| `labelPlacement` | `"top" \| "hidden"`                                   | `"top"`        | A subset of `LabelPlacement`. Not taken from the field config; this is not a form control.             |
| `showValue`      | `boolean`                                             | `false`        | Shows the value as text: at the end of the label row, or in the middle of the ring.                    |
| `formatValue`    | `(value: number, max: number) => string`              | locale percent | The text for the value, used on screen and for assistive technology.                                   |
| `tone`           | `ProgressTone`                                        | `"accent"`     | Color of the indicator.                                                                                |
| `size`           | `Size`                                                | `"md"`         | Thickness of the bar; diameter and thickness of the ring. Does not follow density.                     |
| `class`          | `ClassValue`                                          | —              | Root.                                                                                                  |
| `classes`        | parts: `label`, `value`, `track`, `ring`, `indicator` | —              |                                                                                                        |
| `ref`            | `HTMLDivElement \| null`                              | `null`         | Bindable. The track.                                                                                   |

### Snippets

None. `label` accepts a snippet in place of a string.

### Callbacks

None.

### Exported methods

None.

## Behavior

- **Determinate.** The indicator fills `value / max` of the track. Values
  below 0 or above `max` are clamped; a `value` that is not a finite
  number is treated as `null`.
- **Indeterminate.** A segment moves along the track continuously. No
  value text is shown.
- **Value text.** By default the fraction as a percentage in the
  configured locale, with no decimals ("40%", or "40 %" where the locale
  writes it so), from `Intl.NumberFormat`. `formatValue` replaces it
  ("4 of 10 files", "1.2 GB of 5 GB").
- **Changes animate.** The indicator moves to a new value with a short
  transition from motion tokens, so jumps read as progress. With reduced
  motion it moves at once, and the indeterminate segment is replaced by a
  slow pulse of the whole indicator.
- **Completion.** At `max` the bar is full and stays. It does not hide
  itself, change tone or fire anything; what happens next is the
  consumer's.
- **Width.** The bar fills its container. The label row never wraps the
  value under the label; a long label truncates.
- **Small screens and touch.** No special behavior. It is not
  interactive.

### The circle

`variant="circle"` changes the drawing and nothing else: `value`, `max`,
`label`, `tone`, `showValue` and `formatValue` mean the same.

- **Determinate.** A ring that fills clockwise from the top; the arc
  covers `value / max` of the circumference. The arc's ends are round.
- **Indeterminate.** A partial arc rotates continuously. With reduced
  motion it does not rotate; the arc pulses slowly instead.
- **Size.** The ring is as wide as it is tall and does not fill its
  container. `sm` is the size of an icon in a control, so it can stand
  where a spinner would; `md` is the height of a control; `lg` is twice
  that. The ring's thickness grows with the size.
- **Value text.** With `showValue`, the text sits in the middle of the
  ring at `md` and `lg`. At `sm` there is no room, so it is not drawn; it
  is still exposed to assistive technology.
- **Label.** Above the ring, or visually hidden. A ring in a tight slot
  normally uses `labelPlacement="hidden"`.
- **Changes animate** as on the bar: the arc moves to its new length, and
  moves at once with reduced motion.

## Keyboard

None. It is not focusable.

## Accessibility

- The track has `role="progressbar"`, `aria-valuemin="0"`,
  `aria-valuemax` set to `max`, and `aria-valuenow` set to the clamped
  value. `aria-valuenow` is omitted when indeterminate, which is how the
  role expresses "unknown".
- `aria-valuetext` carries the same text as the visible value (from
  `formatValue` or the default percentage), so "4 of 10 files" is read
  instead of "40".
- The name is the label, linked with `aria-labelledby`; with
  `labelPlacement="hidden"` the label is rendered visually hidden.
- It is not a live region: value changes are not announced one by one.
  Announce completion or failure separately (a status message, a
  [`Toast`](./toast.md)) when the user needs to know.
- While something is loading into a region, mark that region
  `aria-busy="true"`; the progress bar does not do it for you.
- The indicator meets 3:1 against the track, and the track 3:1 against
  the surface or has a border that does, in every tone.
- In forced-colors mode the track has a border and the indicator a system
  color fill; the ring and the arc are drawn in two different system
  colors.
- With `variant="circle"` the role, the value attributes and the name are
  exactly the same; the `<svg>` is decorative. The arc meets 3:1 against
  the ring, and the ring 3:1 against the surface, in every tone.
- Development warning: no `label` and no `aria-label` /
  `aria-labelledby`; `max` not greater than 0.

## Forms

None. It displays a value and submits nothing.

## Styling hooks

**Attributes**: `data-ui` on every part. On the root: `data-variant`,
`data-tone`, `data-size` (always: the size does not follow density, so it
is always known), `data-complete` (when `value` has reached `max`).
Indeterminate is styled from the track not having `aria-valuenow`.

**Recipe** (`recipes.progress`):

| Key                                                                          | Styles                                                                                          |
| ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `base`                                                                       | Layout of label row and track                                                                   |
| `variants.bar` / `variants.circle`                                           | The shape: a bar that fills its container, or a ring of fixed size                              |
| `sizes.sm` / `md` / `lg`                                                     | Track thickness; for the circle, diameter and ring thickness                                    |
| `tones.<tone>`                                                               | Points `--ui-progress-color` at the tone's solid color                                          |
| `parts.label`, `parts.value`, `parts.track`, `parts.ring`, `parts.indicator` | The parts, including the determinate fill, the indeterminate motion and its reduced-motion form |

**Component tokens**:

| Token                            | Default            | Notes                              |
| -------------------------------- | ------------------ | ---------------------------------- |
| `--ui-progress-color`            | `--ui-accent`      | The indicator. Set by `tones`.     |
| `--ui-progress-track`            | `--ui-sunken`      | The track.                         |
| `--ui-progress-radius`           | `--ui-radius-pill` | The bar's corners.                 |
| `--ui-progress-thickness`        | set by `sizes`     | The height of the bar.             |
| `--ui-progress-circle-size`      | set by `sizes`     | Diameter of the ring.              |
| `--ui-progress-circle-thickness` | set by `sizes`     | Thickness of the ring and the arc. |

The component publishes the fraction as `--ui-progress-fraction` (0 to 1)
on the track, for the indicator's recipe to read. It is set by the
library and not meant to be overridden.

## Configuration

- `defaults.Progress` — default props.
- Labels: none. The default value text is produced by `Intl.NumberFormat`
  from `locale`.
- Icons: none.

## Usage sketches

```svelte
<Progress label="Importing suppliers" value={done} max={total} showValue />

<!-- Unknown length -->
<Progress label="Connecting" />

<!-- Custom value text -->
<Progress
  label="Storage"
  value={used}
  max={quota}
  showValue
  formatValue={(value, max) => `${formatBytes(value)} of ${formatBytes(max)}`}
  tone={used / quota > 0.9 ? "warning" : "accent"}
/>

<!-- A thin bar under a header, named for assistive technology only -->
<Progress label="Loading page" labelPlacement="hidden" size="sm" />

<!-- A ring, where a bar does not fit -->
<Progress
  variant="circle"
  label="Upload"
  labelPlacement="hidden"
  value={sent}
  max={size}
  showValue
/>
```

## Decisions

- **`null` means indeterminate.** It is the library's "no value"
  ([conventions §4](../../conventions.md#empty-values)), and it lets one
  prop cover both modes: a consumer goes from unknown to measured by
  starting to pass numbers. No `indeterminate` boolean, which would
  collide in meaning with a checkbox's.
- **`value` and `max` are HTML's names** (from `<progress>`). `value` is
  not bindable here: nothing in the component changes it.
- **Not built on `<progress>`.** The native element cannot be styled
  consistently across engines, least of all when indeterminate. The ARIA
  role gives the same semantics.
- **A label is required.** "40 percent" of what, is the first thing a
  listener needs.
- **`labelPlacement` is reused with two values.** The label means the
  same as on a control, so it takes the same prop; `start`, `end` and
  `floating` have no layout here.
- **`showValue` and `formatValue` are outside the shared vocabulary.**
  They are specific to showing a measured amount. `formatValue` feeds
  both the visible text and `aria-valuetext`, so the two cannot disagree.
- **Defaults to the `accent` tone.** Progress is the brand-colored kind
  of feedback; in the default theme accent equals the neutral ink.
- **`size` is thickness and does not follow density.** A bar's thickness
  is emphasis, not packing.
- **Not a live region.** Announcing every percent is noise.
- **The circle is a variant, not a component** (D24). The catalogue had
  planned a separate `ProgressCircle`. Its API, its semantics and its
  logic (the fraction, the value text, the indeterminate state) are this
  component's; only the drawing differs, which is what a variant is.
- **The ring does not fill its container.** A bar's natural size is the
  width it is given; a ring's is a diameter, which `size` sets.

Corrections made while building (D30):

- **The percentage comes from `Intl.NumberFormat` directly.** The formatting
  engine is phase 2 and this is one call; the text is localized from phase 1
  on.
- **`data-size` is always present.** A progress bar's size does not follow
  density, so it is always known, and the shared rule is that the attribute
  is there whenever it is.
- **The role and the value attributes win over rest props.** A `role` spread
  onto the track would have left a bar that says nothing.
- **The ring's value text at `md` is 10 px.** The smallest text size does
  not fit inside a 36 px ring with a 4 px line.

## Acceptance checklist

- [x] Determinate: fill matches `value / max`; values are clamped;
      `aria-valuenow`, `aria-valuemax` and `aria-valuetext` are right.
- [x] Indeterminate (`null`, `undefined`, not finite): moving segment, no
      `aria-valuenow`, no value text.
- [x] `showValue` shows a locale percentage; `formatValue` replaces it on
      screen and in `aria-valuetext`.
- [x] The label names the progressbar, visible or hidden; a missing name
      warns in development.
- [x] Value changes animate; with reduced motion they do not, and the
      indeterminate form is a pulse. (Reduced motion emulated in Chromium:
      no transition, and a pulse for the indeterminate form.)
- [x] All 6 tones and 3 sizes render from the recipe, in light and dark;
      indicator and track meet 3:1.
- [x] `data-complete` appears at `max`.
- [x] `variant="circle"`: the arc covers `value / max` of the ring,
      clockwise from the top; indeterminate is a rotating partial arc, and a
      pulse with reduced motion; the role, value attributes and name are the
      same as for the bar. (Reduced motion as above.)
- [x] `variant="circle"`: `sm`, `md` and `lg` have the documented
      diameters; the value text is in the middle at `md` and `lg` and only
      exposed to assistive technology at `sm`; the ring keeps its size in
      a wider container.
- [x] Track and indicator are visible in forced-colors mode. (Read from
      computed styles with forced colors emulated in Chromium: the track
      keeps its border and the indicator is the system's highlight color.)
- [x] Not focusable; no announcements on value change.
- [x] Rest props and attachments reach the track; `class` lands on the
      root; `ref` is the track.

## Open questions

| #    | Question                                                                          | Leaning                                                                                 |
| ---- | --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| PRG1 | Should a second, lighter indicator be supported (buffered or pending amount)?     | Not in 1.0. No screen in the current projects needs it.                                 |
| PRG2 | Should the label be able to sit inline before the bar (`labelPlacement="start"`)? | Not in 1.0. Add it if a dense table layout asks for it; the prop already has the value. |
