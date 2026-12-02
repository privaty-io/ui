# EmptyState

Status: Built (2026-12-02) · Tier 1.0 · Phase 1 · v0: new (the tables package had
its own filler row)

## Purpose

What a region shows when it has nothing to show: a list with no items yet,
a search with no results, a section the user has not set up. It says what
is missing and, where possible, offers the way to fix it.

Use something else when:

| Need                                 | Use                                                     |
| ------------------------------------ | ------------------------------------------------------- |
| Content is still loading             | [`Skeleton`](./skeleton.md), [`Spinner`](./spinner.md). |
| Something went wrong                 | [`Alert`](./alert.md) with `tone="critical"`.           |
| "No options" inside a select's popup | That control's own `empty` message.                     |

## Anatomy

| Part        | `data-ui`                 | Element       | Notes                                  |
| ----------- | ------------------------- | ------------- | -------------------------------------- |
| Root        | `empty-state`             | `<div>`       | The target element.                    |
| Icon        | `empty-state.icon`        | wrapper       | Only when `icon` is given. Decorative. |
| Title       | `empty-state.title`       | `<h1>`…`<h6>` | Level from `headingLevel`.             |
| Description | `empty-state.description` | `<p>`         | Only when `description` is given.      |
| Content     | `empty-state.content`     | `<div>`       | The `children`. Only when given.       |
| Actions     | `empty-state.actions`     | `<div>`       | Only when `actions` is given.          |

## API

### Types

`HeadingLevel` (1 to 6) is the shared type from
[conventions §3](../../conventions.md#shared-types).

### Props

Rest props go to the root. The props type extends
`HTMLAttributes<HTMLDivElement>`, minus `title` (redefined).

| Prop           | Type                                                        | Default  | Notes                                                    |
| -------------- | ----------------------------------------------------------- | -------- | -------------------------------------------------------- |
| `title`        | `string \| Snippet`                                         | required | What is missing, in a few words: "No suppliers yet".     |
| `description`  | `string \| Snippet`                                         | —        | Why, or what to do next.                                 |
| `icon`         | `IconSource`                                                | —        | A picture of the thing that is missing.                  |
| `headingLevel` | `HeadingLevel`                                              | `3`      | Heading level of the title.                              |
| `size`         | `Size`                                                      | `"md"`   | How much room it takes. Does not follow density.         |
| `children`     | `Snippet`                                                   | —        | Anything extra, between the description and the actions. |
| `class`        | `ClassValue`                                                | —        | Root.                                                    |
| `classes`      | parts: `icon`, `title`, `description`, `content`, `actions` | —        |                                                          |
| `ref`          | `HTMLDivElement \| null`                                    | `null`   | Bindable.                                                |

### Snippets

| Snippet    | Argument | Notes                                                      |
| ---------- | -------- | ---------------------------------------------------------- |
| `actions`  | —        | The way forward: usually one primary button, maybe a link. |
| `children` | —        | Extra content.                                             |

`title` and `description` accept a snippet in place of a string.

### Callbacks

None.

### Exported methods

None.

## Behavior

- **Layout.** A centered column: icon, title, description, content,
  actions. Text is centered.
- **Width.** The description wraps at a comfortable reading width instead
  of stretching across a wide tile.
- **Height.** As tall as its content plus padding. Centering it
  vertically in a tall region is one utility on `class` or on the parent.
- **Sizes.**

  | Size | For                                        | Looks like                                 |
  | ---- | ------------------------------------------ | ------------------------------------------ |
  | `sm` | Inside a table body, a popup, a small tile | Small icon, tight padding, one text size   |
  | `md` | A tile                                     | The default                                |
  | `lg` | A whole page                               | Large icon, generous padding, larger title |

- **Actions.** Laid out in a row that wraps. `EmptyState` renders what the
  snippet gives it and sets nothing on the buttons.
- **Not interactive itself.** Only what is placed in `actions` and
  `children` is.
- **Small screens.** Same layout; the padding of `lg` shrinks with the
  container.

## Keyboard

None of its own. Controls in `actions` keep their keys and tab order.

## Accessibility

- The title is a heading at `headingLevel`. Inside a tile whose own title
  is level 2, the default of 3 is right; for a page-level empty state use
  the level that follows the page heading.
- No role, and no announcement when it appears. When an empty state
  replaces content in response to something the user did (a filter that
  matches nothing), whatever owns the results announces it through the
  [announcer](../engines/announcer.md): the result count of a chooser or
  table does this already, and a project's own list calls `announce()`
  with the title. A `role="status"` on the empty state itself is not the
  way: a status mounted together with its text is not announced reliably.
- The icon is decorative and hidden from assistive technology.
- Title and description meet 4.5:1; the description uses the muted text
  color, which still does.

## Forms

None.

## Styling hooks

**Attributes on the root**: `data-ui="empty-state"`, `data-size` (always:
the size does not come from density).

**Recipe** (`recipes.emptyState`):

| Key                                                                                | Styles                   |
| ---------------------------------------------------------------------------------- | ------------------------ |
| `base`                                                                             | The centered column      |
| `sizes.sm` / `md` / `lg`                                                           | Padding, gaps, text size |
| `parts.icon`, `parts.title`, `parts.description`, `parts.content`, `parts.actions` | The parts                |

**Component tokens**: `--ui-empty-state-max-width` (the reading width of
the text column).

Global tokens used: `--ui-text`, `--ui-muted`, `--ui-subtle` (icon).

## Configuration

- `defaults.EmptyState` — default props.
- Labels: none. Every string is the consumer's.
- Icons: none. There is no default icon.

## Usage sketches

```svelte
<Tile title="Suppliers">
  {#if suppliers.length === 0}
    <EmptyState
      icon={TruckIcon}
      title="No suppliers yet"
      description="Suppliers you add show up here."
    >
      {#snippet actions()}
        <Button variant="primary" icon={PlusIcon} onclick={create}>Add supplier</Button>
      {/snippet}
    </EmptyState>
  {:else}
    …
  {/if}
</Tile>

<!-- After a search: small, with a way back. The list that owns the
     results announces "No matches" through the announcer. -->
<EmptyState size="sm" title="No matches" description={`Nothing matches “${query}”.`}>
  {#snippet actions()}
    <Button variant="ghost" onclick={clear}>Clear search</Button>
  {/snippet}
</EmptyState>

<!-- The actions snippet passed as an attribute -->
<EmptyState title="No invoices" actions={invoiceActions} />
```

## Decisions

- **One component for every package.** v0's tables rendered their own
  "No rows" filler; the tables package now uses this component.
- **`title` is required, the rest optional.** An empty region with no
  words is indistinguishable from a broken one.
- **`actions` is a snippet, not a list of button configs.** The consumer
  already has `Button` and `Link`; a config format would be a second,
  smaller API for the same thing.
- **No default icon and no built-in strings.** What is missing is always
  specific to the screen.
- **`headingLevel` as on `TileHeader`**, with the same shared type: the
  right level depends on where the component is placed.
- **No role and no announcement of its own.** Most empty states are there
  when the page loads, and when one appears in response to a search the
  result count is already announced by whatever owns the results.
- **`size` does not follow density.** It expresses how big the empty
  region is, which density does not know.
- **No illustration slot in 1.0.** An `icon` covers the default look; a
  larger picture can go in `children`.

Corrections made while building (D30):

- **The icon's size and the large title are set on their own parts**, which
  read `data-size` from the root. Set on the root, the icon size was
  inherited by the icons of the buttons in `actions`.

## Acceptance checklist

- [x] Title only renders a centered heading at level 3; `headingLevel`
      changes the element.
- [x] Icon, description, children and actions each appear only when
      given, in the documented order.
- [x] `sm`, `md` and `lg` render from the recipe, in light and dark.
- [x] The description wraps at the maximum width inside a wide container.
- [x] Actions wrap on a narrow container.
- [x] No role and no announcement of its own; rest props reach the
      root.
- [x] `title`, `description` and `actions` work as strings or snippets,
      inline and as attributes.
- [x] Rest props and attachments reach the root; `ref` is the root.

## Open questions

| #   | Question                                                                            | Leaning                                                                                    |
| --- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| ES1 | Should there be a `media` snippet for an illustration in place of the icon?         | Not in 1.0. Add it when a project brings illustrations; `icon` and `children` cover today. |
| ES2 | Should other titled surfaces (`Dialog`, `Drawer`, `Alert`) take `headingLevel` too? | No. Dialogs and drawers start their own outline; an alert's title is not a heading.        |
