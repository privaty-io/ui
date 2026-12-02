# Accordion

Status: Approved · Tier 1.x · Phase 6 · v0: new

## Purpose

A set of sections stacked under their headings, of which the user opens the
ones they need: a settings page, an FAQ, the groups of a long filter panel.
Each section behaves like a [`Collapsible`](./collapsible.md); the accordion
adds shared state, a real heading per section, and the rule for how many may
be open.

Two components, because the consumer authors the sections (D2):

| Component       | What it is                              |
| --------------- | --------------------------------------- |
| `Accordion`     | The set. Owns which sections are open.  |
| `AccordionItem` | One section: a heading and its content. |

Use something else when:

| Need                                      | Use           |
| ----------------------------------------- | ------------- |
| One section that opens and closes         | `Collapsible` |
| Alternative panels, one visible at a time | `Tabs`        |
| A hierarchy that expands                  | `Tree`        |
| Steps the user completes in order         | `Stepper`     |

## Anatomy

| Component       | Part    | `data-ui`                | Element    | Notes                                               |
| --------------- | ------- | ------------------------ | ---------- | --------------------------------------------------- |
| `Accordion`     | Root    | `accordion`              | `<div>`    | The target element. Holds the items.                |
| `AccordionItem` | Root    | `accordion-item`         | `<div>`    | The target element of the item.                     |
| `AccordionItem` | Header  | `accordion-item.header`  | heading    | `<h1>`–`<h6>`, from the accordion's `headingLevel`. |
| `AccordionItem` | Trigger | `accordion-item.trigger` | `<button>` | Inside the header. Fills the row.                   |
| `AccordionItem` | Title   | `accordion-item.title`   | `<span>`   | The `title`.                                        |
| `AccordionItem` | Chevron | `accordion-item.chevron` | icon       | Turns when open. Decorative.                        |
| `AccordionItem` | Content | `accordion-item.content` | `<div>`    | The part that opens and closes. Holds `children`.   |

## API

### Types

`Key` and `HeadingLevel` are the shared types from
[conventions §3](../../conventions.md#shared-types).

### `Accordion`

Rest props go to the root.

| Prop           | Type                     | Default  | Notes                                                                  |
| -------------- | ------------------------ | -------- | ---------------------------------------------------------------------- |
| `expanded`     | `Key[]`                  | `[]`     | Bindable. The `value`s of the open items. `undefined` is read as `[]`. |
| `multiple`     | `boolean`                | `false`  | Several items may be open at once. Off: opening one closes the other.  |
| `headingLevel` | `HeadingLevel`           | `3`      | The heading element of every item's header.                            |
| `disabled`     | `boolean`                | `false`  | Disables every item's trigger.                                         |
| `keepMounted`  | `boolean`                | `false`  | Keep the content of closed items in the DOM.                           |
| `children`     | `Snippet`                | required | `AccordionItem`s.                                                      |
| `class`        | `ClassValue`             | —        | Root.                                                                  |
| `ref`          | `HTMLDivElement \| null` | `null`   | Bindable.                                                              |

| Callback           | Arguments                 | Notes                                                                                 |
| ------------------ | ------------------------- | ------------------------------------------------------------------------------------- |
| `onexpandedchange` | `(keys, { value, open })` | `value` is the item the user toggled, `open` its new state. User-caused changes only. |

### `AccordionItem`

Rest props go to the item root.

| Prop       | Type                                                      | Default  | Notes                                                                |
| ---------- | --------------------------------------------------------- | -------- | -------------------------------------------------------------------- |
| `value`    | `Key`                                                     | required | Identifies the item within the accordion. Unique among its siblings. |
| `title`    | `string \| Snippet`                                       | required | The text of the header. Redefines the HTML `title` attribute.        |
| `disabled` | `boolean`                                                 | `false`  | The trigger cannot be focused or activated.                          |
| `children` | `Snippet`                                                 | required | The section's content.                                               |
| `class`    | `ClassValue`                                              | —        | Item root.                                                           |
| `classes`  | parts: `header`, `trigger`, `title`, `chevron`, `content` | —        |                                                                      |
| `ref`      | `HTMLDivElement \| null`                                  | `null`   | Bindable.                                                            |

### Snippets

`children` on both, and `title` when it is a snippet. There is no `trigger`
snippet: see [Decisions](#decisions).

### Exported methods

None. Open and close through `expanded`.

## Behavior

Each item opens, closes, mounts and animates exactly as a
[`Collapsible`](./collapsible.md#behavior) does: content is mounted while
open and through its closing transition, height runs between zero and the
natural height, `keepMounted` keeps closed content in the DOM, and a
disabled item freezes its trigger but leaves open content usable. In
addition:

- **State.** An item is open when its `value` is in `expanded`. Activating
  a trigger adds or removes that `value`.
- **One at a time.** Without `multiple`, opening an item closes the one
  that was open, in the same step: one `onexpandedchange` with the new
  list. The open item can always be closed again, leaving none open.
- **Several.** With `multiple`, items open and close independently.
  `expanded` lists them in item order.
- **Too many keys.** Without `multiple`, if `expanded` holds more than one
  key, the first one in item order is shown open (development warning).
- **Unknown keys** in `expanded` are kept and ignored.
- **Duplicate `value`s** among the items warn in development; the first
  wins.
- An `AccordionItem` outside an `Accordion` renders nothing and warns in
  development.
- **Server rendering.** Items listed in `expanded` are rendered open on the
  server and do not animate on hydration. Each item renders its own header
  and panel where it is written, so server markup does not depend on items
  registering with the accordion; registration, which the arrow keys and
  item order need, happens in the browser.
- **Small screens and touch.** No special behavior. Each trigger is at
  least 44 px tall on coarse pointers.

## Keyboard

| Key                | Action                                                                      |
| ------------------ | --------------------------------------------------------------------------- |
| `Enter`, `Space`   | On a trigger: opens or closes its section.                                  |
| `Tab`, `Shift+Tab` | Moves through the triggers and the content of open sections, in page order. |

Every trigger is a tab stop. Closing a section while focus is inside its
content moves focus to its trigger.

## Accessibility

- Follows the ARIA "accordion" pattern.
- Each header is a real heading at `headingLevel` containing one button.
  The button has `aria-expanded`, and `aria-controls` pointing at the
  content while the content is in the DOM.
- The content has no role. The pattern's optional `region` role is left
  out: with more than a handful of items it floods the landmark list, and
  the heading already makes each section reachable.
- A disabled trigger has native `disabled`.
- The chevron is hidden from assistive technology.
- **Deviation from the pattern**: the optional arrow-key movement between
  headers is not implemented. Headers are ordinary tab stops, and
  assistive technology users move between them as headings.

## Forms

None. As with `Collapsible`, controls in closed, unmounted content are not
submitted; a form split across an accordion needs `keepMounted`.

## Styling hooks

**Attributes**: `data-ui` as listed under Anatomy. On each item root and
its content: `data-state` (`open` / `closed`). On the trigger:
`aria-expanded`, `:disabled`.

**Recipes**:

| Recipe                  | Keys                                                             |
| ----------------------- | ---------------------------------------------------------------- |
| `recipes.accordion`     | `base` (the stack and the hairlines between items)               |
| `recipes.accordionItem` | `base`; `parts.header`, `trigger`, `title`, `chevron`, `content` |

Shared recipes: `pressable` for the trigger. An item's trigger and content
look like a `Collapsible`'s by default; the two recipes are separate so one
can be changed without the other.

**Component tokens**: none. Items are divided by `--ui-line-strong`; the
content publishes `--ui-content-height`.

## Configuration

- `defaults.Accordion`, `defaults.AccordionItem` — default props.
- Labels: none.
- Icons: `chevronDown`.

## Usage sketches

```svelte
<Accordion>
  <AccordionItem value="shipping" title="Shipping">
    <ShippingSettings />
  </AccordionItem>
  <AccordionItem value="billing" title="Billing">
    <BillingSettings />
  </AccordionItem>
</Accordion>
```

```svelte
<!-- Several open at once, state shared with the page -->
<Accordion multiple bind:expanded={openGroups} headingLevel={4}>
  {#each groups as group (group.id)}
    <AccordionItem value={group.id} title={group.name} disabled={group.locked}>
      <FilterGroup {group} />
    </AccordionItem>
  {/each}
</Accordion>
```

```svelte
<!-- A title with more than text: inline, or passed as title={faqTitle} -->
<AccordionItem value="returns">
  {#snippet title()}
    Returns <Badge tone="info">Updated</Badge>
  {/snippet}
  …
</AccordionItem>
```

## Decisions

- **`expanded: Key[]` in both modes.** One state shape whether one or
  several items may be open, as the shared vocabulary defines it. A single
  open item is a list of one.
- **`multiple` is a boolean.** There are two behaviors and no third. The
  name is HTML's word for "more than one at once".
- **An open item can always be closed.** A mode where one must stay open
  is what `Tabs` is for.
- **Item order, not opening order, in `expanded`.** The sections are shown
  in place, so the list follows their order
  ([collection engine](../engines/collection.md#selection)).
- **`headingLevel` is set once on the `Accordion`.** The sections of one
  accordion are siblings in the page outline; per-item levels would only
  allow mistakes. `Collapsible` leaves headings out because one section has
  no natural level; a set of sections does.
- **No `trigger` snippet on items.** The header's structure (a heading
  containing one button) is what the pattern depends on. `title` accepts a
  snippet for anything richer than text.
- **No arrow keys.** They are optional in the pattern, and leaving them
  out keeps the triggers ordinary buttons with nothing to learn.
- **Built from `Collapsible`'s behavior**, not from `Collapsible`
  components: the shared state and the heading wrapper belong to the set.

## Acceptance checklist

- [ ] A trigger toggles its section; `aria-expanded` and `aria-controls`
      follow.
- [ ] `bind:expanded` works both ways; a function binding can refuse a
      change; `onexpandedchange` fires for user changes only, with the
      toggled `value` and its new state.
- [ ] Without `multiple`, opening one closes the other in one change, and
      the open one can be closed.
- [ ] With `multiple`, items are independent and `expanded` is in item
      order.
- [ ] More than one key without `multiple` shows the first and warns.
- [ ] Headers render at `headingLevel`.
- [ ] `disabled` on the accordion and on one item; open content stays
      usable.
- [ ] Mounting, `keepMounted`, height motion and reduced motion match
      `Collapsible`.
- [ ] Closing with focus inside the content moves focus to the trigger.
- [ ] Items added, removed and reordered while mounted keep their state by
      `value`.
- [ ] Open items are rendered open on the server and hydrate without
      animating.
- [ ] Light and dark; both densities; 44 px triggers on coarse pointers.

## Open questions

| #   | Question                                                                                    | Leaning                                                                                                         |
| --- | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| AC1 | Should arrow keys, `Home` and `End` move between headers, as the pattern optionally allows? | No. Revisit only if a project's accordion is long enough for tabbing to be a burden.                            |
| AC2 | Should an item be able to show actions in its header, next to the trigger?                  | Not in 1.x. A button inside the trigger is invalid; it needs a second slot in the header, added when asked for. |
