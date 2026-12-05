# Utilities: `cn`, `Icon`, `VisuallyHidden`

Status: Built (2026-12-02) · Tier 1.0 · Phase 0 · v0: `cn` exists; `Icon` and
`VisuallyHidden` are new

Three small public pieces that every component uses.

## `cn`

Merges class values into one class string and resolves Tailwind conflicts,
so a later class replaces an earlier one that sets the same property.

```ts
function cn(...inputs: ClassValue[]): string;
```

- Accepts everything Svelte's `class` attribute accepts: strings, arrays,
  objects of conditions, and falsy values, which are skipped.
- Later arguments win: `cn("px-3", "px-4")` is `"px-4"`.
- Knows the library's `ui-` utilities, so a project's `bg-red-500`
  replaces a recipe's `bg-ui-surface`
  ([tokens](tokens.md#verified-when-building)).
- Does not know utilities that come from a project's own theme
  (`rounded-brand`, `text-display`): against a recipe class of the same
  group both are kept, and stylesheet order decides. A project lists its
  theme names in config ([`classGroups`](config.md#classgroups)), and the
  library's components then merge with them: a `class="rounded-brand"` on
  a component replaces the recipe's `rounded-ui-control`. Without that, an
  arbitrary value or the important modifier is the way to be sure a class
  wins.
- The exported function itself never knows a project's names. It is called
  outside of any component, so it cannot see config. A project that wants
  them in its own merging builds its own function with the merging library.
- Recipes, `class` and `classes` all go through the same merging
  ([recipes](recipes.md#how-classes-are-resolved)).

## `Icon`

Renders one icon at a consistent size, stroke and alignment. Components
use it for every icon they draw; projects may use it for their own.

### Anatomy

| Part | `data-ui` | Element | Notes                                                     |
| ---- | --------- | ------- | --------------------------------------------------------- |
| Root | `icon`    | `<svg>` | Rendered by the icon component given. The target element. |

### Props

Rest props go to the icon component.

| Prop    | Type                     | Default  | Notes                                                                                              |
| ------- | ------------------------ | -------- | -------------------------------------------------------------------------------------------------- |
| `icon`  | `IconSource \| IconName` | required | A component, or the name of an icon in [config](config.md#icons).                                  |
| `size`  | `Size`                   | —        | Without it the icon takes the current control icon size (`--ui-control-icon`).                     |
| `label` | `string`                 | —        | Given: the icon is an image with this name. Omitted: the icon is hidden from assistive technology. |
| `class` | `ClassValue`             | —        |                                                                                                    |

`IconName` is the union of the names in the config's icon table.

### Behavior

- Color is the current text color.
- Does not shrink in a flex row.
- Decorative by default (`aria-hidden="true"`). With `label` it gets
  `role="img"` and `aria-label`.
- An icon prop on any component (`icon`, `trailingIcon`) is rendered
  through `Icon`, which is why those props take a component and not a
  snippet.

### Styling hooks

Attributes: `data-ui="icon"`, `data-size` when `size` is set. Recipe
(`recipes.icon`): `base`, `sizes`. Component token: `--ui-icon-stroke`
(stroke width).

## `VisuallyHidden`

Content that is read by assistive technology and not shown.

### Props

Rest props go to the element.

| Prop       | Type         | Default  | Notes                  |
| ---------- | ------------ | -------- | ---------------------- |
| `children` | `Snippet`    | required |                        |
| `as`       | `string`     | `"span"` | The element to render. |
| `class`    | `ClassValue` | —        |                        |

- Removed from layout and sight, kept in the accessibility tree and
  reachable by a screen reader's reading cursor.
- It reads as a word of its own. It is taken out of the text's flow, so
  there is always a break between it and the text next to it: write
  `Report <VisuallyHidden>(PDF)</VisuallyHidden>`, not a hidden suffix that
  is meant to join the word before it.
- The hiding is not part of a recipe and cannot be restyled away. `class`
  adds to it.
- Used for the `hidden` label placement, live-region text and names of
  icon-only controls.
- Carries `data-ui="visually-hidden"`.

## Decisions

- **`Icon` is the only way the library draws an icon.** v0 sized each icon
  where it was used (`size-4` in many places), so sizes drifted.
- **Icons are components, never font glyphs or sprite references**, so any
  icon set that exports components can be used.
- **`as` exists on `VisuallyHidden` only.** It is the one component with no
  semantics of its own. No general polymorphism elsewhere.

Corrections made while building (D30):

- **The exported `cn` and the library's own merging are told apart.** The
  first version said a project's names reach `cn` through config, which a
  plain function cannot do.
- **`VisuallyHidden` reads as a separate word.** Found in the browsers'
  accessibility trees; the spec did not say it.
- **`cn` knows the line width on every border utility**, per side and per
  axis. With `border-ui` known on `border` alone, `border-b-ui` was read as
  a color and dropped by the next border color.

## Acceptance checklist

- [x] `cn` resolves conflicts between `ui-` utilities and standard ones in
      both directions.
- [x] `Icon` renders by component and by name; an unknown name warns in
      development and renders nothing.
- [x] `Icon` without `label` is hidden from assistive technology; with
      `label` it is announced as an image.
- [x] Icon size follows density when `size` is omitted.
- [ ] `VisuallyHidden` content is read by screen readers in each supported
      browser and takes no space. (It takes no space and is in the
      accessibility tree in Chromium, Firefox and WebKit. Not yet heard
      with a screen reader.)

## Open questions

None.
