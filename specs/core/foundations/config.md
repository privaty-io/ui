# Config

Status: In review · Tier 1.0 · Phase 0 · v0: `setUiConfig`, extended

One object holds everything a project decides once for the whole library:
language, built-in strings, icons, default props, recipe overrides and a few
global behaviors. Every package in the family reads the same config.

Not in config: anything that has to exist in CSS before script runs. Tokens
and the compact breakpoint are declared in the theme stylesheet
([tokens](tokens.md)).

## API

| Export            | Kind     | What it does                                                                                     |
| ----------------- | -------- | ------------------------------------------------------------------------------------------------ |
| `setUiConfig`     | function | Provides config to the calling component's subtree. Called during component initialization.      |
| `getUiConfig`     | function | Returns the config in effect for the calling component. Reads stay reactive.                     |
| `defaultUiConfig` | constant | The built-in defaults.                                                                           |
| `mergeUiConfig`   | function | Merges partial config over a full one, by the rules below. For tests and tooling.                |
| `replace`         | function | Marks a recipe value as replacing the library's classes ([recipes](recipes.md)).                 |

```ts
function setUiConfig(config: PartialUiConfig | (() => PartialUiConfig)): void;
function getUiConfig(): UiConfig;
```

- **Scoped.** Config lives in component context, never in module state, so
  it is per request on the server. Calls nest: an inner call is merged over
  the config around it, so a subtree can change a few labels and inherit
  the rest.
- **Reactive.** Passing a function makes the config follow the state it
  reads: switching `locale` re-renders month names, labels and number
  formats without a reload. Passing a plain object is a fixed config.
- **No config is required.** With no call at all, every component works
  with the defaults.

## Shape

```ts
interface UiConfig {
  /** BCP 47 tag. Undefined means the runtime's default locale. */
  locale?: string;
  field: {
    /** Default label placement for box and group controls. */
    labelPlacement: LabelPlacement; // default "top"
    /** Which fields get a visible marker. */
    marker: "required" | "optional" | "none"; // default "required"
  };
  labels: UiLabels;
  icons: UiIcons;
  defaults: UiDefaults;
  recipes: UiRecipes;
  /** The project's own Tailwind theme names, so class merging knows them. */
  classGroups?: UiClassGroups;
}
```

`PartialUiConfig` is the same shape with every key optional at every level.

### `locale`

Drives everything language-shaped that is not a label: month and weekday
names, the first day of the week, number and date display, the order of
date segments, the hour cycle. See [formatting](../engines/formatting.md).

### `field`

- `labelPlacement`: what box and group controls use when they are not told
  otherwise. A `Fieldset` can change it for the fields inside it.
- `marker`: `required` marks required fields, `optional` marks the fields
  that are not required, `none` marks nothing. The marker's text is
  `labels.field.required` and `labels.field.optional`. A `Fieldset` can
  change the policy for its fields.

### `labels`

Every string a component renders by itself, grouped by component in
camelCase: `labels.select.clear`, `labels.datePicker.open`.

- A label is a string, or a function when it needs values:
  `labels.select.matches: (count: number) => string`.
- English defaults ship with the library.
- Each component spec lists its keys and defaults under Configuration.
  The complete list is assembled from the specs when the config types are
  written.
- Shared groups: `labels.field` (`required`: `"*"`, `optional`:
  `"(optional)"`, `requiredText`: `"required"`, read out where a role
  cannot carry the required state) and `labels.sheet` (`close`:
  `"Close"`), used by every popup in its sheet presentation unless the
  component has its own key.

### `icons`

Every icon the library renders by itself, looked up by name. Values are
`IconSource` components; the defaults are lucide icons.

| Name            | Used for                                             |
| --------------- | ---------------------------------------------------- |
| `check`         | Selected option, checked box                         |
| `minus`         | Indeterminate box, decrement                         |
| `plus`          | Increment, add                                       |
| `close`         | Close and clear buttons, removable tags, dismissing  |
| `chevronDown`   | Select and combobox triggers, collapsed sections     |
| `chevronUp`     | Increment stepper, expanded sections                 |
| `chevronLeft`   | Previous, back                                       |
| `chevronRight`  | Next, submenu, breadcrumb separator                  |
| `chevronsLeft`  | First page                                           |
| `chevronsRight` | Last page                                            |
| `search`        | Search fields                                        |
| `spinner`       | Loading                                              |
| `calendar`      | Date controls                                        |
| `clock`         | Time controls                                        |
| `eye`, `eyeOff` | Password reveal                                      |
| `more`          | Overflow menus, ellipsis                             |
| `info`, `positive`, `warning`, `critical` | The icon for each status tone      |
| `externalLink`  | Links that leave the site                            |
| `upload`        | File inputs                                          |
| `copy`          | Copy actions                                         |
| `themeSystem`, `themeLight`, `themeDark` | The theme toggle                     |

A component spec names the icons it uses from this list. A spec that needs
an icon not listed here adds it to this table.

### `defaults`

Default props per component, keyed by the component's name:

```ts
setUiConfig({
  defaults: {
    Button: { size: "sm" },
    Select: { clearable: false },
    Tooltip: { openDelay: 600 },
  },
});
```

- Resolution order for a prop, first match wins:
  1. the value passed on the instance (anything but `undefined`)
  2. the nearest container that provides one for this kind of component: a
     `Fieldset` or other field context for form controls, a `ButtonGroup`
     for buttons
  3. `defaults.<Component>`
  4. the built-in default in the component's spec

  The nearer source wins: a `Fieldset labelPlacement="start"` beats a
  project-wide `defaults.TextInput.labelPlacement`.
- Any prop that configures appearance or behavior can be defaulted
  (`variant`, `size`, `labelPlacement`, `placement`, `clearable`, the
  `closeOn…` family, delays).
- State (`value`, `open`, `checked`, …), content (`label`, `children`,
  `options`, snippets), callbacks, `id`, `name`, `class` and `ref` cannot
  be defaulted; entries for them are ignored with a development warning.

### `recipes`

Overrides and extensions of the class recipes. See [recipes](recipes.md).

### `classGroups`

The names a project added to its own Tailwind theme (a `brand` radius, a
`display` font size), grouped the way the class-merging library expects.
With them [`cn`](utilities.md#cn) can tell that a project's `rounded-brand`
replaces a recipe's `rounded-ui-control`. Without them both classes are
kept and stylesheet order decides. Its exact shape follows the merging
library's extension format and is fixed when `cn` is built.

## Merging

| Key                         | How an inner config combines with the outer one             |
| --------------------------- | ----------------------------------------------------------- |
| `locale`                    | Replaces.                                                   |
| `field`                     | Per key.                                                    |
| `labels`                    | Per component group, then per key.                          |
| `icons`                     | Per name.                                                   |
| `defaults`                  | Per component, then per prop.                               |
| `recipes`                   | Per recipe, then per key; class lists merge unless wrapped in `replace`. |

## Other packages

- Each package brings its own labels, recipes, icons and default props.
  Core does not contain another package's strings (v0 kept the form and
  table labels in core).
- All of it is overridden through the same `setUiConfig` call, under the
  same keys: `labels.table.empty`, `recipes.table`, `defaults.Table`.
- The config types are interfaces a package extends by declaration merging
  (`UiLabels`, `UiIcons`, `UiDefaults`, `UiRecipes`), so the one config
  object is fully typed for whichever packages a project has installed.
- `UiConfig` itself is extendable the same way, so a package can add a
  top-level key of its own for settings that are neither labels, icons,
  defaults nor recipes (`form.resolveMessage`). Such a key merges per key
  and is documented in that package's spec.
- Validation-message handling (v0's `resolveMessage`) moves to
  `@privaty/ui-forms`, extending the config the same way.

## Server rendering

- `setUiConfig` in the root layout runs on the server and on the client
  with the same input, so labels and formats match across hydration.
- `locale` should be set explicitly for server rendering. Left undefined,
  the server and the browser may resolve different defaults and produce
  different text.
- Even with a fixed locale, two runtimes can carry different locale data
  and format a date or number slightly differently. Formatted text is
  therefore allowed to be corrected on hydration
  ([formatting](../engines/formatting.md#server-rendering)).

## Decisions

- **One config for every package**, extended by declaration merging,
  instead of one config per package. A project sets its locale once.
- **Context, not a global.** Carried over from v0. A global would leak
  between requests on the server.
- **Reactive when given a function.** v0 took a snapshot, so a language
  switch needed a remount.
- **Default props are config.** v0 had no way to say "labels at the start
  everywhere" short of wrapping every component.
- **The marker policy is config and fieldset state, not a prop per
  control.** v0 passed `marker` text to each control.
- **Danish labels ship as an optional import** (decided 2026-12-01), once
  the 1.0 label keys have settled: a label set per language that a project
  passes to `setUiConfig`, published under `@privaty/ui/locales/`. English
  stays the built-in default and no label set is bundled unless imported.
- **Icons by name.** A project can swap the icon set without touching
  recipes or components.

## Acceptance checklist

- [ ] With no `setUiConfig` call every component renders with the defaults.
- [ ] Nested calls merge by the table above; an inner label override does
      not disturb the others.
- [ ] A function config updates rendered components when the state it
      reads changes, including `locale`.
- [ ] Config never leaks between two server requests.
- [ ] `defaults` applies to omitted props only; an explicit prop wins;
      non-defaultable entries warn in development.
- [ ] Replacing an icon by name changes it in every component that uses
      that name.
- [ ] Another package's labels, recipes and defaults are typed and
      overridable through the same call.
- [ ] Server and client render identical text for a fixed `locale`.

## Open questions

| #   | Question                                                                                                      | Leaning                                                                              |
| --- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| C2  | Should `defaults` be able to depend on context (for example a different default `size` inside a `Dialog`)?    | No. Density and nested `setUiConfig` already cover regional differences.             |
