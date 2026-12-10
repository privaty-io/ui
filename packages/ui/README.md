# @privaty/ui

The core of the Privaty UI family: the look, the theme, and every
general-purpose component. Form controls with their labels and errors,
date and time pickers, menus, dialogs, sheets, toasts, tiles and the small
display pieces are all here. The other packages of the family
(`@privaty/ui-forms`, `@privaty/ui-tables`, `@privaty/ui-layouts`,
`@privaty/ui-query`) are built from it.

```bash
pnpm add @privaty/ui
```

> 1.0 is in alpha: install with the `next` tag (`pnpm add @privaty/ui@next`).
> All `@privaty/ui*` packages share one version, so install matching
> versions.

## Requirements

- **Svelte 5** and **Tailwind CSS v4** are peer dependencies. There is no
  unstyled distribution and no support for a project without Tailwind.
- No Tailwind plugin is needed. The controls bring their own borders,
  resets and popups, and nothing a browser draws itself (a native select
  popup, a date picker, a validation bubble) is used on any device.
- The components render on a server and hydrate. SvelteKit is not
  required.

## Setup

Import the theme once, after Tailwind, in the project's stylesheet:

```css
@import "tailwindcss";
@import "@privaty/ui/theme.css";
```

That file declares the design tokens for the light and the dark theme,
registers them with Tailwind as `ui-` utilities (`bg-ui-surface`,
`text-ui-muted`, `rounded-ui-control`) and tells Tailwind where the
library's classes are. No `@source` line is needed.

Then use the components. Everything is a named export of the package root:

```svelte
<script lang="ts">
  import { Button, Dialog, Select, TextInput, toast, Toaster } from "@privaty/ui";

  const roles = [
    { value: "member", label: "Member" },
    { value: "admin", label: "Administrator" },
  ];

  let name = $state("");
  let role = $state<string | null>("member");
</script>

<Toaster />

<Dialog title="Invite a colleague" description="They get an email with a link.">
  {#snippet trigger({ props })}
    <Button {...props}>Invite</Button>
  {/snippet}
  <div class="grid gap-3">
    <TextInput label="Name" required bind:value={name} />
    <Select label="Role" options={roles} bind:value={role} />
  </div>
  {#snippet footer({ close })}
    <Button
      variant="primary"
      onclick={() => {
        toast(`Invited ${name}`, { tone: "positive" });
        close();
      }}
    >
      Send
    </Button>
  {/snippet}
</Dialog>
```

How the components are written:

- **Props first.** One component per control, configured by props and
  bindings. Snippets customize what is rendered; named child components
  exist only where the page writes the structure itself (`Tabs` and `Tab`,
  `Menu` and its items).
- **Every form control is a field.** It takes `label`, `description`,
  `error`, `required`, `disabled`, `readonly` and `labelPlacement` (`top`,
  `floating`, `start`, `end`, `hidden`), and draws the frame itself. `Field`
  is that frame for a control of the project's own.
- **A change callback for each bindable prop**, named `on<prop>change`:
  `onvaluechange`, `onopenchange`, `oncheckedchange`.
- **Nothing chosen is `null`**, and `""` for a text control.
- **Popups adapt.** On a compact viewport a select, a menu, a picker and a
  popover open as a bottom sheet in place of an anchored popup.

## Entry points

| Entry                   | Holds                                                                                       |
| ----------------------- | ------------------------------------------------------------------------------------------- |
| `@privaty/ui`           | Every component, function and type, as named exports                                        |
| `@privaty/ui/theme.css` | The tokens and the Tailwind wiring, imported once per project                               |
| `@privaty/ui/recipes`   | `defineRecipe`, `useRecipe` and `useDefaults`, for styling a component of the project's own |

## Components

| Group                  | Components                                                                                                                                                                                                             |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Surfaces and structure | `Canvas`, `Tile`, `TileHeader`, `Divider`, `Collapsible`, `Tabs` and `Tab`, `ScrollArea`                                                                                                                               |
| Actions                | `Button`, `IconButton`, `Link`, `ToggleButton`, `Menu` with `MenuItem`, `MenuCheckboxItem`, `MenuRadioGroup`, `MenuRadioItem`, `MenuGroup`, `MenuSeparator` and `MenuSubmenu`                                          |
| Form controls          | `Field`, `Fieldset`, `TextInput`, `Textarea`, `PasswordInput`, `SearchInput`, `NumberInput`, `Checkbox`, `CheckboxGroup`, `RadioGroup`, `Switch`, `SegmentedControl`, `Select`, `MultiSelect`, `Combobox`, `TagsInput` |
| Date and time          | `Calendar`, `DateInput`, `DatePicker`, `DateRangePicker`, `MonthPicker`, `WeekPicker`, `TimeInput`, `TimePicker`                                                                                                       |
| Overlays               | `Popover`, `Tooltip` and the `tooltip` attachment, `Dialog`, `ConfirmDialog`, `Drawer`, `Sheet`, `Toaster` with `toast()`                                                                                              |
| Feedback               | `Alert`, `Badge`, `EmptyState`, `LoadingOverlay`, `Progress`, `Skeleton`, `Spinner`                                                                                                                                    |
| Display                | `Kbd`, `Tag`, `Truncate`, `Icon`, `VisuallyHidden`                                                                                                                                                                     |
| Navigation             | `Pagination`, `SkipLink`                                                                                                                                                                                               |
| Theme                  | `ThemeProvider`, `ThemeToggle`                                                                                                                                                                                         |

Dates and times are plain strings in the formats the native inputs submit:
`YYYY-MM-DD`, `YYYY-MM`, `YYYY-Www`, `HH:mm`. The functions behind the
pickers are exported as well: `formatDate`, `formatNumber`, `parseIsoDate`,
`addDays`, `calendarMonth` and the rest of the calendar arithmetic.

Each component has a specification with its props, parts, keyboard
behavior and accessibility, in
[`specs/core/components`](../../specs/core/components), and a page in the
playground of the repository.

## Theming

A project changes the look with the first of five levers that solves its
problem.

**1. Tokens.** Every visual value is a CSS variable with a role for a name.
A rebrand is a few lines in the project's stylesheet, below the import:

```css
:root {
  --ui-accent: oklch(55% 0.2 260);
  --ui-radius-control: 0.75rem;
  --ui-font-sans: "Inter Variable", ui-sans-serif, system-ui, sans-serif;
}
```

The same roles are Tailwind utilities, so a project's own markup stays in
step with the components: `bg-ui-surface`, `text-ui-muted`,
`border-ui-line`.

**2. Themes and density.** Both are attributes that work on any element, so
a region can differ from the page around it:

```html
<aside data-theme="dark">…</aside>
<section data-ui-density="compact">…</section>
```

**3. Recipes.** A component's classes come from a recipe, and a project
overrides or extends one in config: restyle every input, or add a button
variant.

**4. Default props.** What a component does when a prop is left out.

**5. The instance.** `class`, `classes` for a part, a `--ui-…` variable, or
plain CSS on the `data-ui` hooks every part has.

Levers 3 and 4, with the built-in strings, the icons and the locale, are one
config object, provided to a subtree from a component:

```svelte
<script lang="ts">
  import { setUiConfig } from "@privaty/ui";

  setUiConfig({
    locale: "da-DK",
    field: { labelPlacement: "floating" },
    defaults: { Button: { size: "sm" }, Select: { clearable: false } },
    recipes: {
      button: { variants: { brand: "bg-fuchsia-600 text-white hover:bg-fuchsia-500" } },
    },
    labels: { select: { clear: "Ryd" } },
  });
</script>
```

- No config is needed: without a call every component works with the
  English defaults and the browser's locale.
- Calls nest. An inner call is merged over the config around it.
- Pass a function in place of the object and the config follows the state
  it reads: a changed `locale` renders month names and number formats again.
- `locale` decides month and weekday names, the first day of the week, the
  order of a date's segments, the hour cycle and how numbers are written.

## Light and dark

Mount `ThemeProvider` once, in the root layout, and put `ThemeToggle`
wherever the switch belongs:

```svelte
<script lang="ts">
  import { ThemeProvider, ThemeToggle } from "@privaty/ui";
</script>

<ThemeProvider />
<ThemeToggle />
```

- The preference is `light`, `dark` or `system`, kept in a cookie so that a
  server can render the right theme. Without a stored choice the operating
  system decides.
- The theme is on the root element before the first paint. `ThemeProvider`
  writes a small script into the head for that. A server can do it without
  one, by filling a placeholder in `app.html` from the cookie:

  ```ts
  // hooks.server.ts, with <html lang="en" %theme%> in app.html
  import { defaultThemeCookie, parseThemePreference, themeHtmlAttributes } from "@privaty/ui";
  import type { Handle } from "@sveltejs/kit/hooks";

  export const handle: Handle = ({ event, resolve }) =>
    resolve(event, {
      transformPageChunk: ({ html }) =>
        html.replace(
          "%theme%",
          themeHtmlAttributes(parseThemePreference(event.cookies.get(defaultThemeCookie))),
        ),
    });
  ```

- Under a content security policy, set `headScript={false}` on the provider
  and place `themeInitScript()` in a script element with the request's
  nonce. The library adds no inline script and no `<style>` element
  otherwise.
- `theme` is the state behind both components, and `switchTheme` the switch
  without a half-faded page in between.

## Accessibility and devices

- Every component is used with the keyboard alone, names itself to assistive
  technology, and holds to the contrast its tokens are tested for. Forced
  colors and reduced motion are styled for.
- A change a user cannot see is said through one announcer (`announce`).
- Under a finger, hit areas are at least as large as a touch target at every
  density, modals ride the on-screen keyboard, and sheets and drawers are
  dragged away.
- The tests run in Chromium, Firefox and WebKit. Beyond them the repository
  checks the built playground in Safari in the iOS Simulator and under
  VoiceOver and NVDA.

## License

Apache-2.0
