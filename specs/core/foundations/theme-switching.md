# Theme switching

Status: Built (2026-12-05) · Tier 1.0 · Phase 0 · v0: exists; extended to named
themes and nesting

Choosing which theme is active: the user's preference, where it is stored,
how the page avoids flashing the wrong theme, and how a switch is applied.
What a theme _is_ (a named set of token values) is in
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

| Export                 | Kind      | What it is                                                                                                                                              |
| ---------------------- | --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ThemeProvider`        | component | Mounted once in the root layout. Applies the preference to the root element, follows the operating system while on `system`, and stores the preference. |
| `ThemeToggle`          | component | A ready-made button that cycles through the preferences.                                                                                                |
| `theme`                | state     | `theme.preference` (read and write) and `theme.resolved` (read).                                                                                        |
| `switchTheme`          | function  | Runs a restyle of the whole page as one atomic change.                                                                                                  |
| `themeHtmlAttributes`  | function  | The attribute string a server hook puts on `<html>` for a given preference.                                                                             |
| `themeInitScript`      | function  | Source of the script that sets the attributes before first paint.                                                                                       |
| `parseThemePreference` | function  | Turns a stored string into a valid preference; anything unknown becomes `system`.                                                                       |
| `readThemeCookie`      | function  | Reads the stored preference in the browser.                                                                                                             |
| `defaultThemeCookie`   | constant  | `"theme-preference"`.                                                                                                                                   |

Signatures the table leaves open:

```ts
interface ThemeOptions {
  themes?: readonly string[];
  systemLight?: string;
  systemDark?: string;
  cookie?: string;
}

function themeHtmlAttributes(preference: ThemePreference): string;
function themeInitScript(options?: ThemeOptions): string;
function parseThemePreference(
  value: string | null | undefined,
  themes?: readonly string[],
): ThemePreference;
function readThemeCookie(cookie?: string, themes?: readonly string[]): ThemePreference;
```

- A project with themes or a cookie of its own gives `themeInitScript`,
  `parseThemePreference` and `readThemeCookie` the same values it gives
  `ThemeProvider`. With none given they know `light` and `dark` and the
  default cookie.
- `theme.preferences` lists what a toggle steps through: `system`, then
  each theme.
- `theme.resolved` is `undefined` on the server. Setting `theme.preference`
  on the server does nothing: the state is shared by every request there.

### `ThemeProvider`

Renders nothing visible. Rest props: none.

| Prop          | Type                | Default              | Notes                                                                                                                                                  |
| ------------- | ------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `themes`      | `readonly string[]` | `["light", "dark"]`  | The selectable themes, in toggle order.                                                                                                                |
| `systemLight` | `string`            | `"light"`            | What `system` resolves to when the operating system asks for light.                                                                                    |
| `systemDark`  | `string`            | `"dark"`             | The same for dark.                                                                                                                                     |
| `cookie`      | `string`            | `defaultThemeCookie` | Name of the cookie. The server hook and the init script must use the same one.                                                                         |
| `headScript`  | `boolean`           | `true`               | Emits the pre-paint script into the document head. Turn off under a strict content security policy and place `themeInitScript()` by hand with a nonce. |

### `ThemeToggle`

An [`IconButton`](../components/icon-button.md) that steps to the next
preference: `system`, then each theme in order. Rest props go to the
button.

| Prop              | Type                         | Default                    | Notes                                    |
| ----------------- | ---------------------------- | -------------------------- | ---------------------------------------- |
| `label`           | `string`                     | `labels.themeToggle.label` | Accessible name.                         |
| `variant`, `size` | as `IconButton`              | `"ghost"`, from density    |                                          |
| `icons`           | `Record<string, IconSource>` | from config                | Icon per preference, for project themes. |

- All icons are rendered and CSS shows the one matching
  `data-theme-preference`, so the server and the client render the same
  markup whatever the preference is. Carried over from v0. The recipe has
  a selector for each built-in preference. For a project's own theme the
  toggle marks the current icon with `data-current` after hydration,
  reading the attribute on the root element; a project that wants it right
  in the server's markup adds its selector to `recipes.themeToggle`.
- The current preference is announced: the button's accessible description
  names it (`labels.themeToggle.system`, `.light`, `.dark`). The
  description is inside the button, one label per preference with the
  same CSS showing the current one, so it too is the same markup on the
  server.
- `tooltip` is as on `IconButton`: the label shows in a tooltip unless it is
  `false`.
- The button is `theme-toggle`, and an `icon-button` in everything else.
  Inside it are one `theme-toggle.icon` for each preference, and
  `theme-toggle.description` with one `theme-toggle.label` for each.
- An `onclick` passed to the toggle runs first, and `preventDefault()` in
  it keeps the toggle from stepping.
- For anything other than a cycle (a menu of themes, a settings page), set
  `theme.preference` directly.

## Behavior

- **Storage.** The preference is kept in a cookie (one year, `Path=/`,
  `SameSite=Strict`, and `Secure` when the page is served over HTTPS; a
  `Secure` cookie is dropped on plain HTTP, which would lose the preference
  on a local or intranet server). `system` is stored as the absence of the
  cookie.
- **No flash.** Two mechanisms, either or both:
  1. _Server_: a hook reads the cookie and writes
     `themeHtmlAttributes(preference)` onto `<html>`, so the first byte is
     already right.
  2. _Pre-paint script_: runs in the head before first paint, reads the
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
- **Switching again before a switch has finished** is fine, and never
  starts a second crossfade over the first. A switch made before the
  browser has taken its snapshot of the old page waits for it and lands
  with the first, in the order the switches were made. A switch made while
  the page is crossfading lands at once, in the incoming picture. Switches
  that wait together come from callers that know nothing of each other, so
  one that throws does not keep the others from landing. The crossfade
  never takes clicks; the rule for that is in `theme.css`.
- **The stored value is URL-encoded**, so a theme name may hold any
  character.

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
- `defaults.ThemeToggle` — default props: `variant`, `size`, `tooltip`.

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
  hand-written padding and its own `iconClass` prop. It is built with
  `IconButton`, in phase 1; everything else here is phase 0.

Corrections made while building (D30):

- **The helper signatures are stated**, with the options a project with its
  own themes passes. The API table named the functions only.
- **`theme.resolved` on the server and writes on the server** are stated.
- **A skipped crossfade is not an error.** v0 let the browser report one
  for every switch that overtook another.
- **One crossfade at a time.** The first version started a new crossfade
  for every switch, which makes the browser drop the one that is running.
  With `ThemeToggle` that is two presses within a quarter of a second, or
  a key held down. Headless Chromium froze on it in about one run of the
  test suite in sixteen, with no assertion failing. A switch now joins the
  crossfade that is running.
- **`Secure` is set only over HTTPS**, as the Behavior section already
  said; v0 always set it.
- **`ThemeToggle`'s description is inside the button**, rendered for every
  preference like the icons, so the server's markup does not depend on the
  preference.
- **`data-current` covers a project's own themes**, whose names the recipe
  cannot know. It follows the attribute on the root element, which is what
  the CSS for the built-in preferences reads too.
- **The page's `onclick` runs before the step** and can prevent it.

- **The switch turns transitions off with a constructed stylesheet**
  (`adoptedStyleSheets`), not with a `<style>` element. A content security
  policy without inline styles refuses the element, and the page then
  faded piece by piece on every switch. Found when the playground was
  first built under a policy (2026-12-05).
- **What a content security policy has to allow.** The library needs no
  inline script and no inline `<style>` element: `script-src 'self'` with
  a nonce and `style-src 'self'` are enough. It does need style
  attributes (`style-src-attr 'unsafe-inline'`). A value that follows a
  prop is written as one (the fill of a `Progress`, the rows of a
  `Textarea`, the lines of a `Truncate`), and SvelteKit writes one on its
  own wrapper. With style attributes refused, every page of the
  playground has something refused.

## Acceptance checklist

- [x] First paint is in the right theme with the server hook, with only
      the pre-paint script, and with neither (media-query fallback).
- [x] No hydration warning for any stored preference.
- [x] `system` follows a live change of the operating system preference.
- [x] A switch changes every element in the same frame; no element fades
      on its own.
- [x] Switches that follow each other land in order, and never start a
      crossfade over a running one.
- [x] A project theme added to `themes` can be selected, stored and
      restored.
- [x] `data-theme` on a region themes its subtree and popups opened from
      it.
- [x] `headScript={false}` plus a hand-placed nonce script works under a
      strict content security policy. (Checked against the playground
      built with `PLAYGROUND_CSP=strict`, in Chromium, Firefox and WebKit:
      the theme is set before the app loads, the toggle switches it, and
      the policy refuses nothing on any page.)
- [x] The toggle is operable by keyboard and announces the current
      preference.

## Open questions

| #   | Question                                          | Leaning                                                      |
| --- | ------------------------------------------------- | ------------------------------------------------------------ |
| TS1 | Should the preference also sync across open tabs? | Yes, cheaply (a storage or broadcast signal), but after 1.0. |
