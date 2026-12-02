# Theming — direction

Status: Approved (D17) · Tier 1.0 · Phase 0

This is the direction for D6: end projects can customize the look far more
than today. It fixes the architecture and the levers. The details are in
the documents it led to:

| Document                                 | Holds                                                           |
| ---------------------------------------- | --------------------------------------------------------------- |
| [tokens.md](tokens.md)                   | The full token list and how it maps to Tailwind                 |
| [recipes.md](recipes.md)                 | The shape of a recipe, shared recipes, overriding and extending |
| [config.md](config.md)                   | Locale, labels, icons, default props, recipe overrides          |
| [theme-switching.md](theme-switching.md) | Preferences, storage, flash-free rendering, the toggle          |
| [density.md](density.md)                 | Comfortable and compact as a token scope                        |

## Contents

- [Why change](#why-change)
- [Goals](#goals)
- [The levers](#the-levers)
- [Tokens](#tokens)
- [Themes](#themes)
- [Density](#density)
- [Recipes](#recipes)
- [Per-instance styling](#per-instance-styling)
- [Config: defaults, icons, labels](#config-defaults-icons-labels)
- [The default look](#the-default-look)
- [Delivery](#delivery)
- [What is not themeable](#what-is-not-themeable)
- [To verify when building](#to-verify-when-building)
- [Open questions](#open-questions)

## Why change

In v0 the skin is a TypeScript object of Tailwind class strings with the
palette written into it: `bg-stone-800 … dark:bg-stone-200`, repeated across
every recipe. That gave one place to restyle the library itself, which was
the goal then. For a project that uses the library it gives almost nothing:

- A project cannot change the palette, radius, spacing or fonts without
  forking the theme file.
- Light and dark are baked into each class string, so a third theme (high
  contrast, a brand theme) is not possible.
- The only customization open to a project is `class` on one instance at a
  time.

## Goals

1. A project can rebrand (color, radius, type, spacing) by setting
   variables, with no knowledge of the components.
2. A project can restyle or extend an individual component (a new button
   variant) without forking.
3. Any region of a page can carry a different theme or density.
4. Light and dark keep working exactly as today, including flash-free
   server rendering and the atomic switch.
5. The library's own skin stays in one layer. "A restyle is a theme-file
   edit" remains true for us.

## The levers

Five levers, from broad and cheap to narrow and precise. A project uses the
first one that solves its problem.

| #   | Lever                  | Changes                                                  | How                                                                   | Typical use                                   |
| --- | ---------------------- | -------------------------------------------------------- | --------------------------------------------------------------------- | --------------------------------------------- |
| 1   | **Tokens**             | Color, type, spacing, radius, shadow, motion, everywhere | Override CSS variables in the project's stylesheet                    | Brand color, rounder corners, own font        |
| 2   | **Themes and density** | A whole token set, for the page or a region              | An attribute on any element                                           | Dark sidebar on a light page; a compact table |
| 3   | **Recipes**            | How one component is styled, in every instance           | Override or extend the component's recipe in config                   | Restyle all inputs; add a `brand` button      |
| 4   | **Default props**      | What a component does when a prop is omitted             | Config                                                                | Labels at the start; buttons small by default |
| 5   | **Instance**           | One instance                                             | `class`, `classes`, a `--ui-…` variable, plain CSS on `data-ui` hooks | A one-off                                     |

Icons and built-in strings are replaceable through config as well.

## Tokens

Every visual value a component uses is a CSS custom property with a
**semantic role name**. Components never name a palette color.

The roles, in outline (the full list is in [tokens.md](tokens.md)):

| Group     | Roles                                                                                                                          |
| --------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Surfaces  | canvas (the page behind tiles), surface (tiles), raised (popups, dialogs), sunken (control wash), inverse (tooltips), backdrop |
| Text      | default, muted, subtle, disabled, inverse                                                                                      |
| Borders   | hairline, the hover step, the focus step, control border                                                                       |
| Accent    | accent, its hover and active steps, the text color that sits on it                                                             |
| Focus     | focus ring color, width and offset                                                                                             |
| Tones     | for each of info, positive, warning, critical: a solid, the text on it, a soft background, the text on the soft background     |
| Type      | font families, size steps, weights, line heights                                                                               |
| Space     | the spacing step, control heights and paddings per size, tile padding, the gutter between tiles                                |
| Shape     | radius for controls, surfaces and pills; border width                                                                          |
| Elevation | shadow steps for raised surfaces                                                                                               |
| Motion    | durations and easings                                                                                                          |

Two layers of tokens:

- **Global tokens** (`--ui-accent`, `--ui-radius-control`): the roles above.
  This is what a rebrand touches.
- **Component tokens** (`--ui-button-radius`): a small, documented set per
  component, each defaulting to a global token. They let a project tune one
  component and leave the rest alone. Each component spec lists its own
  under Styling hooks.

Tokens are also registered with Tailwind under a `ui-` namespace
(`bg-ui-surface`, `text-ui-muted`, `rounded-ui-control`). The library's
recipes are written with these utilities, and a project can use the same
ones in its own markup, so app chrome and library components stay in step.
The namespace keeps them from colliding with a project's own theme names.

Rebranding then looks like this in the project's stylesheet:

```css
:root {
  --ui-accent: oklch(55% 0.2 260);
  --ui-radius-control: 0.75rem;
  --ui-font-sans: "Inter", sans-serif;
}
```

## Themes

A theme is a named set of token values. `light` and `dark` ship with the
library.

- The active theme is an attribute on an element (today: `data-theme` on
  the root). The token values are declared per theme, so components contain
  no `dark:` variants at all.
- "System" keeps working: without an explicit choice, the operating system
  preference picks light or dark.
- **A project can add themes** by declaring the tokens under another name,
  and they become selectable like the built-in ones.
- **Themes nest.** The attribute works on any element, so a dark sidebar in
  a light page is one attribute, not a set of overrides.
- The switching machinery is kept: the cookie, the server-rendering
  helpers, the pre-paint script and the atomic switch.

## Density

Density becomes a token scope instead of a JavaScript context. An attribute
on any element (`data-ui-density="compact"`) re-declares the spacing and
control-size tokens for everything inside it.

- A compact table gets compact inputs and buttons with no wiring between
  the packages.
- It works in server-rendered markup with no script.
- A control's `size` default follows the density it sits in; an explicit
  `size` prop wins.

## Recipes

A recipe is the class list for one component: a base, one entry per
variant, tone and size, and one entry per named part. Recipes are written
with the token utilities and live together in the library's theme files, as
today.

What is new is that a project can change them through config:

- **Override**: replace or add to the classes of any part or variant of any
  component. Project classes merge after the library's, so they win.
- **Extend**: add a variant, tone or size that the library does not have.
  The new name is then a valid value for the prop, with types.

```ts
setUiConfig({
  recipes: {
    button: {
      variants: { brand: "bg-fuchsia-600 text-white hover:bg-fuchsia-500" },
    },
    tile: { base: "shadow-sm" },
  },
});
```

```svelte
<Button variant="brand">Upgrade</Button>
```

The recipe of each component (its keys) is part of that component's spec,
which makes it a stable, documented surface and not an implementation
detail.

## Per-instance styling

Unchanged in spirit from the conventions:

- `class` for the root, `classes` for named parts.
- A `--ui-…` component token set on the instance or any ancestor.
- Plain CSS against the `data-ui` and state hooks, for projects that prefer
  a stylesheet over utility classes.

## Config: defaults, icons, labels

Three more things move from "fixed by the library" to "set by the project",
all through the same config object:

- **Default props** per component: `defaults: { TextInput: {
  labelPlacement: "start" }, Button: { size: "sm" } }`. An explicit prop on
  an instance always wins.
- **Icons**: every icon the library renders on its own (chevrons, the
  check, close, calendar, search, the spinner) is looked up by name and can
  be replaced. The defaults stay lucide.
- **Labels**: every built-in string, as today, extended to all components.

## The default look

The default theme keeps the look v0 arrived at, per D5: a quiet canvas,
surfaces separated by tight gutters with the canvas showing through,
hairline borders, and state shown by small border and wash changes instead
of loud fills. It is a look only. Nothing in it implies window management.

Rules of the look that carry over, restated as constraints on the default
token values and recipes:

- A page reads as surfaces on a canvas, one shade apart.
- Hover and focus-within warm a surface's border by one small step; content
  never shifts.
- Inner borders (grid lines, dividers) sit one step past any hover wash, so
  they do not disappear on a hovered row.
- One loud element per view: the primary button.
- The focus ring is the accessibility signal and is never weakened to fit
  the look.

Because the look is now token values and recipes, a project that wants a
different one changes those, not the components.

## Delivery

A project adds one import to its Tailwind entry stylesheet:

```css
@import "tailwindcss";
@import "@privaty/ui/theme.css";
```

That file declares the tokens for light and dark, registers them with
Tailwind, and tells Tailwind to scan the library's classes, replacing the
manual `@source` line v0 asks for. Overrides go below the import.

Each sibling package ships a `theme.css` of its own
(`@privaty/ui-forms/theme.css`, `@privaty/ui-tables/theme.css`,
`@privaty/ui-layouts/theme.css`, `@privaty/ui-query/theme.css`). It holds that package's class-scanning
directive and declares no tokens: global tokens come from core's file only,
and component tokens are never declared by any package, only read with a
fallback ([tokens](tokens.md#component-tokens)). A project adds one import
line per package it uses, after core's.

Tailwind v4 remains a requirement for projects (D1).

## What is not themeable

Mechanics are not skin and stay in the components: positioning, layering,
focus handling, measurement, scroll behavior, the DOM structure and the
ARIA wiring. A recipe can restyle a part; it cannot remove it or change
what it does.

## To verify when building

The direction relies on Tailwind v4 features that had to be checked
against the installed version. The first four were checked when the theme
file was built, with Tailwind 4.3
([tokens](tokens.md#verified-when-building)):

- Verified: registering variables as theme values that resolve at runtime,
  so a token override changes every utility that uses it.
- Verified: namespaced theme keys producing the `…-ui-…` utilities as
  described.
- Verified: a package's stylesheet carrying its own source-scanning
  directive that resolves relative to the package. Still to see with a
  published package and real recipes ([recipes](recipes.md#to-verify-when-building)).
- Verified: class merging (`tailwind-merge`) understanding the custom `ui-`
  utilities, so a project's `class` reliably overrides a recipe.
- Open: whether project-added variant names can be typed without the
  project writing a declaration file.

## Open questions

| #   | Question                                                                                                | Leaning                                                                                |
| --- | ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| T1  | Should the default accent stay the neutral ink of v0, or should the library ship with a colored accent? | Stay neutral. A project sets its brand color with one variable.                        |
| T2  | Do we ship more than `light` and `dark` (for example a high-contrast theme)?                            | Not in 1.0. The mechanism allows it later, and projects can add their own.             |
| T3  | Should a headless mode (empty recipes) be a supported use?                                              | No. It falls out of the design for free, but supporting it is a commitment (non-goal). |
