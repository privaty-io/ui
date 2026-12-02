# Link

Status: Built (2026-12-02) · Tier 1.0 · Phase 1 · v0: `Link`, extended

## Purpose

Goes somewhere: another page, another site, a file, a place on the same
page. It is a real `<a>`, and it has the same looks as a
[`Button`](./button.md), so a link and a button can sit side by side and
differ only in what they do.

Use something else when:

| Need                                        | Use                               |
| ------------------------------------------- | --------------------------------- |
| Doing something on the current page         | `Button`.                         |
| An icon-only action                         | [`IconButton`](./icon-button.md). |
| The trail of pages above the current one    | `Breadcrumbs`.                    |
| Jumping past navigation to the main content | `SkipLink`.                       |

## Anatomy

| Part          | `data-ui`            | Element  | Notes                                                     |
| ------------- | -------------------- | -------- | --------------------------------------------------------- |
| Root          | `link`               | `<a>`    | The target element.                                       |
| Icon          | `link.icon`          | wrapper  | Leading icon. Decorative.                                 |
| Label         | `link.label`         | `<span>` | The `children`.                                           |
| Trailing icon | `link.trailing-icon` | wrapper  | Decorative. Holds the external-link icon when `external`. |
| External hint | `link.external-hint` | `<span>` | Visually hidden text. Only when `external`.               |

## API

### Types

`ButtonVariant` and `ButtonTone` come from [`Button`](./button.md#types).

### Props

Rest props go to the `<a>`. The props type extends `HTMLAnchorAttributes`.

| Prop           | Type                                                   | Default      | Notes                                                                                     |
| -------------- | ------------------------------------------------------ | ------------ | ----------------------------------------------------------------------------------------- |
| `href`         | `string`                                               | required     | Where it goes.                                                                            |
| `variant`      | `ButtonVariant`                                        | `"text"`     | `text` for links in running text; the others make the link look like a button.            |
| `tone`         | `ButtonTone`                                           | `"neutral"`  | As `Button`.                                                                              |
| `size`         | `Size`                                                 | from density | As `Button`. Ignored by the `text` variant, which takes its size from the text around it. |
| `external`     | `boolean`                                              | `false`      | Opens in a new tab and says so. See [Behavior](#behavior).                                |
| `disabled`     | `boolean`                                              | `false`      | See [Behavior](#behavior).                                                                |
| `icon`         | `IconSource`                                           | —            | Leading icon.                                                                             |
| `trailingIcon` | `IconSource`                                           | —            | Trailing icon. With `external`, it replaces the external-link icon.                       |
| `children`     | `Snippet`                                              | —            | The link text. Required unless `aria-label` is passed (an icon-only link).                |
| `class`        | `ClassValue`                                           | —            | Root.                                                                                     |
| `classes`      | parts: `icon`, `label`, `trailingIcon`, `externalHint` | —            |                                                                                           |
| `ref`          | `HTMLAnchorElement \| null`                            | `null`       | Bindable.                                                                                 |

### Snippets

Only `children`.

### Callbacks

None of its own. Native handlers pass through to the `<a>`.

### Exported methods

None. Focus it through `ref`.

## Behavior

- **Navigation is the browser's.** `Link` renders an anchor and does
  nothing else on click, so modified clicks (new tab, new window), the
  context menu, dragging and link previews all work. Client-side routing
  is whatever the project's framework does with anchors; its own
  attributes (`data-sveltekit-preload-data` and the like) pass through.
- **Native attributes pass through**: `target`, `rel`, `download`,
  `hreflang`, `referrerpolicy`.
- **External** (`external`): the link gets `target="_blank"` and
  `rel="noopener noreferrer"`, shows the `externalLink` icon after the
  text, and carries a visually hidden hint (", opens in a new tab": a
  comma, then `labels.link.external`) so the change of context is
  announced as a phrase of its own. An icon-only external link has the
  hint and no second icon. A `target` or `rel` passed explicitly wins over
  these.
- **Disabled.** An anchor has no native disabled state. A disabled `Link`
  renders without `href`, so it cannot be followed, focused or reached
  with `Tab`, and keeps `role="link"` with `aria-disabled="true"` so
  assistive technology still finds it, as a dimmed link. It looks like a
  disabled button of the same variant.
- **Current page.** Pass `aria-current="page"` (or another `aria-current`
  value) on the link for the page the user is on. The recipe styles it:
  `ghost` links keep their wash, `text` links lose their underline.
- **Wrapping.** A `text` link is inline and wraps with the text around it.
  The other variants behave like buttons: one line, never truncated.
- **Icon-only.** With an `icon`, an `aria-label` and no `children`, a
  link in a button-like variant renders square, at `IconButton`'s
  dimensions.
- **Touch.** In the button-like variants the hit area is at least 44 by
  44 px on coarse pointers. A `text` link inside a sentence keeps the
  line's height, which the target-size rules allow for inline links.

## Keyboard

| Key                | Action                            |
| ------------------ | --------------------------------- |
| `Enter`            | Follows the link.                 |
| `Tab`, `Shift+Tab` | Moves focus to and from the link. |

`Space` does not activate a link, whatever it looks like. A disabled link
is not in the tab order.

## Accessibility

- A native `<a href>`; no role is added, except `role="link"` on a
  disabled link (an anchor without `href` otherwise has no role).
- The accessible name is the link text, or `aria-label` for an icon-only
  link. Icons are hidden from assistive technology.
- `external` adds the hint to the name, so "Documentation" is read as
  "Documentation, opens in a new tab".
- `aria-current` is exposed as given.
- The focus ring shows on keyboard focus only.
- The `text` variant is underlined at rest: color is not the only thing
  that tells a link from the text around it.
- Text meets 4.5:1 against its background in every variant and tone.
- Development warnings: no `children` and no `aria-label`; an empty
  `href`.

## Forms

None.

## Styling hooks

**Attributes on the root**: `data-ui="link"`, `data-variant`, `data-tone`,
`data-size` (when `size` is set), `data-external` (when `external`),
`data-icon-only` (when it has an icon and no text).
Disabled and current are styled from `aria-disabled` and `aria-current`.

**Recipe.** A link is skinned by
[`recipes.button`](./button.md#styling-hooks) and the shared `pressable`
recipe, exactly like a button of the same variant, tone and size.
`recipes.link` is applied after it and is empty by default; it exists so a
project can restyle links without touching buttons:

| Key                                                                     | Styles                                |
| ----------------------------------------------------------------------- | ------------------------------------- |
| `base`                                                                  | Anything links add to the button base |
| `variants.<variant>`                                                    | Link-only additions per variant       |
| `parts.icon`, `parts.label`, `parts.trailingIcon`, `parts.externalHint` | The parts                             |

Because both elements share one recipe, its interaction and disabled
styles must match a `<button>` and an `<a>` alike: `:not(:disabled)`
gates hover, and the disabled appearance covers `aria-disabled="true"`
(without `data-loading`) as well as `:disabled`.

**Component tokens**: none of its own. It reads the button's
(`--ui-button-radius`, `--ui-button-gap`, `--ui-button-font-weight`).

## Configuration

- `defaults.Link` — default props.
- Labels: `labels.link.external` ("opens in a new tab").
- Icons: `externalLink`.

## Usage sketches

```svelte
<p>Read the <Link href="/docs/import">import guide</Link> first.</p>

<Link href="/suppliers/new" variant="primary" icon={PlusIcon}>New supplier</Link>

<Link href="https://example.com/terms" external>Terms of service</Link>

<!-- Navigation: the current page -->
<Link href="/orders" variant="ghost" aria-current={isOrders ? "page" : undefined}>Orders</Link>

<!-- Icon-only -->
<Link href="/" variant="ghost" icon={HomeIcon} aria-label="Home" />
```

## Decisions

- **Shares the button recipe.** Carried over from v0: the four variants
  come from the same recipe, so a link and a button cannot drift apart.
  v1 adds `tone` and `size`, which v0's `Link` lacked.
- **An icon-only link is named with `aria-label`, not a `label` prop.**
  This is an exception to "icon-only controls require a `label`": a link
  has no `label` prop, because its name is normally its text. An
  `IconLink` with a required `label` and a tooltip is open question LK1.
- **Defaults to `text`.** Carried over from v0. Links mostly live in
  running text; buttons mostly do not.
- **`href` is required.** An anchor without a destination is a button.
- **No router coupling.** `Link` knows nothing about SvelteKit or any
  other router, and has no `active` detection. The project passes
  `aria-current`; the layouts package's navigation items do that for it.
- **`aria-current`, not a `current` prop.** ARIA has the concept and the
  name, and a styling hook comes with it.
- **`external` is one prop for four things** (target, `rel`, icon, hint)
  that are easy to get partly right. Plain `target="_blank"` still passes
  through for the cases that want none of the rest.
- **Disabled links exist.** Navigation built from data regularly has
  entries the user may not open. Dropping `href` is the only way to make
  an anchor inert without script.
- **No `loading` and no promise handling.** Navigation feedback belongs to
  the page, not the link.
- Carried over from v0: hover styles are gated with `:not(:disabled)`,
  never `:enabled`, which would switch them off on anchors.

Corrections made while building (D30):

- **`data-icon-only`** marks a link with an icon and no text, which the
  recipe makes square. The attribute list did not have it.
- **The comma of the external hint is the library's; the words are
  config's.** Without it the name ran together as "Documentation opens in a
  new tab".

## Acceptance checklist

- [x] Renders an `<a href>`; rest props, native handlers and attachments
      reach it; `ref` is the anchor.
- [x] All 4 variants × 2 tones × 3 sizes look identical to the matching
      `Button`, in light and dark; hover and pressed states work on the
      anchor.
- [x] Modified clicks and the browser's link context menu work.
- [x] `external`: `target`, `rel`, the icon and the announced hint are
      present; an explicit `target` or `rel` wins.
- [x] `disabled`: no `href`, not focusable, `role="link"` with
      `aria-disabled="true"`, dimmed like a disabled button.
- [x] `aria-current="page"` is exposed and styled.
- [x] A `text` link wraps inside a paragraph; the other variants do not
      wrap.
- [x] An icon-only link renders square and is named by `aria-label`.
- [x] `Enter` follows; `Space` does not.
- [x] A `recipes.link` override changes links and leaves buttons alone.
- [x] Development warnings for a missing name and an empty `href`.

## Open questions

| #   | Question                                                                                        | Leaning                                                                                                                            |
| --- | ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| LK1 | Do icon-only links need the `IconButton` treatment (a required `label` and a built-in tooltip)? | Not in 1.0. `aria-label` plus an `icon` covers it; add an `IconLink` if the missing tooltip is felt.                               |
| LK2 | Should a link to another origin be treated as `external` automatically?                         | No. Whether a link opens a new tab is a product decision made per link, and guessing the origin differs between server and client. |
