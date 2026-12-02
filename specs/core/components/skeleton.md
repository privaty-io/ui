# Skeleton

Status: Built (2026-12-02) · Tier 1.0 · Phase 1 · v0: `Skeleton`, extended

## Purpose

A placeholder in the shape of content that is still loading: lines where
text will be, a block where a chart will be, a circle where an avatar will
be. It keeps the layout steady so the page does not jump when the content
arrives.

Use something else when:

| Need                                        | Use                               |
| ------------------------------------------- | --------------------------------- |
| A small "busy" signal with no known shape   | [`Spinner`](./spinner.md).        |
| Progress that can be measured               | [`Progress`](./progress.md).      |
| Nothing to show, and nothing is loading     | [`EmptyState`](./empty-state.md). |
| Reloading content that is already on screen | `LoadingOverlay`.                 |

## Anatomy

| Part | `data-ui`       | Element | Notes                                                                |
| ---- | --------------- | ------- | -------------------------------------------------------------------- |
| Root | `skeleton`      | `<div>` | The target element. For `block` and `circle` it is the shape itself. |
| Line | `skeleton.line` | `<div>` | `text` variant only: one per line.                                   |

## API

### Types

```ts
type SkeletonVariant = "block" | "text" | "circle";
```

Extendable: `SkeletonVariants`.

### Variants

| Variant  | Shape                                         | Sized by                                                          |
| -------- | --------------------------------------------- | ----------------------------------------------------------------- |
| `block`  | A rounded rectangle                           | `class`. Defaults to full width and the current control height.   |
| `text`   | One or more bars the height of a line of text | The surrounding font size and line height; width by `class`.      |
| `circle` | A circle                                      | `class` (a size utility). Defaults to the current control height. |

### Props

Rest props go to the root. The props type extends
`HTMLAttributes<HTMLDivElement>`.

| Prop      | Type                     | Default   | Notes                                                   |
| --------- | ------------------------ | --------- | ------------------------------------------------------- |
| `variant` | `SkeletonVariant`        | `"block"` |                                                         |
| `lines`   | `number`                 | `1`       | `text` variant only: how many bars.                     |
| `class`   | `ClassValue`             | —         | Root: the shape's size, or the width of the text stack. |
| `classes` | parts: `line`            | —         |                                                         |
| `ref`     | `HTMLDivElement \| null` | `null`    | Bindable.                                               |

### Snippets

None.

### Callbacks

None.

### Exported methods

None.

## Behavior

- **Text lines** take exactly the space real lines would: each line box is
  one line height tall and the bar inside it is about the height of the
  letters. Replacing skeleton lines with text of the same line count does
  not move anything below it.
- **The last line is shorter** (about 60%) when there is more than one, so
  a paragraph placeholder has a ragged end. Carried over from v0.
- **Block and circle** have no content-derived size. They take their
  defaults or whatever `class` gives them.
- **Motion.** A slow pulse in opacity. With reduced motion it is static.
- **Color.** `--ui-neutral-soft`: quieter than content, and visible on
  every surface, the sunken one included. In forced-colors mode it is the
  system's gray text color, because that mode does not paint a fill.
- **Not a wrapper.** It does not take the real content as children or
  switch itself off; the consumer renders one or the other.
- **Server rendering.** Renders as written; it is the natural thing to
  show from the server while data streams in.

## Keyboard

None.

## Accessibility

- A skeleton is always hidden from assistive technology
  (`aria-hidden="true"`): it has no information, only shape.
- The loading state is announced by the region that contains it. Mark that
  region `aria-busy="true"` while it loads, or give it one visually hidden
  status text. One announcement per region, not one per skeleton.
- Nothing inside a skeleton is focusable.

## Forms

None.

## Styling hooks

**Attributes on the root**: `data-ui="skeleton"`, `data-variant`.

**Recipe** (`recipes.skeleton`):

| Key                                                    | Styles                                        |
| ------------------------------------------------------ | --------------------------------------------- |
| `base`                                                 | Color, the pulse, its reduced-motion fallback |
| `variants.block` / `variants.text` / `variants.circle` | Shape, radius, default size                   |
| `parts.line`                                           | One text bar                                  |

**Component tokens**: none.

Global tokens used: `--ui-neutral-soft`, `--ui-radius-control`,
`--ui-radius-pill` (circle), `--ui-control-height`.

## Configuration

- `defaults.Skeleton` — default props.
- Labels: none. Icons: none.

## Usage sketches

```svelte
<section aria-busy={loading}>
  {#if loading}
    <Skeleton variant="text" lines={3} />
  {:else}
    <p>{description}</p>
  {/if}
</section>

<Skeleton class="h-48" />

<div class="flex items-center gap-3">
  <Skeleton variant="circle" class="size-10" />
  <Skeleton variant="text" class="w-40" />
</div>
```

## Decisions

- **`variant` added.** v0 had one block and a `lines` mode. A circle and
  text that matches real line metrics cover what placeholders are made
  of.
- **`class` goes to the root, `classes.line` to the bars.** In v0 `class`
  styled each line when `lines` was set and the block otherwise, which is
  two meanings for one prop.
- **Text lines use the line height of their context.** v0 used a fixed bar
  height, so swapping in the real text shifted the layout.
- **Block has a default size.** v0's block was invisible until given a
  height.
- **Always hidden from assistive technology.** Carried over from v0. The
  announcement belongs to the region, once.
- **Not a loading wrapper.** A `loading` prop that swaps children hides an
  `{#if}` and couples the placeholder's shape to a component that cannot
  know it.
- **Rest props are forwarded.** v0's `Skeleton` dropped them.

Corrections made while building (D30):

- **`--ui-neutral-soft`, not `--ui-sunken`.** A sunken skeleton cannot be
  seen inside an inset tile, which is sunken itself, and is one faint step
  away from a tile's surface.
- **Drawn in forced-colors mode**, in the system's `GrayText`. Found when
  the mode was checked: a fill alone is not painted there, and the
  placeholder was gone.

## Acceptance checklist

- [x] `block`, `text` and `circle` render from the recipe, in light and
      dark.
- [x] `text` with `lines={3}` occupies exactly the height of three lines
      of the surrounding text; the last bar is shorter.
- [x] `block` with no classes is visible (full width, control height);
      `class` resizes it.
- [x] `circle` stays round at any size utility.
- [x] Always `aria-hidden="true"`; nothing focusable.
- [x] Pulses; static with reduced motion. (Static with reduced motion
      emulated in Chromium.)
- [x] `class` lands on the root and `classes.line` on each bar.
- [x] Server-renders and hydrates without warnings.
- [x] Rest props and attachments reach the root; `ref` is the root.

## Open questions

| #   | Question                                                                     | Leaning                                                                            |
| --- | ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| SK1 | Should components ship ready-made skeletons of themselves (a table, a form)? | Not in core 1.0. The tables package may offer one; core supplies the three shapes. |
