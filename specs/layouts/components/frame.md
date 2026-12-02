# Frame

Status: In review · Tier 1.0 · Phase L1 · v0: `Frame`, extended

## Purpose

The column an application lives in. It is a core
[`Canvas`](../../core/components/canvas.md) laid out top to bottom: bars
keep their natural height and the route's scaffold takes the rest. It is
mounted once, in the root layout.

It also does two jobs that need a single place: it renders the skip link,
and it tells every navigation item inside it what the current path is.

Use something else when:

| Need                                               | Use                                                  |
| -------------------------------------------------- | ---------------------------------------------------- |
| A canvas for a few tiles inside a page             | Core `Canvas`                                        |
| A surface for content                              | A scaffold: [`Page`](page.md) and its siblings       |

## Anatomy

| Part      | `data-ui`         | Element       | Notes                                                              |
| --------- | ----------------- | ------------- | ------------------------------------------------------------------ |
| Root      | `frame`           | core `Canvas` | The target element. A column.                                      |
| Skip link | `frame.skip-link` | core `SkipLink` | First element inside the root. Unless `skipLink` is off.         |

## API

### Types

None.

### Props

Rest props go to the canvas element.

| Prop          | Type         | Default  | Notes                                                                                                    |
| ------------- | ------------ | -------- | -------------------------------------------------------------------------------------------------------- |
| `currentPath` | `string`     | —        | The path of the page being shown. See [navigation context](../foundations.md#navigation-context).        |
| `mainId`      | `string`     | `"main"` | The id scaffolds put on their main area, and the skip link's target.                                     |
| `skipLink`    | `boolean`    | `true`   | Renders the skip link.                                                                                   |
| `children`    | `Snippet`    | required | Bars and the scaffold.                                                                                   |
| `class`       | `ClassValue` | —        | Root.                                                                                                    |
| `classes`     | parts: `skipLink` | —   |                                                                                                          |
| `ref`         | `HTMLElement \| null` | `null` | Bindable.                                                                                         |

### Snippets

Only `children`.

### Callbacks

None.

### Exported methods

None.

## Behavior

- **Height.** At least the height of the viewport, so a short page still
  fills the screen and a footer sits at the bottom. It grows beyond that
  only when a `Page` with `scroll="page"` is taller. Inside a bounded
  container, override with `class`.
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

| Key   | Action                                                                                   |
| ----- | ---------------------------------------------------------------------------------------- |
| `Tab` | From the top of the page, the first stop is the skip link, which becomes visible.        |
| `Enter` on the skip link | Moves focus to the main area.                                         |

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

## Acceptance checklist

- [ ] Fills the viewport at least; a footer sits at the bottom of a short
      page.
- [ ] Bars keep their height; the scaffold takes the rest and scrolls
      inside.
- [ ] With a page-scrolling `Page`, the frame grows and the page scrolls.
- [ ] Nested wrappers between frame and scaffold do not double gutters.
- [ ] The skip link is the first tab stop, becomes visible on focus, and
      moves focus to the main area.
- [ ] `mainId` changes both the target id and the link.
- [ ] `currentPath` changes update the current item without remounting.
- [ ] Missing main area warns in development.
- [ ] Rest props and `ref` reach the canvas element.

## Open questions

| #   | Question                                                                                      | Leaning                                                                                 |
| --- | --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| LY8 | Should the frame's default height be the small viewport height or the dynamic one on phones?  | The small one, as v0 used: the layout does not jump when the browser's bars slide away. |
