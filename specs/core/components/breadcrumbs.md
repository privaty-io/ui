# Breadcrumbs

Status: Approved · Tier 1.x · Phase 6 · v0: new

## Purpose

Shows where the current page sits in a hierarchy and links to each level
above it: Suppliers › Nordlys ApS › Orders.

Use something else when:

| Need                                   | Use                                                |
| -------------------------------------- | -------------------------------------------------- |
| The site's main navigation             | The navigation components in `@privaty/ui-layouts` |
| Steps of a flow the user moves through | `Stepper` (later)                                  |
| A single link back                     | [`Link`](./link.md) with a `chevronLeft` icon      |
| Switching between views of one page    | [`Tabs`](./tabs.md)                                |

## Anatomy

| Part      | `data-ui`               | Element    | Notes                                                                |
| --------- | ----------------------- | ---------- | -------------------------------------------------------------------- |
| Root      | `breadcrumbs`           | `<nav>`    | The target element. A navigation landmark.                           |
| List      | `breadcrumbs.list`      | `<ol>`     |                                                                      |
| Item      | `breadcrumbs.item`      | `<li>`     | One level.                                                           |
| Link      | `breadcrumbs.link`      | `<a>`      | Every level but the last. A [`Link`](./link.md).                     |
| Text      | `breadcrumbs.text`      | `<span>`   | A level other than the last that has no `href`. Not a link.          |
| Current   | `breadcrumbs.current`   | `<span>`   | The last level: the current page. Not a link.                        |
| Separator | `breadcrumbs.separator` | icon       | Between items. Decorative.                                           |
| More      | `breadcrumbs.more`      | `<button>` | Only when levels are collapsed. Opens a [`Menu`](./menu.md) of them. |

## API

### Types

```ts
interface BreadcrumbItem {
  /** The level's name. */
  label: string;
  /** Where it links. Not used for the last item. */
  href?: string;
  icon?: IconSource;
}
```

`Breadcrumbs` is generic over the item type `T extends BreadcrumbItem`.

### Props

Rest props go to the `<nav>`. The props type extends
`HTMLAttributes<HTMLElement>`.

| Prop       | Type                                                                  | Default  | Notes                                                                             |
| ---------- | --------------------------------------------------------------------- | -------- | --------------------------------------------------------------------------------- |
| `items`    | `readonly T[]`                                                        | required | From the top level down. The last one is the current page.                        |
| `maxItems` | `number`                                                              | —        | Collapse the middle when there are more levels than this, even if they would fit. |
| `class`    | `ClassValue`                                                          | —        | Root.                                                                             |
| `classes`  | parts: `list`, `item`, `link`, `text`, `current`, `separator`, `more` | —        |                                                                                   |
| `ref`      | `HTMLElement \| null`                                                 | `null`   | Bindable.                                                                         |

### Snippets

| Snippet | Argument            | Notes                                                                                                                  |
| ------- | ------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `item`  | `{ item, current }` | Replaces the content inside a level's link or current-page text. The link, the list structure and the separators stay. |

### Callbacks

None. Links navigate; native handlers on `items` are not supported, use
`href`.

### Exported methods

None.

## Behavior

- **Links.** Every level except the last is a `Link` with its `href`,
  styled quietly (muted until hovered). A level without an `href` is shown
  as plain text, in a `breadcrumbs.text` part.
- **The current page** is the last item. It is text, not a link, in the
  default text color.
- **Separators** are the `chevronRight` icon between items.
- **One line.** The trail does not wrap. Each label is clipped at a
  maximum width (`--ui-breadcrumbs-item-max-width`) and gives its full
  text as [`Truncate`](./truncate.md) does.
- **Collapsing.** When the trail does not fit its container, or exceeds
  `maxItems`, levels from the middle are replaced by one "more" button:
  - The first level and the current page always stay. After them, levels
    nearest the current page are kept as long as they fit.
  - The button opens a `Menu` listing the hidden levels in order, each a
    link item.
  - If even first, more and current do not fit, the first level goes into
    the menu too, and the current page's label is clipped.
- **Measured against the container**, not the viewport, and re-evaluated
  when the container or the items change.
- **Server rendering.** All levels are rendered; `maxItems` is applied on
  the server, fitting is applied after hydration. Until then an overlong
  trail is clipped at its end, so nothing wraps or shifts.
- **Small screens and touch.** The collapsing rule is the small-screen
  behavior. The menu presents as a sheet on a compact viewport. Links and
  the more button meet the hit-target minimums.
- Navigation is the browser's and the project's router's, as for
  [`Link`](./link.md#behavior).

## Keyboard

| Key                | Action                                                        |
| ------------------ | ------------------------------------------------------------- |
| `Tab`, `Shift+Tab` | Through the links and the more button, in order.              |
| `Enter`            | Follows the focused link; on the more button, opens the menu. |
| `Space`            | On the more button: opens the menu.                           |

The current page is not a tab stop. Inside the menu, the keys are the
[`Menu`](./menu.md#keyboard)'s.

## Accessibility

- Follows the ARIA Authoring Practices breadcrumb pattern.
- The root is a `<nav>` named by `labels.breadcrumbs.label`
  ("Breadcrumb"); pass `aria-label` to rename it.
- The levels are an ordered list, so their number and order are announced.
- The current page has `aria-current="page"`. Deviation from the pattern's
  example, where the last item is a link to the page itself: here it is
  plain text, because a link to where the user already is has no use.
- Separators are hidden from assistive technology.
- The more button is named by `labels.breadcrumbs.more` and is a menu
  button; the hidden levels are reachable through it.

## Forms

None.

## Styling hooks

**Attributes on the root**: `data-ui="breadcrumbs"`, `data-collapsed`
(some levels are in the menu).

**Recipe** (`recipes.breadcrumbs`): `base`; and under `parts`: `list`,
`item`, `link`, `text`, `current`, `separator`, `more`.

Links also take the button recipe through `Link` (`variant="text"`); the
more button is an [`IconButton`](./icon-button.md) (`variant="ghost"`).

**Component tokens**: `--ui-breadcrumbs-gap` (between items and
separators), `--ui-breadcrumbs-item-max-width` (where a label is clipped).

## Configuration

- `defaults.Breadcrumbs` — default props.
- Labels (`labels.breadcrumbs`): `label` ("Breadcrumb"), `more`
  ("Show hidden levels").
- Icons: `chevronRight`, `more`.

## Usage sketches

```svelte
<Breadcrumbs
  items={[
    { label: "Suppliers", href: "/suppliers" },
    { label: supplier.name, href: `/suppliers/${supplier.id}` },
    { label: "Orders" },
  ]}
/>
```

```svelte
<!-- Custom content for a level, inline -->
<Breadcrumbs items={trail} maxItems={4}>
  {#snippet item({ item, current })}
    {#if item.icon}<Icon icon={item.icon} />{/if}
    {item.label}
    {#if current && draft}<Badge size="sm">Draft</Badge>{/if}
  {/snippet}
</Breadcrumbs>
```

## Decisions

- **Driven by `items`.** A trail is data, usually derived from the route;
  props first (D2).
- **The last item is the current page.** One rule, no `current` flag to
  set. A trail that should not show the current page is not what this
  component is for.
- **The current page is text.** See Accessibility.
- **Collapse from the middle into a menu.** The top level and the nearest
  parents are the levels people use; hiding them behind scrolling or
  wrapping loses both.
- **Fit to the container.** A trail in a narrow tile header collapses even
  on a wide screen.
- **No router coupling**, as for `Link`: `href` strings in, anchors out.
- **Chevron separators from config.** A project that wants slashes
  replaces the part through the recipe or the `chevronRight` icon.

## Acceptance checklist

- [ ] Renders `<nav>` with a name, an `<ol>`, and one `<li>` per visible
      level.
- [ ] Every level but the last that has an `href` is a link, and one
      without is plain text; the last is text with `aria-current="page"`
      and is not a tab stop.
- [ ] Separators are hidden from assistive technology.
- [ ] A trail that does not fit collapses middle levels into the menu;
      first and current stay; growing the container brings levels back.
- [ ] `maxItems` collapses regardless of width, on the server as well.
- [ ] The menu lists hidden levels in order, as links; it is a sheet on a
      compact viewport.
- [ ] Long labels are clipped at the token width and give their full text
      on hover and focus.
- [ ] The `item` snippet replaces a level's content only; works inline and
      as an attribute.
- [ ] No wrapping or layout shift between server render and hydration.
- [ ] Modified clicks on the links work.

## Open questions

| #   | Question                                                                                 | Leaning                                                                        |
| --- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| BC1 | Should the layouts package derive `items` from the route automatically?                  | That is the layouts package's decision; core takes `items` and nothing else.   |
| BC2 | On a compact viewport, show only a back link to the parent instead of a collapsed trail? | No in 1.x: the collapsing rule already leaves the parent visible when it fits. |
