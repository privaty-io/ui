# Spinner

Status: Built (2026-12-02) · Tier 1.0 · Phase 1 · v0: `Spinner`, reworked

## Purpose

Says that something is in progress and that its length is unknown: a
section loading, a search running, a save under way.

Use something else when:

| Need                                          | Use                                                                  |
| --------------------------------------------- | -------------------------------------------------------------------- |
| A placeholder shaped like the content to come | [`Skeleton`](./skeleton.md).                                         |
| Progress that can be measured                 | [`Progress`](./progress.md).                                         |
| A button that is busy                         | `loading` on the [`Button`](./button.md); it brings its own spinner. |
| A veil over a region while it reloads         | `LoadingOverlay`.                                                    |

## Anatomy

| Part  | `data-ui`       | Element  | Notes                                                 |
| ----- | --------------- | -------- | ----------------------------------------------------- |
| Root  | `spinner`       | `<span>` | The target element.                                   |
| Icon  | `spinner.icon`  | icon     | The `spinner` icon from config, rotating. Decorative. |
| Label | `spinner.label` | `<span>` | Visually hidden text. Absent when decorative.         |

## API

### Types

None.

### Props

Rest props go to the root. The props type extends
`HTMLAttributes<HTMLSpanElement>`.

| Prop      | Type                      | Default                | Notes                                                                       |
| --------- | ------------------------- | ---------------------- | --------------------------------------------------------------------------- |
| `label`   | `string`                  | `labels.spinner.label` | What is announced. Say what is loading when it is known ("Loading orders"). |
| `size`    | `Size`                    | from density           | Without it, the current control icon size (`--ui-control-icon`).            |
| `class`   | `ClassValue`              | —                      | Root.                                                                       |
| `classes` | parts: `icon`, `label`    | —                      |                                                                             |
| `ref`     | `HTMLSpanElement \| null` | `null`                 | Bindable.                                                                   |

### Snippets

None.

### Callbacks

None.

### Exported methods

None.

## Behavior

- **Motion.** The icon rotates continuously at a steady rate.
- **Reduced motion.** It does not rotate. It pulses slowly in opacity
  instead, so it still reads as "busy" and not as a frozen icon.
- **Color.** The current text color. Change it with a text-color utility.
- **Inline.** Sits on the text baseline; does not shrink in a flex row.
- **No delay of its own.** A spinner is visible as soon as it is rendered.
  Deciding when to render it (not for waits too short to notice) is up to
  whatever shows it; controls that show one while pending use
  `--ui-delay-spinner`.
- **Decorative mode.** With `aria-hidden="true"` the spinner is a picture
  only: it renders no label and announces nothing. Use it when whatever
  shows it already conveys the state (a loading button, a region with a
  visible "Loading…" text, a loading row in a list).

## Keyboard

None.

## Accessibility

- By default the label is announced politely, once, when the spinner
  appears, through the [announcer](../engines/announcer.md). The root has
  no live-region role: a `status` role mounted together with its text is
  not announced reliably.
- The label is also rendered as visually hidden text inside the root, so
  it is read when a screen reader's cursor reaches the spinner. The icon
  is hidden from assistive technology.
- With `aria-hidden="true"`: no label, nothing announced.
- A spinner does not say what finished. When the wait ends, the content
  that replaces it speaks for itself; announce the result separately only
  if nothing visible changes.
- The icon meets 3:1 against its background when it uses the default text
  color.

## Forms

None.

## Styling hooks

**Attributes on the root**: `data-ui="spinner"`, `data-size` (when `size`
is set).

**Recipe** (`recipes.spinner`):

| Key                      | Styles                                           |
| ------------------------ | ------------------------------------------------ |
| `base`                   | Inline layout                                    |
| `sizes.sm` / `md` / `lg` | Icon size                                        |
| `parts.icon`             | The rotation, and the reduced-motion alternative |
| `parts.label`            | The label; visually hidden by default            |

**Component tokens**: `--ui-spinner-duration` (one full turn; default
`0.8s`).

## Configuration

- `defaults.Spinner` — default props.
- Labels: `labels.spinner.label` ("Loading").
- Icons: `spinner`.

## Usage sketches

```svelte
<Spinner />

<Spinner label="Loading orders" size="lg" />

<!-- The text next to it already says it: decorative. If the line appears
     after load, announce it with announce("Saving…"). -->
<p class="flex items-center gap-2">
  <Spinner aria-hidden="true" /> Saving…
</p>
```

## Decisions

- **Announced by default.** v0's spinner was always `aria-hidden`, so
  every caller had to remember to add hidden text, and many did not.
- **`aria-hidden="true"` switches it to decorative.** ARIA already has the
  name for "do not expose this"; a `decorative` prop would be a second
  word for it. The component reads the attribute so that it can also drop
  the label and skip the announcement.
- **`label` is a string.** It is announced text; markup has no use there.
- **The icon comes from config** (`spinner`), so a project replaces every
  spinner in the library at once. v0 imported the lucide icon directly.
- **`size` follows density** and defaults to the icon size of a control,
  because a spinner most often stands where an icon would.
- **A pulse under reduced motion.** Stopping the animation entirely makes
  a spinner indistinguishable from a static icon.
- **No `tone` and no `delay`.** Color is inherited; timing belongs to the
  caller.

## Acceptance checklist

- [x] Renders a rotating icon and the label as visually hidden text; the
      label is announced once through the announcer when the spinner
      appears; the root has no live-region role.
- [x] `label` overrides the default; the default comes from config.
- [x] `aria-hidden="true"`: no label in the DOM and no announcement.
- [x] `sm`, `md`, `lg` sizes; without `size` it follows density.
- [x] Takes the current text color.
- [x] Reduced motion: no rotation; a slow opacity pulse. (The pulse is seen
      with reduced motion emulated in Chromium.)
- [x] Replacing the `spinner` icon in config changes it here and in
      `Button`.
- [x] Rest props and attachments reach the root; `ref` is the root.

## Open questions

| #   | Question                                                              | Leaning                                                                         |
| --- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| SP1 | Should `Spinner` have a `delay` prop, so short waits never flash one? | No. `LoadingOverlay` and pending controls handle delay where the wait is known. |
