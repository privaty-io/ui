# Theme recipes

Status: Built (2026-12-05) · Tier 1.0 · Phase 0 · v0: `coreTheme`, reworked

A recipe is the complete skin of one component: every class it puts on
every part, for every variant, tone and size. Recipes are data. Components
read them; projects can change them ([theming](theming.md), lever 3).

## Shape

Every recipe has the same shape. A component uses the keys that apply to it
and its spec lists them under Styling hooks.

```ts
/** A class list: static strings, which is how Tailwind finds them. */
type RecipeClasses = string | readonly string[];

interface Recipe {
  /** Classes the root always has. */
  base?: RecipeClasses;
  /** One entry per value of an axis. */
  sizes?: Record<string, RecipeClasses>;
  variants?: Record<string, RecipeClasses>;
  tones?: Record<string, RecipeClasses | Record<string, RecipeClasses>>;
  orientations?: Record<string, RecipeClasses>;
  presentations?: Record<string, RecipeClasses>;
  /** One entry per named part other than the root. */
  parts?: Record<string, RecipeClasses>;
}
```

- **Class lists are strings.** A recipe value is a string or an array of
  strings. Objects of conditions, which a `class` attribute accepts, have no
  place in a recipe: states are selectors inside the class list. That also
  keeps a tone entry unambiguous: an object there is always one entry per
  variant.

- **Axes.** `sizes`, `variants`, `tones`, `orientations` and
  `presentations` are keyed by the values of the prop of the same name
  (singular). A spec may name another axis for a prop of its own (`sides`
  for a drawer's `side`, `placements` for label placement); it follows the
  same pattern: plural of the prop name, keyed by its values.
- **Tone within variant.** Where a tone's styles depend on the variant, the
  tone entry is itself keyed by variant: `tones.critical.primary`. Where it
  does not (a badge), the entry is a class list. `variants.<name>` always
  holds the styles for the default tone.
- **Parts.** Keys are the part names from the spec's Anatomy table, in
  camelCase. A part's entry is one class list. Differences between sizes or
  states inside a part are expressed in that class list through tokens and
  state selectors, not through nested keys.
- **States are not keys.** Hover, focus, disabled, invalid, open and the
  rest are written as selectors inside the class lists, against the hooks
  in [conventions §7](../../conventions.md#7-styling-hooks): ARIA and native
  state first, `data-…` attributes otherwise.

## How classes are resolved

For the root, in this order, later entries winning conflicts:

1. `base`
2. the entry for the current value of each axis (`sizes`, `variants`,
   `tones`, …)
3. the project's override for the same keys, from config
4. the instance's `class`

For a part: `parts.<part>`, then the project's override, then the
instance's `classes.<part>`.

The project's overrides are applied as a whole, after all of the library's
entries. So an override of `base` wins over a library `variants` entry that
sets the same property, which is what "my override wins" should mean. Where
config is nested, each level is applied in turn, the innermost last. With
shared recipes the same holds across recipes: the library's shared recipe,
the library's own recipe, then the project's override of the shared recipe,
then its override of the component's own.

`replace` drops what the library and any outer config gave for that one
key. It does not touch other keys or other recipes.

Conflicts are resolved by class merging ([`cn`](utilities.md#cn)): a later
`px-4` replaces an earlier `px-3` instead of both being emitted.

When `size` is not set, no `sizes` entry is applied and the root's `base`
classes read the current-size tokens ([tokens](tokens.md#the-current-size)).
`sizes.<size>` entries point those tokens at the given size, so parts never
need to know the size.

## Shared recipes

Some skins are used by several components. They are recipes of their own,
so a project restyles them once. The "Used by" column names the main users;
each component's spec is the authority on which shared recipes it draws
on.

| Recipe      | What it styles                                                                                                               | Used by                                                                                                               |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `control`   | The box of a box control: border, background, radius, padding, focus ring, sizes, invalid, disabled and read-only appearance | Every text input, `Textarea`, the triggers of `Select`, `MultiSelect`, `Combobox`, the date and time controls         |
| `field`     | Label, marker, description, error, and the layout of each label placement                                                    | Every form control and `Field`. `Fieldset` has a recipe of its own: its legend is a group heading, not a field label. |
| `popup`     | The raised, anchored surface: background, border, radius, shadow, entry and exit                                             | `Popover`, `Menu`, and the popup of every chooser and picker                                                          |
| `sheet`     | The bottom-sheet surface, its handle, heading and close button                                                               | `Sheet`, and every popup in its sheet presentation                                                                    |
| `backdrop`  | The veil behind modal surfaces                                                                                               | `Dialog`, `Drawer`, `Sheet`                                                                                           |
| `item`      | A row in a list: layout, icon, label, description, trailing area, active, selected and disabled appearance                   | Options of `Select`, `MultiSelect`, `Combobox`, `Listbox`; items of `Menu` and `ContextMenu`                          |
| `pressable` | Hover, pressed and focus-ring behavior shared by things that are pressed                                                     | `Button`, `IconButton`, `Link`, `ToggleButton`, tabs, segments                                                        |

A component that uses a shared recipe applies it first and its own recipe
after, so the component's own entries win. A component spec says which
shared recipes it draws on.

Their keys:

| Recipe      | Keys                                                                                                                                                                                     |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `control`   | `base` (the box and its states); `sizes.sm` / `md` / `lg`; `parts.leading`, `parts.trailing`, `parts.button` (the built-in buttons inside a box: clear, reveal, steppers, picker button) |
| `field`     | `base`; `placements.top` / `start` / `end` / `floating` / `hidden`; `parts.label`, `parts.marker`, `parts.control`, `parts.error`, `parts.description`                                   |
| `popup`     | `base`                                                                                                                                                                                   |
| `sheet`     | `base`; `parts.handle`, `parts.header`, `parts.title`, `parts.description`, `parts.close`, `parts.body`, `parts.footer`                                                                  |
| `backdrop`  | `base`                                                                                                                                                                                   |
| `item`      | `base` (the row and its active, selected and disabled states); `sizes.sm` / `md` / `lg`; `parts.indicator`, `parts.icon`, `parts.label`, `parts.description`, `parts.trailing`           |
| `pressable` | `base`                                                                                                                                                                                   |

`field.parts.control` is the wrapper slot in the field's layout; the look
of a box is the separate `control` recipe.

## Changing recipes from a project

Through `recipes` in [config](config.md), keyed by the component's
camelCase name (`button`, `textInput`, `datePicker`) or a shared recipe's
name.

- **Override**: give classes for an existing key. They are merged after the
  library's, so they win where they conflict and add where they do not.
- **Replace**: wrap the value in `replace(…)` to drop the library's classes
  for that key instead of merging with them.
- **Extend**: add a new key to an axis. The new name becomes a valid value
  of the prop.

```ts
setUiConfig({
  recipes: {
    control: { base: "rounded-none" }, // every box control
    button: {
      variants: { brand: "bg-fuchsia-600 text-white hover:bg-fuchsia-500" },
      parts: { label: "tracking-wide" },
    },
    badge: { base: replace("inline-flex px-2 text-ui-xs") },
  },
});
```

Rules:

- Project classes are written in project source, so the project's Tailwind
  build generates them. Nothing is generated at runtime.
- Recipes follow config scoping: a `setUiConfig` call in a layout affects
  that layout's subtree.
- A recipe can restyle a part. It cannot remove a part, add one, or change
  behavior ([theming](theming.md#what-is-not-themeable)).
- Parts keep their `data-ui` hooks whatever the recipe says.

### Typing an extension

The values of an extendable axis are the keys of an interface that a
project can add to:

```ts
declare module "@privaty/ui" {
  interface ButtonVariants {
    brand: true;
  }
}
```

After that `variant="brand"` type-checks. Each spec names its extendable
interfaces (`ButtonVariants`, `ButtonTones`, `BadgeVariants`). Without the
declaration the variant still works at runtime; only the type is missing.
A value with no recipe entry renders with the `base` classes alone and
warns in development.

## Where recipes live

In the library's theme files, one per package, as today: restyling the
library itself is an edit to those files and nothing else. Recipes are
static class strings so Tailwind can find them by scanning the package
([theming](theming.md#delivery)).

In core the recipes are in `theme/recipes/`, one file per family of
components, and `theme/recipes.ts` exports them all. Each recipe is a
named export of its own, made with `defineRecipe("<name>", { … })`, where
the name is the key a project overrides it by. A component imports its
recipe and asks for its classes through `useRecipe`, which adds the
project's overrides from config and the instance's classes. Because a
recipe is imported by the component that uses it, an application bundles
only the recipes of the components it uses.

Every class in those files is written out in full, with no interpolation:
Tailwind finds classes by reading the files as text. A test builds the
stylesheet from them and fails on a class that Tailwind turns into no
rule.

## To verify when building

- That Tailwind's source scanning picks up class strings in the published
  recipe files through the directive in `theme.css`. Verified inside the
  workspace, where the tests and the playground get the icon recipe's
  classes this way. Still to see with a published package.
- That class merging handles every `ui-` utility group. Verified with the
  theme file ([tokens](tokens.md#verified-when-building)).
- Whether module augmentation is the least-friction way to type an
  extension, or whether a typed config helper can do it without a
  declaration.

## Decisions

- **One shape for every recipe.** v0's `coreTheme` mixed flat strings,
  nested objects and per-density maps, so nothing generic could be said
  about overriding it.
- **States live in class lists, not keys.** A `hover` or `invalid` key
  would need script to apply; selectors against ARIA and `data-…` state
  need none and work in server-rendered markup.
- **Shared recipes are first-class.** "Restyle all inputs" should be one
  entry, not one per control. Carried over from v0, where
  `controlBase`/`controlSurface` already played this role.
- **Merge by default, `replace` on request.** Most overrides adjust one or
  two properties; throwing the rest away should be deliberate.
- **Extension is typed by declaration merging.** It is the one mechanism
  that reaches a component's prop types from outside the package.

Corrections made while building (D30):

- **Recipe values are class strings, not every `ClassValue`.** See
  [Shape](#shape).
- **The order across levels of config and across shared recipes is
  stated.** The first version gave the order for one recipe and one level.
- **Where recipes live says how a component reaches its recipe**, and that
  config does not hold the library's recipes
  ([config](config.md#recipes)).
- **The recipes are split by family** into `theme/recipes/`, with
  `theme/recipes.ts` as the one place to import them from. One file for
  every component would have run to thousands of lines.
- **A component token can be assigned by an axis.** The rule was that a
  token is read with its default as the fallback. Where a tone or a variant
  decides the token ([`Badge`](../components/badge.md#styling-hooks),
  `Alert`, `Progress`), the axis entry declares it on the root, and an
  instance overrides it with `style` or `class`.
- **A recipe may hold only what it adds.** `iconButton`, `link` and
  `toggleButton` have no sizes or colors of their own; the button recipe
  comes before them in the component's chain.
- **Every class is checked against Tailwind** by a test, which is what keeps
  a class assembled at run time out of a recipe.
- **The mechanism is an entry point of its own, `@privaty/ui/recipes`**:
  `defineRecipe` and `useRecipe`, with their types. A sibling package and
  a project style their own components with it, and a project overrides
  such a recipe in config under its name, like any of the library's. A
  package types that key by adding it to `UiRecipes`. The main entry keeps
  what a project configures with (`replace` and the config types).
- **The entry holds `useDefaults` as well** (2026-12-06). A component of
  a sibling package reads its default props from config the way core's
  do, under a name the package adds to `UiDefaults`. The forms package was
  the first to need it.
- **And two recipes of core's own** (2026-12-08): `pressableRecipe`, the
  interaction every pressable thing shares, and `sizeScope`, the `sizes`
  axis that points the current-size tokens at one size. A sibling's
  component that is pressed, or that takes `size` for what it holds, uses
  them as core's do. The navigation of the layouts was the first.

## Acceptance checklist

- [x] Every component's skin comes from its recipe; no class strings in
      component files except layout that is mechanics (positioning of
      overlays, measurement wrappers). (True of every component built so
      far. The one class string in a component file sets the progress ring's
      drawing upright.)
- [x] Every recipe conforms to the shape above; every part in a spec's
      Anatomy has a `parts` entry or is documented as unstyled. (The shape is
      the type `defineRecipe` takes. The parts were compared with every
      Anatomy of tier 1.0 by a script at its close, which is no test. One was
      missing: the clear button of a chooser's search field, `searchClear`
      now.)
- [x] An override merges after library classes; `replace` drops them.
- [x] A project-added variant renders and, with the declaration, type-checks.
      (Renders, on `Button`, `IconButton` and `Badge`. The declaration was
      checked once against the built declarations of the package, for
      `ButtonVariants`, `BadgeTones` and `TabsVariants`: with it the new
      value is taken, without it refused. No test repeats that: a declaration
      widens the type for the whole program it is in.)
- [x] Overriding a shared recipe changes every component listed as using it.
      (Shown in the resolver's tests, and on `IconButton`, which takes a
      variant the project added to the button recipe.)
- [x] Recipes set in a nested `setUiConfig` apply to that subtree only.
- [x] `class` and `classes` on an instance still win over a project
      override.

## Open questions

| #   | Question                                                                                                        | Leaning                                                                                  |
| --- | --------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| R1  | Should a recipe entry be allowed to be a function of the component's props, for cases selectors cannot express? | No. It makes recipes code instead of data. Add a `data-…` hook to the component instead. |
