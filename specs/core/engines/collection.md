# Collection engine

Status: Approved · Tier 1.0 · Phase 4 · v0: new (`toSelectOptions` exists)

One implementation of "a list of items you move through and pick from".
`Select`, `MultiSelect`, `Combobox`, `Listbox`, `Menu`, `ContextMenu`,
`RadioGroup`, `CheckboxGroup`, `SegmentedControl`, `Tabs`, `Toolbar` and
`Tree` use it, so arrow keys, typeahead, disabled items and selection
behave the same in all of them.

Public from this engine: `toOptions` and the option types. The rest is
internal.

Built so far, in phase 2, for `CheckboxGroup` and `RadioGroup`: the option
types, `toOptions`, normalization, and movement over the enabled items of
a list. Everything else here is phase 4.

## Items

Every collection is a flat, ordered list of items, optionally in groups.

| Field      | Meaning                                                                                                            |
| ---------- | ------------------------------------------------------------------------------------------------------------------ |
| `key`      | A `Key`, unique in the collection. An option's `value`; an item component's `value`.                               |
| `text`     | Plain text used for typeahead and filtering. An option's `label`; an item component's text content or `textValue`. |
| `disabled` | Skipped by navigation; cannot be chosen.                                                                           |
| `group`    | The group it belongs to, if any.                                                                                   |

Two sources produce items:

- **Option data** ([option contract](../../conventions.md#9-the-option-contract)):
  the `options` prop of a chooser.
- **Item components** (`MenuItem`, `Tab`, `AccordionItem`): in the browser
  each registers itself with its parent, and the collection orders them by
  position in the document. Registration cannot produce correct server
  markup by itself (the parent has rendered before its children register),
  so a component whose server markup depends on its items says how it gets
  them in one render ([`Tabs`](../components/tabs.md) renders its children
  in several passes).
- **Nested data** (`Tree`): the `items` prop, flattened in display order
  with each node's depth and parent.

### Option types

`OptionValue`, `OptionItem` and `OptionGroup` are the
[option contract](../../conventions.md#9-the-option-contract). Beside
them:

```ts
/** Anything that can stand in a list of options. */
type OptionEntry =
  | OptionValue
  | OptionItem<OptionValue>
  | OptionGroup<OptionValue | OptionItem<OptionValue>>;

/** A list of options, for a variable that holds one. */
type Options<V extends OptionValue = string, O extends OptionItem<V> = OptionItem<V>> = readonly (
  | V
  | O
  | OptionGroup<V | O>
)[];

/** The type of a value, for options whose entries are of type `E`. */
type OptionValueOf<E>;

/** The type of an option, for options whose entries are of type `E`. */
type OptionOf<E>;
```

A component that takes options is generic over one type, `E`: the type of
an entry of its `options`, which is `readonly (E & OptionEntry)[]`. Its
value is `OptionValueOf<E>` and the option an `option` snippet or a
callback gets is `OptionOf<E>`, a bare value as `OptionItem`. Only
`options` decides `E`: a `value` or a callback written beside it is checked
against the options, never the other way around.

- Options written in the markup give `string` or `number`:
  `options={["S", "M", "L"]}` binds to a `string`.
- A list declared `as const`, or one with a type of its own, gives its
  union.

### `toOptions`

```ts
/** `Source` is what `value` is read from: a property that holds a value, or a function. */
interface OptionMap<T, Source> {
  value: Source;
  label: keyof T | ((item: T) => string);
  description?: keyof T | ((item: T) => string | undefined);
  icon?: (item: T) => IconSource | undefined;
  disabled?: keyof T | ((item: T) => boolean);
  keywords?: (item: T) => readonly string[];
}

/** An option made by `toOptions`. `V` is what `Source` gives. */
type RecordOption<T, V extends OptionValue> = OptionItem<V> & { item: T };

function toOptions<T, Source>(
  items: readonly T[] | null | undefined,
  map: OptionMap<T, Source>,
): RecordOption<T, V>[];

function toOptions<T, Source>(
  items: readonly T[] | null | undefined,
  map: OptionMap<T, Source> & { group: keyof T | ((item: T) => string | undefined) },
): (RecordOption<T, V> | OptionGroup<RecordOption<T, V>>)[];
```

- Each field is a property name or a function.
- `V` is read from `value`: the type of the property it names, or what the
  function returns. A property that does not hold a string or a number is
  a type error.
- The source record is kept on every option as `item`, so snippets and
  callbacks can reach it.
- With `group`, records that name the same group are gathered under it,
  groups in order of first appearance. A record that names none stays an
  option of its own, where it stood.
- A `label`, `description` or `group` read from a property becomes text
  only when it holds a string, a number, a bigint or a boolean. Anything
  else is left out, and for a label gives an empty one: an object would
  read "[object Object]".
- `null` and `undefined` give `[]`.

### Normalization

- A bare value becomes `{ value, label: String(value) }`.
- Duplicate keys: development warning; the first wins.
- A group with no options is not rendered.

## Navigation

One item is _active_: the one the keyboard is on. Where focus sits depends
on the pattern:

| Strategy          | Focus                                                           | Active item shown by                   | Used by                                                                                                       |
| ----------------- | --------------------------------------------------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| Active descendant | Stays on the trigger or input                                   | `aria-activedescendant`, `data-active` | Popups of `Select`, `MultiSelect`, `Combobox`                                                                 |
| Roving tab stop   | Moves to the active item; one tab stop for the whole collection | Real focus                             | `Menu`, `Listbox`, `RadioGroup`, `SegmentedControl`, `Tabs`, `Toolbar`, `Tree`, the time list of `TimePicker` |

`CheckboxGroup` uses the engine for its options and selection only: every
checkbox is its own tab stop and there is no arrow-key navigation, as with
native checkboxes.

Keys, relative to the collection's orientation:

| Key                   | Action                                         |
| --------------------- | ---------------------------------------------- |
| Next / previous arrow | Moves to the next or previous enabled item.    |
| `Home`, `End`         | First or last enabled item.                    |
| `PageDown`, `PageUp`  | Ten items forward or back, in scrolling lists. |
| Printable characters  | Typeahead.                                     |

- **Orientation.** Vertical collections use `ArrowDown`/`ArrowUp`;
  horizontal ones `ArrowRight`/`ArrowLeft`. A horizontal collection ignores
  the vertical arrows unless its spec assigns them a meaning.
- **At the ends.** Listbox-like popups stop. Menus and roving groups wrap.

  | Wraps                                                                      | Stops                                                  |
  | -------------------------------------------------------------------------- | ------------------------------------------------------ |
  | `Menu`, `ContextMenu`, `RadioGroup`, `SegmentedControl`, `Tabs`, `Toolbar` | `Select`, `MultiSelect`, `Combobox`, `Listbox`, `Tree` |

- **Disabled items** are skipped by arrows, `Home`, `End` and typeahead.
  They stay in the accessibility tree with `aria-disabled`.
- **Typeahead** applies to lists of text items: `Select` and `MultiSelect`
  (when not searching), `Menu`, `ContextMenu`, `Listbox`, `Tree` and the
  time list of `TimePicker`. It
  does not apply to `RadioGroup`, `SegmentedControl`, `Tabs` or `Toolbar`,
  whose patterns have none, nor to a `Combobox`, where typing edits the
  field. Typed characters build a search string that resets after
  half a second without typing. The first enabled item whose text starts
  with it, searching from the active item onward and wrapping, becomes
  active. Repeating a single character cycles through the items that start
  with it. Matching ignores case and diacritics. `Space` is part of the
  search string while one is being typed, and activates otherwise.
- **Pointer.** Moving the pointer over an item makes it active. A list
  scrolling under a resting pointer does not.
- **Scrolling.** The active item is kept in view with the smallest scroll
  that shows it.
- **When items change**, the active item is kept if its key still exists;
  otherwise the first enabled item becomes active.

## Selection

| Mode     | State             | Used by                                                                                                          |
| -------- | ----------------- | ---------------------------------------------------------------------------------------------------------------- |
| None     | —                 | `Menu` actions, `Toolbar`, `Tree`                                                                                |
| Single   | one key or `null` | `Select`, `Combobox`, `RadioGroup`, `SegmentedControl`, `Tabs`, `Listbox`, `Tree`, the time list of `TimePicker` |
| Multiple | a list of keys    | `MultiSelect`, `CheckboxGroup`, `Listbox`, `Tree`                                                                |

In multiple mode the list is in the order the user selected where the
selection is shown as a sequence (`MultiSelect`'s tags) or where not every
item is known at once (`Tree`, whose branches can load later), and in item
order where a complete list is shown in place (`CheckboxGroup`,
`Listbox`). Each spec states which.

- **Selection follows focus** in `RadioGroup`, `SegmentedControl` and, by
  default, `Tabs`: arrowing selects. Everywhere else moving and choosing
  are separate steps.
- Choosing a disabled item does nothing.
- In multiple mode, choosing a selected item deselects it.
- Whether a single selection can be undone by choosing it again is the
  component's decision (`clearable`).

## Filtering

For collections that narrow by a query (`Select` with `searchable`,
`MultiSelect`, `Combobox`):

- The default filter keeps an item when every whitespace-separated word of
  the query occurs somewhere in its `text` or `keywords`, ignoring case and
  diacritics.
- Order is not changed by filtering.
- Groups left with no items are hidden.
- `filter` replaces the default with `(option, query) => boolean`;
  `filter={false}` turns local filtering off for server-side search.
- After the query changes, the first enabled item is active. The exception
  is a `Combobox` that accepts free text: no item is active until the user
  arrows into the list, so `Enter` keeps what was typed.
- The number of results is announced politely through the
  [announcer](announcer.md), debounced so that typing does not produce a
  stream of announcements.
- The default row rendering marks the parts of a label that matched the
  query. In 1.0 the engine does this itself; the public
  [`Highlight`](../components/highlight.md) component (tier 1.x) exposes
  the same matcher for a project's own text.

## Rows

Items in popups and lists share one row layout, the
[`item` recipe](../foundations/recipes.md#shared-recipes):

| Slot        | Holds                                                       |
| ----------- | ----------------------------------------------------------- |
| Indicator   | The check mark, radio dot or checkbox of a selectable item. |
| Icon        | The item's `icon`.                                          |
| Label       | The item's text.                                            |
| Description | A second, muted line.                                       |
| Trailing    | A keyboard shortcut, a submenu chevron, a count.            |

- Minimum height is `--ui-item-height`; at least `--ui-hit-target` on
  coarse pointers.
- States: `data-active` for the keyboard highlight, `aria-selected` or
  `aria-checked` for selection, `aria-disabled` for disabled.
- The active style and the selected style are different and can combine.
- Special rows: an empty message, a loading row, and group labels. None of
  them is an item; navigation skips them.

## Performance

A collection of 500 items must open, filter and navigate without visible
delay. Virtualization is out of scope for v1
([core non-goals](../README.md#scope)); beyond that size, filter on the
server.

## Decisions

- **One engine for options and item components.** A menu and a select
  differ in what choosing does, not in how you move through them.
- **Two focus strategies, chosen per pattern.** They are the two the ARIA
  practices define; each component uses the one its pattern specifies.
- **Wrapping follows the ARIA practices' pattern for each widget** instead
  of one global rule, because users meet these widgets elsewhere too.
- **Word-based filtering.** "new york" should find "York, New". A plain
  substring match does not.
- **`toOptions` keeps the source record.** v0's `toSelectOptions` dropped
  it, so a custom row could not show anything beyond the label.

Corrections made while building the phase 2 part (D30):

- **A component is generic over the entry of `options`, not over a value
  type and an option type.** The spec had two parameters, `V` and `O`,
  with `options` as `(V | O | OptionGroup<V | O>)[]`. A parameter that is
  held to `string | number` keeps the literal type of an option written in
  the markup, so `options={["Mon", "Tue"]}` asked for a value of
  `"Mon" | "Tue"` and could not be bound to a `string`; and with two
  parameters in one union each is given every entry. One parameter without
  a constraint, read from `options` alone, gives `string` for options
  written in place and the union for a list declared `as const`.
  `OptionValueOf` and `OptionOf` take a value and an option out of it.
- **`toOptions` says by its return type whether there are groups.** One
  signature returned "options or groups", which no `options` prop could
  take without a cast. Without `group` the result is options; with it,
  options and groups.
- **A record that names no group stays an option of its own.** The spec
  said the result with `group` is groups; a list where only some records
  have a group is common.
- **Only text becomes text.** The first build turned whatever a property
  held into a string.

## Acceptance checklist

- [ ] Every component listed at the top uses this engine for navigation
      and selection.
- [ ] Arrows, `Home`, `End`, `PageUp`, `PageDown` behave as specified in
      both orientations and both focus strategies.
- [ ] Wrap and stop behavior matches the table.
- [ ] Disabled items are skipped by keys and typeahead and stay in the
      accessibility tree.
- [ ] Typeahead: multi-character search, half-second reset, single
      character cycling, case and diacritics ignored.
- [ ] Pointer movement activates; scrolling under a resting pointer does
      not.
- [ ] The active item stays in view; it survives item changes when its key
      survives.
- [ ] Default filter: word-based, case and diacritics ignored, keywords
      matched, empty groups hidden, result count announced.
- [ ] `toOptions` with property names and functions, with grouping, and
      with `null`.
- [ ] 500 items open, filter and navigate smoothly on a mid-range phone.

## Open questions

| #   | Question                                                                              | Leaning                                                                            |
| --- | ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| CO1 | Should filtering rank results (prefix matches first) instead of keeping source order? | Keep source order in 1.0. Ranking surprises users whose lists are already ordered. |
