# Theme switching

Status: In review · Tier 1.0 · Phase 0 · v0: exists; extended to named
themes and nesting

Choosing which theme is active: the user's preference, where it is stored,
how the page avoids flashing the wrong theme, and how a switch is applied.
What a theme *is* (a named set of token values) is in
[tokens](tokens.md#themes).

## Model

- A **theme** is a name: `light` and `dark` ship; a project may add more.
- A **preference** is a theme name or `"system"`. `system` follows the
  operating system: it resolves to the project's light theme or dark theme.
- The **resolved theme** is written as `data-theme="<name>"` on the root
  element, and the preference as `data-theme-preference="<preference>"`.
  Token values are declared against `data-theme`.
- With no attribute at all (no script has run, nothing was stamped by the
  server), the theme file falls back to the operating system preference
  through a media query, so even a bare static page is right.
- **Regions.** `data-theme="<name>"` on any other element themes that
  subtree, popups opened from inside it included. A region is static: it is
  not a preference and is not stored.

## API

| Export                  | Kind      | What it is                                                                                           |
| ----------------------- | --------- | ---------------------------------------------------------------------------------------------------- |
| `ThemeProvider`         | component | Mounted once in the root layout. Applies the preference to the root element, follows the operating system while on `system`, and stores the preference. |
| `ThemeToggle`           | component | A ready-made button that cycles through the preferences.                                             |
| `theme`                 | state     | `theme.preference` (read and write) and `theme.resolved` (read).                                     |
| `switchTheme`           | function  | Runs a restyle of the whole page as one atomic change.                                               |
| `themeHtmlAttributes`   | function  | The attribute string a server hook puts on `<html>` for a given preference.                          |
| `themeInitScript`       | function  | Source of the script that sets the attributes before first paint.                                    |
| `parseThemePreference`  | function  | Turns a stored string into a valid preference; anything unknown becomes `system`.                    |
| `readThemeCookie`       | function  | Reads the stored preference in the browser.                                                          |
| `defaultThemeCookie`    | constant  | `"theme-preference"`.                                                                                |

### `ThemeProvider`

Renders nothing visible. Rest props: none.

| Prop          | Type                | Default               | Notes                                                                                         |
| ------------- | ------------------- | --------------------- | --------------------------------------------------------------------------------------------- |
| `themes`      | `readonly string[]` | `["light", "dark"]`   | The selectable themes, in toggle order.                                                       |
| `systemLight` | `string`            | `"light"`             | What `system` resolves to when the operating system asks for light.                           |
| `systemDark`  | `string`            | `"dark"`              | The same for dark.                                                                            |
| `cookie`      | `string`            | `defaultThemeCookie`  | Name of the cookie. The server hook and the init script must use the same one.                |
| `headScript`  | `boolean`           | `true`                | Emits the pre-paint script into the document head. Turn off under a strict content security policy and place `themeInitScript()` by hand with a nonce. |

### `ThemeToggle`

An [`IconButton`](../components/icon-button.md) that steps to the next
preference: `system`, then each theme in order. Rest props go to the
button.

| Prop      | Type                           | Default                       | Notes                                              |
| --------- | ------------------------------ | ----------------------------- | -------------------------------------------------- |
| `label`   | `string`                       | `labels.themeToggle.label`    | Accessible name.                                   |
| `variant`, `size` | as `IconButton`        | `"ghost"`, from density       |                                                    |
| `icons`   | `Record<string, IconSource>`   | from config                   | Icon per preference, for project themes.           |

- All icons are rendered and CSS shows the one matching
  `data-theme-preference`, so the server and the client render the same
  markup whatever the preference is. Carried over from v0.
- The current preference is announced: the button's accessible description
  names it (`labels.themeToggle.system`, `.light`, `.dark`).
- For anything other than a cycle (a menu of themes, a settings page), set
  `theme.preference` directly.

## Behavior

- **Storage.** The preference is kept in a cookie (one year, `Path=/`,
  `SameSite=Strict`, and `Secure` when the page is served over HTTPS; a
  `Secure` cookie is dropped on plain HTTP, which would lose the preference
  on a local or intranet server). `system` is stored as the absence of the
  cookie.
- **No flash.** Two mechanisms, either or both:
  1. *Server*: a hook reads the cookie and writes
     `themeHtmlAttributes(preference)` onto `<html>`, so the first byte is
     already right.
  2. *Pre-paint script*: runs in the head before first paint, reads the
     cookie, resolves `system`, and sets both attributes. It does nothing
     when the server already set them. Covers prerendered and static pages.
- **Following the system.** While the preference is `system`, a change of
  the operating system preference switches the theme live.
- **Atomic switch.** Every switch goes through `switchTheme`: element
  transitions are suppressed for the change so borders and backgrounds
  cannot fade out of step, and where the View Transitions API exists the
  page crossfades as one snapshot. With reduced motion the change is
  instant. Carried over from v0.
- **Unknown names.** A stored preference that is not in `themes` is treated
  as `system`.

## Server rendering

- `ThemeProvider` and `ThemeToggle` render identical markup on server and
  client for any preference.
- `theme.resolved` is not known on the server when the preference is
  `system`. Components must not branch markup on it; style from the
  attributes instead.

## Configuration

- Labels: `labels.themeToggle.label` ("Switch theme"), `system` ("System"),
  `light` ("Light"), `dark` ("Dark").
- Icons: `themeSystem`, `themeLight`, `themeDark`.

## Decisions

- **Kept from v0 unchanged**: the cookie, the server hook helper, the
  pre-paint script, attribute-driven toggle icons and the atomic switch.
  They work and were hard-won.
- **Themes are names, not a light/dark boolean**, so a project theme is
  selectable exactly like the built-in two (D6).
- **`system` maps to a configurable pair**, so a project with `brand-light`
  and `brand-dark` still follows the operating system.
- **Regions are an attribute, not a component.** Nothing needs to run for a
  dark sidebar to be dark, so it also works in server-rendered markup.
- **`ThemeToggle` is an `IconButton`.** v0 built it from `Button` with
  hand-written padding and its own `iconClass` prop.

## Acceptance checklist

- [ ] First paint is in the right theme with the server hook, with only
      the pre-paint script, and with neither (media-query fallback).
- [ ] No hydration warning for any stored preference.
- [ ] `system` follows a live change of the operating system preference.
- [ ] A switch changes every element in the same frame; no element fades
      on its own.
- [ ] A project theme added to `themes` can be selected, stored and
      restored.
- [ ] `data-theme` on a region themes its subtree and popups opened from
      it.
- [ ] `headScript={false}` plus a hand-placed nonce script works under a
      strict content security policy.
- [ ] The toggle is operable by keyboard and announces the current
      preference.

## Open questions

| #   | Question                                                                                   | Leaning                                                                     |
| --- | ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------- |
| TS1 | Should the preference also sync across open tabs?                                          | Yes, cheaply (a storage or broadcast signal), but after 1.0.                |
