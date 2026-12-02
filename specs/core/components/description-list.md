# DescriptionList

Status: Approved · Tier 1.x · Phase 6 · v0: new

## Purpose

Shows a record as label and value pairs: the details of an order, a
supplier's master data, the summary before a confirmation. It is for
reading, not editing.

Use something else when:

| Need                              | Use                                        |
| --------------------------------- | ------------------------------------------ |
| Many records with the same fields | A table (`@privaty/ui-tables`)             |
| Editing the values                | Form controls with `readonly` where needed |
| One headline figure               | `Stat` (later)                             |
| A list of things without labels   | A plain list                               |

## Anatomy

| Part  | `data-ui`                | Element | Notes                                    |
| ----- | ------------------------ | ------- | ---------------------------------------- |
| Root  | `description-list`       | `<dl>`  | The target element.                      |
| Item  | `description-list.item`  | `<div>` | One pair. Groups the two elements below. |
| Label | `description-list.label` | `<dt>`  |                                          |
| Value | `description-list.value` | `<dd>`  |                                          |

## API

### Types

```ts
interface DescriptionItem {
  /** The name of the value. */
  label: string;
  /** Shown as text. Leave it out to render this item through the `value` snippet. */
  value?: string | number | null;
  /** Identifies the item when labels repeat. Defaults to the label. */
  key?: Key;
}
```

`DescriptionList` is generic over the item type `T extends DescriptionItem`,
so items may carry extra fields and the snippet gets the consumer's own
shape back.

### Props

Rest props go to the `<dl>`. The props type extends
`HTMLAttributes<HTMLDListElement>`.

| Prop          | Type                            | Default        | Notes                                                             |
| ------------- | ------------------------------- | -------------- | ----------------------------------------------------------------- |
| `items`       | `readonly T[]`                  | required       | The pairs, in order.                                              |
| `orientation` | `Orientation`                   | `"horizontal"` | `horizontal`: label beside its value. `vertical`: label above it. |
| `class`       | `ClassValue`                    | —              | Root.                                                             |
| `classes`     | parts: `item`, `label`, `value` | —              |                                                                   |
| `ref`         | `HTMLDListElement \| null`      | `null`         | Bindable.                                                         |

### Snippets

| Snippet | Argument   | Notes                                                                                                                                                                     |
| ------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `value` | `{ item }` | Renders the value of every item that has no `value` field of its own: a link, a badge, a formatted date. Items with a `value` are shown as text and do not go through it. |

### Callbacks

None.

### Exported methods

None.

## Behavior

- **Horizontal.** Labels form one column and values another. All labels
  share the width of the widest one, up to a limit, so the values line up.
  Long labels wrap inside their column.
- **Vertical.** Each label sits above its value. Pairs flow one under
  another by default; a grid utility on `class` puts them in columns.
- **Narrow containers.** A horizontal list switches to the vertical layout
  when its own container is too narrow for two columns. It responds to the
  container, not the viewport
  ([conventions §11](../../conventions.md#11-responsive-and-touch)).
- **Which items use the snippet.** An item with a `value` field is shown
  as text. An item without one is rendered by the `value` snippet. The
  choice is made from the data, never from what the snippet happens to
  output.
- **Empty values.** A `value` of `null` or `""`, and an item with no
  `value` when there is no snippet, show a dash from config, with a
  visually hidden text ("No value") so it is not read as punctuation. A
  value of `0` is a value. What a snippet renders is never judged empty.
- **Text.** Values wrap; long unbroken strings (ids, URLs) break instead of
  overflowing.
- **Numbers and dates** are shown as given. Format them with the
  [formatting engine](../engines/formatting.md) before passing them, or in
  the snippet.
- **Density.** Row spacing follows the density scope it sits in.
- **Small screens and touch.** Covered by the container rule above.

## Keyboard

None of its own. Interactive content rendered by the `value` snippet keeps
its own keys.

## Accessibility

- A native description list: `<dl>`, with each `<dt>` and `<dd>` pair in a
  `<div>`, which HTML allows and screen readers announce as a list of
  terms and descriptions.
- Name the list with `aria-label` or `aria-labelledby` when a heading does
  not already introduce it.
- Labels use the muted text color and still meet 4.5:1.
- The empty-value dash is hidden from assistive technology; the hidden
  text is read instead.

## Forms

None.

## Styling hooks

**Attributes on the root**: `data-ui="description-list"`,
`data-orientation` (the layout in use, after the narrow-container
fallback). On an item: `data-empty` when its value is empty.

**Recipe** (`recipes.descriptionList`):

| Key                                        | Styles                                             |
| ------------------------------------------ | -------------------------------------------------- |
| `base`                                     | Text size, row gap                                 |
| `orientations.horizontal` / `vertical`     | The two layouts, and the narrow-container fallback |
| `parts.item`, `parts.label`, `parts.value` | The parts                                          |

**Component tokens**: `--ui-description-list-label-width` (the label
column in the horizontal layout; default: the widest label, at most 40% of
the list), `--ui-description-list-gap` (between pairs; defaults to
`--ui-field-gap`).

## Configuration

- `defaults.DescriptionList` — default props.
- Labels (`labels.descriptionList`): `empty` ("—"), `emptyText`
  ("No value").
- Icons: none.

## Usage sketches

```svelte
<DescriptionList
  aria-label="Order details"
  items={[
    { label: "Order", value: order.number },
    { label: "Placed", value: formatDate(order.placedOn) },
    { label: "Reference", value: order.reference },
  ]}
/>
```

```svelte
<!-- Custom values; the snippet as an attribute -->
{#snippet orderValue({ item })}
  {#if item.key === "status"}
    <Badge tone={order.statusTone}>{order.status}</Badge>
  {:else if item.key === "customer"}
    <Link href={customerUrl}>{order.customer}</Link>
  {/if}
{/snippet}

<DescriptionList
  items={[
    { label: "Order", value: order.number },
    { label: "Status", key: "status" },
    { label: "Customer", key: "customer" },
  ]}
  value={orderValue}
  orientation="vertical"
  class="grid grid-cols-3"
/>
```

## Decisions

- **Driven by `items`.** The structure is uniform and comes from data, so
  props first applies (D2); there are no `DescriptionTerm` and
  `DescriptionDetails` components to nest correctly.
- **An item is identified by `key`, not `value`.** In the shared
  vocabulary an item of a set identifies itself with `value`. Here `value`
  is already the thing on display (the pair is label and value), so
  identity takes the other name. Recorded as an exception.
- **A real `<dl>`.** The pairing of label and value is semantic and costs
  nothing.
- **Container, not viewport.** A list in a narrow tile on a wide screen
  needs the stacked layout just as much as one on a phone.
- **No `columns` prop.** One grid utility on `class` does it.
- **Empty values are shown, not skipped.** A missing row reads as "this
  field does not exist"; a dash reads as "nothing entered".
- **No `size`.** It is text, and follows density for spacing.
- **One snippet for all custom values**, keyed by the item it receives,
  instead of a snippet per item: an array cannot hold snippets
  ergonomically, and most lists customize one or two values.
- **Data decides which items are custom.** A component cannot tell whether
  a snippet rendered anything, so "fall back when the snippet is empty" is
  not a rule that can be built. Leaving `value` out is.

## Acceptance checklist

- [ ] Renders `<dl>` with `<div>`-wrapped `<dt>` and `<dd>` pairs, in item
      order.
- [ ] Horizontal: values align; long labels wrap.
- [ ] Vertical: label above value; a grid utility arranges pairs in
      columns.
- [ ] A horizontal list in a narrow container renders stacked, and
      `data-orientation` reports it.
- [ ] `null` and `""` show the dash and read as "No value"; `0` shows
      `0`.
- [ ] Items without a `value` field go through the `value` snippet; items
      with one do not; the snippet works inline and as an attribute.
- [ ] Long unbroken strings do not overflow.
- [ ] Spacing follows density.
- [ ] Rest props reach the `<dl>`; `ref` is the `<dl>`.

## Open questions

| #   | Question                                                                            | Leaning                                                                                      |
| --- | ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| DL1 | Should an item be able to carry a `description` or a help tooltip for its label?    | Not in 1.x. Put it in the label text or the snippet.                                         |
| DL2 | Should there be a lined variant (a rule between pairs), as detail panes often have? | Leave it to `recipes.descriptionList`; add a `variant` if two looks are needed side by side. |
