# Density

Status: Built (2026-12-02) · Tier 1.0 · Phase 0 · v0: a JavaScript context
(`getUiDensity`, `setUiDensity`); becomes a token scope

How tightly a region is packed. Two densities: `comfortable` (the default)
and `compact`.

## How it works

Density is an attribute on any element:

```html
<section data-ui-density="compact">…</section>
```

Inside that element the theme file re-declares the
[current-size tokens](tokens.md#the-current-size) and a few spacing tokens.
Everything in the subtree that reads them follows, with no script and no
context. `data-ui-density="comfortable"` inside a compact region switches
back.

| Token                          | Comfortable    | Compact        |
| ------------------------------ | -------------- | -------------- |
| `--ui-control-height`          | the `md` value | the `sm` value |
| `--ui-control-padding`         | the `md` value | the `sm` value |
| `--ui-control-font-size`       | the `md` value | the `sm` value |
| `--ui-control-icon`            | the `md` value | the `sm` value |
| `--ui-control-floating-height` | the `md` value | the `sm` value |
| `--ui-item-height`             | the `md` value | the `sm` value |
| `--ui-field-gap`               | default        | tighter        |
| `--ui-tile-padding`            | default        | tighter        |
| `--ui-popup-padding`           | default        | tighter        |

`--ui-gutter` does not change with density: the spacing between tiles is
part of the page's look, not of a region's packing.

The defaults: the field gap is `0.25rem` and `0.125rem`, tile padding
`0.375rem` and `0.25rem`, popup padding `0.75rem` and `0.5rem`. These three
have a value per density, so a project that changes one declares it for
each density ([tokens](tokens.md#the-current-size)).

## Rules

- **Density sets the default size; `size` overrides it.** A control without
  a `size` prop is `md`-sized in a comfortable region and `sm`-sized in a
  compact one. A control with `size` ignores density.
- **Compact equals `sm`.** A compact control and an explicit `size="sm"`
  control are the same height. There is no fourth size.
- **Popups inherit.** A popup opened from a compact region is compact,
  because it stays a descendant of its trigger in the DOM.
- **Hit areas do not shrink.** The touch-target minimums in
  [conventions §11](../../conventions.md#11-responsive-and-touch) hold at
  every density.
- **Components do not read density in script.** Nothing branches on it;
  that is what keeps it correct in server-rendered markup. This is why
  `data-size` is only present when `size` is set explicitly.

## API

- The attribute `data-ui-density`, with values of the exported type
  `Density`.
- No component, no context, no function. Packages that offer a `density`
  prop (a table) implement it by setting the attribute on their root.

## Decisions

- **A CSS scope instead of a context.** v0's context reached `Input`,
  `Select` and `Textarea` only, needed a provider component, and could not
  affect anything rendered outside the provider's component tree. The
  attribute reaches every component and needs no wiring between packages.
- **Two densities.** A third ("spacious") has no use in the default look.
  A project that wants one re-declares the same tokens under another
  attribute value.
- **Removed from v0**: `getUiDensity`, `setUiDensity`, `UiDensityContext`.

## Acceptance checklist

- [x] Inside `data-ui-density="compact"`, every control, button and list row
      without a `size` renders at the `sm` dimensions.
      (`theme/sizes.svelte.test.ts` holds the twenty controls that are a box
      to the control height of their region, and the rows of a list to its
      item height.)
- [x] An explicit `size` is unaffected by density. (The same test, at each
      size in each density.)
- [x] Nested density attributes resolve to the nearest one.
- [x] A popup opened from a compact region is compact.
- [x] Correct in server-rendered markup with scripting disabled. (Checked
      against the playground with scripting off, in the three browsers: the
      compact region on `/foundations` is as tall as the one with
      `size="sm"`, and nothing in it carries `data-size`.)
- [ ] Hit areas still meet the minimums on a coarse pointer. (Measured in
      Chromium with the pointer emulated: in a compact region a button, an
      icon button and a checkbox are pressed on 44 px. The box of a text
      control is as tall as the control height under any pointer, 28 px
      there; see [F3](../engines/field.md#open-questions).)

## Open questions

None.
