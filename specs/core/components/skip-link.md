# SkipLink

Status: In review · Tier 1.0 · Phase 1 · v0: new

## Purpose

Lets a keyboard user jump past the header and navigation straight to the
page's main content. It is invisible until it receives focus, and it is the
first thing `Tab` reaches on a page.

Use something else when:

| Need                                  | Use                    |
| ------------------------------------- | ---------------------- |
| A visible link to a place on the page | [`Link`](./link.md)    |
| Navigation between pages              | `@privaty/ui-layouts`  |

## Anatomy

| Part | `data-ui`   | Element | Notes               |
| ---- | ----------- | ------- | ------------------- |
| Root | `skip-link` | `<a>`   | The target element. |

## API

### Types

None.

### Props

Rest props go to the `<a>`. The props type extends `HTMLAnchorAttributes`.

| Prop       | Type                        | Default                 | Notes                                                               |
| ---------- | --------------------------- | ----------------------- | ------------------------------------------------------------------- |
| `href`     | `string`                    | `"#main"`               | A fragment naming the element to jump to.                           |
| `children` | `Snippet`                   | `labels.skipLink.label` | The link text.                                                      |
| `class`    | `ClassValue`                | —                       | Root.                                                               |
| `ref`      | `HTMLAnchorElement \| null` | `null`                  | Bindable.                                                           |

### Snippets

Only `children`.

### Callbacks

None. Native handlers pass through.

### Exported methods

None.

## Behavior

- **Hidden until focused.** Without focus the link takes no space and is
  not visible, but stays in the tab order and the accessibility tree.
- **Focused**, it appears at the top start corner of the viewport, above
  the page's content and any sticky header, looking like a primary
  button. It leaves no gap behind when it hides again.
- **Activation** moves keyboard focus to the target element and scrolls it
  into view, so the next `Tab` continues from the main content. A target
  that is not focusable is focused from script without becoming a tab
  stop.
- **The address does not change**: activation does not add the fragment to
  the URL or to the history, so the back button is unaffected.
- **Without script** (before hydration), it is an ordinary fragment link
  and the browser does the jump.
- **Placement in the page.** It only works as the first focusable element,
  so it belongs at the very start of the body. The layouts package's frame
  renders one; a project without that package places it itself.
- **Several skip links** (to content, to search) are several instances;
  they appear in the same spot, one at a time, as each is focused.
- **Missing target.** If no element matches at activation, nothing moves
  and there is a development warning.
- **Touch.** Not reachable by touch, by design; a screen reader's swipe
  navigation reaches it as the first link.
- **Motion.** It appears without movement.

## Keyboard

| Key                | Action                                              |
| ------------------ | --------------------------------------------------- |
| `Tab`              | From the top of the page: focuses and shows the link. |
| `Enter`            | Moves focus to the target.                          |
| `Tab`, `Shift+Tab` | Moves on; the link hides.                           |

## Accessibility

- Meets WCAG 2.4.1 (bypass blocks).
- A native `<a href>`; the accessible name is the link text.
- Visible whenever it has focus, with the standard focus ring; it is never
  hidden in a way that removes it from the tab order.
- The text meets 4.5:1 on its background.
- The target should be the main landmark (`<main id="main">`), so the jump
  lands where screen-reader landmark navigation would.

## Forms

None.

## Styling hooks

**Attributes on the root**: `data-ui="skip-link"`.

**Recipe** (`recipes.skipLink`): `base` only: the hidden state, the
focused position and the look. It draws on the shared `pressable` recipe
and the primary button colors.

**Component tokens**: `--ui-skip-link-offset` (distance from the viewport
corner; defaults to `--ui-gutter`).

## Configuration

- `defaults.SkipLink` — default props.
- Labels: `labels.skipLink.label` ("Skip to main content").
- Icons: none.

## Usage sketches

```svelte
<!-- First thing in the root layout -->
<SkipLink />

<header>…</header>
<main id="main">…</main>
```

```svelte
<SkipLink href="#results">Skip to search results</SkipLink>
```

## Decisions

- **`href`, not a `target` prop.** `target` already means something else
  on an anchor, and a fragment `href` keeps the link working before
  hydration.
- **Focus is moved from script.** Browsers differ in whether following a
  fragment link moves keyboard focus; without that the link scrolls and
  the next `Tab` jumps back to the header.
- **The URL is left alone.** A `#main` in the address bar and an extra
  history entry are side effects nobody asked for, and client-side routers
  may treat a fragment change as navigation.
- **Looks like a primary button.** It is on screen only for the moment it
  is needed and must be impossible to miss.
- **In core, although the layouts package places it.** Projects with their
  own shell need it too.
- **No `variant`, `tone` or `size`.** There is one right way for it to
  look.

## Acceptance checklist

- [ ] First `Tab` on a page shows it; it is not visible and takes no space
      otherwise.
- [ ] Visible above a sticky header, with the focus ring.
- [ ] `Enter` moves focus to the target; the next `Tab` goes to the first
      focusable element after the target's start.
- [ ] A non-focusable target receives focus without becoming a tab stop.
- [ ] The URL and history do not change.
- [ ] Works as a plain fragment link before hydration.
- [ ] A missing target warns in development and does nothing.
- [ ] Default text comes from config; `children` and `href` override.
- [ ] Reachable as the first link with a screen reader on touch.

## Open questions

| #   | Question                                                                            | Leaning                                                                   |
| --- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| SL1 | How is "above everything on the page" achieved without a z-index scale?             | Decide at build: the top layer while focused, or a single documented stacking rule in the recipe. The requirement is the visible result. |
