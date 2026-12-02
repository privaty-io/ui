# Tree

Status: Approved · Tier 1.x · Phase 6 · v0: new

## Purpose

Shows a hierarchy that the user can open, close and select in: folders and
files, categories and subcategories, an organization chart as a list.

Use something else when:

| Need                                    | Use                                                |
| --------------------------------------- | -------------------------------------------------- |
| A flat list to select from              | `Listbox`                                          |
| Site navigation with sections           | The navigation components in `@privaty/ui-layouts` |
| Sections of content that open and close | [`Collapsible`](./collapsible.md), `Accordion`     |
| Rows of data with a hierarchy column    | A table (`@privaty/ui-tables`)                     |
| Picking one node as a form value        | A `Select` over a flattened, grouped option list   |

## Anatomy

| Part      | `data-ui`        | Element                 | Notes                                                                                                 |
| --------- | ---------------- | ----------------------- | ----------------------------------------------------------------------------------------------------- |
| Root      | `tree`           | `<div role="tree">`     | The target element.                                                                                   |
| Item      | `tree.item`      | `<div role="treeitem">` | One node: its row and, when open, its group.                                                          |
| Row       | `tree.row`       | `<div>`                 | The visible line. Takes hover, active and selected styles.                                            |
| Expander  | `tree.expander`  | `<button>`              | Branches only. Opens and closes the branch. A named button in the accessibility tree; not a tab stop. |
| Indicator | `tree.indicator` | icon                    | The check box of a row, in `selectionMode="multiple"` only.                                           |
| Icon      | `tree.icon`      | wrapper                 | The item's `icon`. Decorative.                                                                        |
| Label     | `tree.label`     | `<span>`                | The item's `label`, or the `item` snippet's output.                                                   |
| Group     | `tree.group`     | `<div role="group">`    | The children of an open branch.                                                                       |
| Loading   | `tree.loading`   | `<div>`                 | The row shown under a branch whose children are being loaded.                                         |

## API

### Types

```ts
interface TreeItem<V extends Key = string> {
  /** Identifies the node. Unique in the whole tree, not only among siblings. */
  value: V;
  /** Visible text; also used for typeahead. */
  label: string;
  icon?: IconSource;
  disabled?: boolean;
  /** Present, even when empty: the node is a branch. */
  children?: readonly TreeItem<V>[];
  /** A branch whose children have not been loaded yet. */
  hasChildren?: boolean;
}

type TreeSelectionMode = "none" | "single" | "multiple";
```

`Tree` is generic over the value type `V` and the item type
`T extends TreeItem<V>`, so items may carry extra fields and the snippet
and callbacks get the consumer's own shape back.

### Props

Rest props go to the root. The props type extends
`HTMLAttributes<HTMLDivElement>`.

| Prop            | Type                                                                               | Default      | Notes                                                                                                                                                                      |
| --------------- | ---------------------------------------------------------------------------------- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `items`         | `readonly T[]`                                                                     | required     | The top-level nodes.                                                                                                                                                       |
| `expanded`      | `Key[]`                                                                            | `[]`         | Bindable. The values of the open branches.                                                                                                                                 |
| `selected`      | `Key[]`                                                                            | `[]`         | Bindable. The values of the selected nodes, in the order they were selected ([collection engine](../engines/collection.md#selection)). One entry at most in `single` mode. |
| `selectionMode` | `TreeSelectionMode`                                                                | `"single"`   | `none`: nodes only open and close.                                                                                                                                         |
| `size`          | `Size`                                                                             | from density | Row height.                                                                                                                                                                |
| `class`         | `ClassValue`                                                                       | —            | Root.                                                                                                                                                                      |
| `classes`       | parts: `item`, `row`, `expander`, `indicator`, `icon`, `label`, `group`, `loading` | —            |                                                                                                                                                                            |
| `ref`           | `HTMLDivElement \| null`                                                           | `null`       | Bindable.                                                                                                                                                                  |

The tree needs a name: pass `aria-label` or `aria-labelledby`.

### Snippets

| Snippet | Argument                                        | Notes                                                                                                     |
| ------- | ----------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `item`  | `{ item, level, expanded, selected, disabled }` | Replaces the icon and label of a row. The row itself, its role, indentation, expander and indicator stay. |

### Callbacks

| Callback           | Arguments                             | Notes                                                                             |
| ------------------ | ------------------------------------- | --------------------------------------------------------------------------------- |
| `onexpandedchange` | `(keys, { item, expanded: boolean })` | `item` is the branch that opened or closed. Also the signal to load its children. |
| `onselectedchange` | `(keys, { item, selected: boolean })` | `item` is the node that was selected or deselected.                               |

### Exported methods

None.

## Behavior

### Structure

- A node with a `children` array, or with `hasChildren`, is a branch and
  has an expander. Any other node is a leaf.
- Children are rendered only while their branch is open.
- Each level is indented by one step (`--ui-tree-indent`). Leaves are
  aligned with the labels of sibling branches, not with their expanders.
- An `expanded` or `selected` key that matches no node is kept, not
  removed: the node may arrive later.
- Duplicate values are a development warning; the first one wins.

### Opening and closing

- Pressing a branch's expander opens or closes it and does nothing else.
- Pressing a branch's row also toggles it when `selectionMode="none"`.
  In the other modes a row press selects, and a double press toggles.
- Opening and closing use the collapsing transition of the
  [presence engine](../engines/presence.md#default-motion).
- Closing a branch that contains the focused node moves focus to the
  branch.
- Selection inside a closed branch is kept.

### Lazy children

A branch with `hasChildren: true` and no `children` has not been loaded.

1. The user opens it. `expanded` gains its value and `onexpandedchange`
   fires.
2. The branch shows a loading row, and the loading text is announced with
   the branch's label.
3. The consumer loads the children and passes new `items` in which the
   branch has a `children` array. The loading row is replaced by them.

The loading state is derived (open, `hasChildren`, no `children`); there is
no separate prop for it. If loading fails, the consumer removes the value
from `expanded` and reports the error its own way. An empty `children`
array is a loaded branch with nothing in it.

### Selection

| Mode       | Pressing a row                                                                                        | Shown by                 |
| ---------- | ----------------------------------------------------------------------------------------------------- | ------------------------ |
| `none`     | Toggles a branch; does nothing on a leaf.                                                             | —                        |
| `single`   | Selects that node and deselects the previous one. Pressing the selected node keeps it selected.       | The selected row style   |
| `multiple` | Toggles that node. `Shift` + press selects the range from the last toggled node, among visible nodes. | A check box on every row |

- Branches and leaves are both selectable.
- Parents and children are independent: selecting a branch does not select
  what is under it (see TR1).
- Selection does not follow focus
  ([collection engine](../engines/collection.md#selection)).
- Disabled nodes cannot be selected or toggled open, and are skipped by
  the keyboard. Their children are not reachable while they are closed.

### Small screens and touch

- Rows are at least `--ui-hit-target` tall on coarse pointers, and the
  expander has its own hit area of that size.
- A long label wraps; the tree does not scroll sideways because of deep
  nesting until the indent would leave less than half the width for
  labels, at which point the tree's container scrolls.

### Server rendering

Rendered from `items` and `expanded`: open branches are open in the markup,
with no transition on hydration.

## Keyboard

Follows the ARIA Authoring Practices tree view pattern. The tree is one
tab stop with a roving focus; focus enters on the node focused last, else
the first selected node, else the first node. Navigation does not wrap
([collection engine](../engines/collection.md#navigation)).

| Key                                | Action                                                                                         |
| ---------------------------------- | ---------------------------------------------------------------------------------------------- |
| `ArrowDown`, `ArrowUp`             | Next or previous visible enabled node. Stops at the ends.                                      |
| `ArrowRight`                       | On a closed branch: opens it. On an open branch: moves to its first child. On a leaf: nothing. |
| `ArrowLeft`                        | On an open branch: closes it. On a child or a closed branch: moves to its parent.              |
| `Home`, `End`                      | First or last visible enabled node.                                                            |
| `PageDown`, `PageUp`               | Ten visible nodes down or up.                                                                  |
| `Enter`                            | `single`: selects the node. `multiple`: toggles it. `none`: toggles a branch.                  |
| `Space`                            | The same as `Enter`.                                                                           |
| `Shift+ArrowDown`, `Shift+ArrowUp` | `multiple` only: moves and toggles the node moved to.                                          |
| `Ctrl+A` / `Cmd+A`                 | `multiple` only: selects every visible enabled node; pressed again, deselects them.            |
| `*`                                | Opens every closed branch at the focused node's level.                                         |
| Printable characters               | Typeahead among visible nodes.                                                                 |
| `Tab`, `Shift+Tab`                 | Leaves the tree.                                                                               |

Deviation from the pattern: none in the keys above. The pattern's optional
`Shift+Click`-style keyboard range selection (`Shift+Space`,
`Ctrl+Shift+Home`) is not included.

## Accessibility

- The root has `role="tree"` and a name from `aria-label` or
  `aria-labelledby`; development warning without one. In `multiple` mode it
  has `aria-multiselectable="true"`.
- Every node has `role="treeitem"`, `aria-level`, `aria-setsize` and
  `aria-posinset`. Branches have `aria-expanded`. In the selecting modes
  every node has `aria-selected`. Disabled nodes have `aria-disabled`.
- A branch's children are in a `role="group"` inside it.
- **The expander is a real button in the accessibility tree.** It is named
  by its own text from config ("Expand" or "Collapse") followed by the
  node's label, through `aria-labelledby`, with no string concatenation.
  It is not a tab stop: with a keyboard, `ArrowRight` and `ArrowLeft` on
  the node do the same. It has to be exposed because in the selecting
  modes a row press selects, and a touch screen-reader user's activation
  gesture is a single press: without a reachable expander they could not
  open a branch at all.
- The check box is hidden from assistive technology; `aria-selected`
  carries the state.
- A node is named by its `label`, also when the `item` snippet renders
  other content in the row. What the snippet adds (a count, a badge) is
  still read as the row's content.
- A loading branch is not marked `aria-busy`: busy content is held back
  by some screen readers, and the loading text would never be heard.
  Instead the loading text is announced politely, with the branch's label,
  through the [announcer](../engines/announcer.md), and the loading row
  itself is hidden from assistive technology, since a tree group may only
  contain tree items.

## Forms

None. A tree is not a form control; its selection is `selected`, not
`value` ([conventions §3](../../conventions.md#value-and-state)).

## Styling hooks

**Attributes**: `data-ui` on every part. On the root: `data-size` (when
`size` is set). On a row: `data-active` for the focused node, plus the
ARIA states of its item. An item carries no `data-…` attributes of its
own: `aria-level` gives the depth, `aria-expanded` is present on branches
only, and `--ui-tree-level` gives the depth as a number for indentation.

**Recipe** (`recipes.tree`): `base`; `sizes.sm` / `md` / `lg`; and under
`parts`: `item`, `row`, `expander`, `indicator`, `icon`, `label`, `group`,
`loading`.

Rows draw on the shared [`item`](../foundations/recipes.md#shared-recipes)
recipe, so a tree row looks and reacts like a row in a menu or a listbox.

**Component tokens**: `--ui-tree-indent` (the indentation of one level).
The library sets `--ui-tree-level` on each item (its depth, from 0) for the
recipe to multiply.

## Configuration

- `defaults.Tree` — default props.
- Labels (`labels.tree`): `loading` ("Loading…"; announced with the
  branch's label), `expand` ("Expand") and `collapse` ("Collapse"), the
  expander's own text.
- Icons: `chevronRight` (the expander; rotated when open), `check`,
  `spinner`.

## Usage sketches

```svelte
<Tree aria-label="Folders" items={folders} bind:expanded bind:selected />
```

```svelte
<!-- Lazy branches -->
<Tree
  aria-label="Categories"
  items={categories}
  bind:expanded
  selectionMode="multiple"
  bind:selected={chosen}
  onexpandedchange={(keys, { item, expanded }) => {
    if (expanded && !item.children) loadChildren(item.value);
  }}
/>
```

```svelte
<!-- Custom rows, inline -->
<Tree aria-label="Files" items={files} selectionMode="none">
  {#snippet item({ item })}
    <FileIcon type={item.type} />
    {item.label}
    <Badge size="sm">{item.count}</Badge>
  {/snippet}
</Tree>
```

## Decisions

- **Driven by nested data, not item components.** A hierarchy is data;
  writing it as nested tags would mean a recursive snippet in every
  project. `TreeItem` is therefore a type, and its `value` is what
  `expanded` and `selected` refer to.
- **`expanded` and `selected`, not `value`.** A tree selects items of a
  collection ([conventions §3](../../conventions.md#value-and-state)).
- **`selectionMode`, not `multiple`.** Both are in the shared vocabulary
  ([conventions §3](../../conventions.md#value-and-state)): `multiple` is a
  boolean for controls that always select, such as `Listbox`;
  `selectionMode` is the enumeration for collections where "not at all" is
  one of the answers, as it is here.
- **`selected` is in selection order**, as the
  [collection engine](../engines/collection.md#selection) sets for a
  collection whose items are not all known at once: branches can load
  later, so item order is not always defined.
- **The expander is exposed to assistive technology.** Hiding it left
  touch screen-reader users with no way to open a branch in the selecting
  modes.
- **No `aria-busy` on a loading branch**, per the announcer's rule.
- **Loading is derived from the data.** A `loading` list beside `expanded`
  would be a second source of truth that can disagree with `items`.
- **Values are unique in the whole tree**, so `expanded` and `selected`
  are flat lists and a node can move without its state changing.
- **Parents and children select independently.** Cascading selection with
  a mixed state is a different model with its own questions (what does
  `selected` contain?); it is left out of 1.x.
- **Children of closed branches are not rendered.** A large tree costs
  only what is visible.
- **No drag and drop, no inline rename, no virtualization.** Out of scope
  for v1.

## Acceptance checklist

- [ ] Renders branches and leaves from `items`; children only while open.
- [ ] `bind:expanded` and `bind:selected` work both ways; the callbacks
      fire for user changes only, with the item.
- [ ] Every row of the key table behaves as written, in each selection
      mode; navigation does not wrap; disabled nodes are skipped.
- [ ] Roving focus: one tab stop; focus enters on the last focused, else
      first selected, else first node.
- [ ] Closing a branch that holds focus moves focus to the branch.
- [ ] Expander press toggles only; row press follows the selection-mode
      table; `Shift` + press selects a range in `multiple`.
- [ ] With VoiceOver on iOS and TalkBack, a branch can be opened and
      closed through its expander button, which is announced as "Expand"
      or "Collapse" with the node's label, in every selection mode.
- [ ] Lazy branch: opening fires `onexpandedchange`, shows the loading row
      and announces the loading text with the branch's label; new `items`
      with `children` replace it; removing
      the key from `expanded` closes it.
- [ ] Unknown keys in `expanded` and `selected` are kept.
- [ ] ARIA: roles, levels, set sizes, positions, expanded, selected,
      multiselectable, disabled; checked with a screen reader.
- [ ] The `item` snippet replaces icon and label only; works inline and as
      an attribute.
- [ ] Typeahead among visible nodes.
- [ ] Row and expander hit areas on a coarse pointer.
- [ ] Smooth with 500 visible nodes.
- [ ] Server-renders open branches and hydrates without warnings or
      animation.

## Open questions

| #   | Question                                                                                                 | Leaning                                                                                                       |
| --- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| TR1 | Should `multiple` mode offer cascading selection (a branch selects its descendants, with a mixed state)? | Not in 1.x. If added, as an opt-in prop, with `selected` holding leaves only.                                 |
| TR2 | Does a tree used for navigation need an activation callback or `href` on items?                          | Not in 1.x. Use `single` selection and react to `onselectedchange`; link trees belong to the layouts package. |
| TR3 | Should `selectionMode` default to `single` or `none`?                                                    | `single`. Most trees exist to pick a node.                                                                    |
