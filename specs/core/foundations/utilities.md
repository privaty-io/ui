# Utilities: `cn`, `Icon`, `VisuallyHidden`

Status: In review · Tier 1.0 · Phase 0 · v0: `cn` exists; `Icon` and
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
  ([tokens](tokens.md#to-verify-when-building)).
- Does not know utilities that come from a project's own theme
  (`rounded-brand`, `text-display`): against a recipe class of the same
  group both are kept, and stylesheet order decides. A project registers
  its theme names through config (`classGroups`, in the merging library's
  extension format) so that `cn` treats them as members of their groups.
  Without that, an arbitrary value or the important modifier is the way to
  be sure a class wins.
- This is the one merging function. Recipes, `class` and `classes` all go
  through it ([recipes](recipes.md#how-classes-are-resolved)).

## `Icon`

Renders one icon at a consistent size, stroke and alignment. Components
use it for every icon they draw; projects may use it for their own.

### Anatomy

| Part | `data-ui` | Element | Notes                                |
| ---- | --------- | ------- | ------------------------------------ |
| Root | `icon`    | `<svg>` | Rendered by the icon component given. The target element. |

### Props

Rest props go to the icon component.

| Prop    | Type                               | Default  | Notes                                                                                   |
| ------- | ---------------------------------- | -------- | --------------------------------------------------------------------------------------- |
| `icon`  | `IconSource \| IconName`           | required | A component, or the name of an icon in [config](config.md#icons).                       |
| `size`  | `Size`                             | —        | Without it the icon takes the current control icon size (`--ui-control-icon`).          |
| `label` | `string`                           | —        | Given: the icon is an image with this name. Omitted: the icon is hidden from assistive technology. |
| `class` | `ClassValue`                       | —        |                                                                                         |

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

| Prop       | Type      | Default  | Notes                                             |
| ---------- | --------- | -------- | ------------------------------------------------- |
| `children` | `Snippet` | required |                                                   |
| `as`       | `string`  | `"span"` | The element to render.                            |
| `class`    | `ClassValue` | —     |                                                   |

- Removed from layout and sight, kept in the accessibility tree and
  reachable by a screen reader's reading cursor.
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

## Acceptance checklist

- [ ] `cn` resolves conflicts between `ui-` utilities and standard ones in
      both directions.
- [ ] `Icon` renders by component and by name; an unknown name warns in
      development and renders nothing.
- [ ] `Icon` without `label` is hidden from assistive technology; with
      `label` it is announced as an image.
- [ ] Icon size follows density when `size` is omitted.
- [ ] `VisuallyHidden` content is read by screen readers in each supported
      browser and takes no space.

## Open questions

None.
