# Frame

Status: Built (2026-12-08) · Tier 1.0 · Phase L1 · v0: `Frame`, extended

## Purpose

The column an application lives in. It is a core
[`Canvas`](../../core/components/canvas.md) laid out top to bottom: bars
keep their natural height and the route's scaffold takes the rest. It is
mounted once, in the root layout.

It also does two jobs that need a single place: it renders the skip link,
and it tells every navigation item inside it what the current path is.

Use something else when:

| Need                                   | Use                                            |
| -------------------------------------- | ---------------------------------------------- |
| A canvas for a few tiles inside a page | Core `Canvas`                                  |
| A surface for content                  | A scaffold: [`Page`](page.md) and its siblings |

## Anatomy

| Part      | `data-ui`         | Element         | Notes                                                    |
| --------- | ----------------- | --------------- | -------------------------------------------------------- |
| Root      | `frame`           | core `Canvas`   | The target element. A column.                            |
| Skip link | `frame.skip-link` | core `SkipLink` | First element inside the root. Unless `skipLink` is off. |

## API

### Types

None.

### Props

Rest props go to the canvas element.

| Prop          | Type                     | Default  | Notes                                                                                             |
| ------------- | ------------------------ | -------- | ------------------------------------------------------------------------------------------------- |
| `currentPath` | `string`                 | —        | The path of the page being shown. See [navigation context](../foundations.md#navigation-context). |
| `mainId`      | `string`                 | `"main"` | The id scaffolds put on their main area, and the skip link's target.                              |
| `skipLink`    | `boolean`                | `true`   | Renders the skip link.                                                                            |
| `children`    | `Snippet`                | required | Bars and the scaffold.                                                                            |
| `class`       | `ClassValue`             | —        | Root.                                                                                             |
| `classes`     | parts: `skipLink`        | —        |                                                                                                   |
| `ref`         | `HTMLDivElement \| null` | `null`   | Bindable. The canvas's element.                                                                   |

### Snippets

Only `children`.

### Callbacks

None.

### Exported methods

None.

## Behavior

- **Height.** The height of the viewport, so a short page still fills the
  screen, a footer sits at the bottom, and a scaffold has a height to
  scroll inside. Around a `Page` with `scroll="page"` it is at least that
  height and grows with the page. Inside a bounded container, override
  with `class`.
- **Children.** Laid out in a column with the canvas gutter between them.
  A child that is a scaffold takes the remaining height; everything else
  keeps its own.
- **One canvas.** Nothing else in this package adds a canvas or outer
  padding, so bars and scaffolds can be nested in wrappers without
  doubling gutters.
- **Current path.** Changing `currentPath` updates every navigation item
  inside, with no remount.
- **Small screens.** The same column. Gutters and padding come from tokens
  and may be tightened by density; the frame has no compact arrangement of
  its own.
- **Not required.** Every other component works without a `Frame`: a
  scaffold then needs a height from its container, a `NavList` takes
  `currentPath` itself, and the project places its own skip link.

## Keyboard

| Key                      | Action                                                                            |
| ------------------------ | --------------------------------------------------------------------------------- |
| `Tab`                    | From the top of the page, the first stop is the skip link, which becomes visible. |
| `Enter` on the skip link | Moves focus to the main area.                                                     |

## Accessibility

- The frame itself has no role.
- The skip link is the first focusable element of the document and targets
  the element with `mainId`. Its text comes from core's `SkipLink`.
- If no scaffold inside renders a main area, the skip link has no target:
  development warning.

## Forms

None.

## Styling hooks

**Attributes on the root**: `data-ui="frame"`.

**Recipe** (`recipes.frame`): `base` (the column and its minimum height);
`parts.skipLink`. The canvas look itself is core's `canvas` recipe.

**Component tokens**: none. The gap between children is `--ui-gutter`.

## Configuration

- `defaults.Frame` — default props (`mainId`, `skipLink`).
- Labels and icons: none of its own.

## Usage sketches

```svelte
<!-- SvelteKit root layout -->
<script>
  import { page } from "$app/state";
</script>

<ThemeProvider />

<Frame currentPath={page.url.pathname}>
  <Header title="Fromage HQ" homeHref="/" themeToggle />
  {@render children()}
  <Footer>Fromage HQ · back office</Footer>
</Frame>
```

```svelte
<!-- Inside a bounded container, with no skip link of its own -->
<Frame class="h-full min-h-0" skipLink={false}>…</Frame>
```

## Decisions

- **Viewport height by default.** v0 filled its container and asked every
  project to add `min-h-svh`; the outermost frame is the normal case, so
  it is the default.
- **`Frame` provides the current path.** It is the one component that
  wraps every bar and scaffold, so one prop reaches every navigation item
  ([foundations](../foundations.md#navigation-context)).
- **`Frame` renders the skip link.** It has to be the first thing on the
  page, and the frame is.
- **A fixed, configurable id for the main area**, because the skip link is
  rendered before the scaffold exists and cannot ask it.
- **No slots for header, sidebar or footer.** Carried over from v0: the
  frame is a column, not a shell with regions.
- **Does not mount `ThemeProvider` or `Toaster`.** Those are core's and a
  project may want them without this package.
- **The height of the viewport, and not only at the least.** A scaffold
  that scrolls inside needs a frame with a height: in one that may grow,
  the scaffold grows with its content and the page scrolls instead. The
  frame grows only around a page that asks for it, which the stylesheet
  sees by itself (`:has()` on the page's `data-scroll="page"`), on a
  server too. Corrected when building; the spec said "at least" for both.
- **`ref` is the canvas's element**, an `HTMLDivElement`.
- **The warning for a missing main area is asked again for every path**,
  a moment after the frame has rendered: the scaffold is the route's, and
  comes after the frame.
- **The small viewport height, as LY8 leaned.** Safari in the iOS
  Simulator, with its bars on the screen: the frame is as tall as what
  Safari shows (714 of 714 points), the footer is in view, and the phone
  calls it visible. Around a page that scrolls as a whole the bars slide
  away as the page is scrolled, and nothing jumps: the frame is taller
  than the screen there anyway.
- **Heard with the readers.** VoiceOver and NVDA say the banner and the
  main area with its name as the focus enters them. After the skip link
  NVDA reads on through what the main area holds, as it does of any
  container that is given the focus; the name and the landmark come
  first. In Firefox `Shift+Tab` from the first control of a page that
  scrolls stops at the page itself, the browser's own tab stop on a
  scroller, and NVDA reads the page from its heading there.

## Acceptance checklist

- [x] Fills the viewport at least; a footer sits at the bottom of a short
      page.
- [x] Bars keep their height; the scaffold takes the rest and scrolls
      inside.
- [x] With a page-scrolling `Page`, the frame grows and the page scrolls.
- [x] Nested wrappers between frame and scaffold do not double gutters.
- [x] The skip link is the first tab stop, becomes visible on focus, and
      moves focus to the main area.
- [x] `mainId` changes both the target id and the link.
- [x] `currentPath` changes update the current item without remounting.
      Held with what reads the navigation context. `NavItem` is phase L2.
- [x] Missing main area warns in development.
- [x] Rest props and `ref` reach the canvas element.

## Open questions

| #   | Question                                                                                     | Leaning                                                                                 |
| --- | -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| LY8 | Should the frame's default height be the small viewport height or the dynamic one on phones? | The small one, as v0 used: the layout does not jump when the browser's bars slide away. |
