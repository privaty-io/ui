# Collection engine

Status: Built (2026-12-03) · Tier 1.0 · Phase 4 · v0: new (`toSelectOptions` exists)

One implementation of "a list of items you move through and pick from".
`Select`, `MultiSelect`, `Combobox`, `Listbox`, `Menu`, `ContextMenu`,
`RadioGroup`, `CheckboxGroup`, `SegmentedControl`, `Tabs`, `Toolbar` and
`Tree` use it, so arrow keys, typeahead, disabled items and selection
behave the same in all of them.

Public from this engine: `toOptions` and the option types. The rest is
internal.

Built in two phases: the option types, `toOptions`, normalization and
movement over the enabled items of a list in phase 2, for `CheckboxGroup`
and `RadioGroup`, and everything else in phase 4. `Listbox`, `ContextMenu`,
`Toolbar` and `Tree` are built on it in phase 6, and the time list of
`TimePicker` in phase 5.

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

Corrections made while building the phase 4 part, with `Select` (D30):

- **Typing ahead takes a space as part of what is typed** while a search is
  under way, so "new y" finds "New York". `Space` chooses only when nothing
  was typed in the last half second.
- **Matches that touch or overlap are marked as one.** "ana nan" marks
  "anana" in "Banana", and not three pieces of it.
- **A filter of the consumer's own takes the option as it was given** and
  the query as it was typed. `filter={false}` and an empty query leave the
  collection as it is, the same object.
- **The first match is the active row until a key has moved it.** That is
  what `Tab` in a search field goes by: a row the list made active was
  never looked at.
- **The count of matches is announced half a second after the last
  change**, and not while options are loading.
- **A row is activated by a pointer that moves**, a mouse or a pen. A
  finger activates nothing, and neither does a pointer that rests while
  the list scrolls under it.
- **The row a key went to is marked on the list** (`data-keyboard`), and
  shows a focus ring. The row under a pointer has the fill alone.
- **A list that has no focus of its own never takes it for a press.** The
  keyboard stays where it is, on a trigger or in a search field, with the
  active row named by `aria-activedescendant`.
- **One popup for every chooser.** The surface in both presentations, the
  search field, the list, the loading and empty rows and the footer are
  built once (`Chooser` and its popup), for `Select`, `MultiSelect` and
  `Combobox`.

Corrections made while building `Combobox` (D30):

- **The popup takes whatever fills it** (`PopupSource`): its layer, its
  list, what the search field writes to and the keys of the search field
  and the list. `Select` and `MultiSelect` hand it their `Chooser`;
  `Combobox` hands it a state of its own, because its trigger is typed
  into and its text is settled, which no other chooser does.
- **A list that narrowed can be left with no active row.** With `freeText`
  and in an emptied field `Enter` has to mean the text, so nothing is
  made active until an arrow key goes to a row.
- **The empty message can be left out** (`quiet`), for a list of
  suggestions that has none.
- **The popup's search field can be named by an element**
  (`aria-labelledby`) and can be given its clear button: whether it is
  there, what it is called and what it does. In a `Combobox` it clears the
  value as well as the text.
- **Marking goes by what the list is narrowed by**, which is not always
  the text of the field: a `Combobox` that was opened in full holds the
  label of its value.

Corrections made while building `Menu` (D30):

- **A roving list finds its items in the page.** The rows of a menu are
  components the consumer writes, in groups and conditions of their own,
  so they are not registered: they are the elements with an item role
  whose nearest list is this one, in document order, read when a key
  needs them. Items that come and go are in their place by themselves.
- **The step is one function for every roving list** (`rovingIndex` in
  `collection/roving.ts`): the arrows of one orientation, `Home` and
  `End`, wrapping or not, mirrored where text runs from right to left,
  skipping what is disabled. It works on anything that says whether it is
  disabled, so it is tested in Node.

Corrections made while building `SegmentedControl` and `Tabs` (D30):

- **The mark of the chosen item** (`collection/indicator.ts`) is shared by
  the two: `placeIndicator` writes where the chosen item stands on the
  mark, `overflowsAlong` says whether the items fit their box, and
  `revealAlong` scrolls the box, and nothing else, to an item. All three
  work along either axis. `revealAlong` is exported from the main entry
  (2026-12-08), for a sibling's row that keeps an item in view: the
  navigation list of the layouts.
- **`Tab` does not register in the browser and order by position.** Its
  `Tabs` renders the children in passes, and the pass that collects the
  tabs is what a server and a browser both go by. Only the order of tabs
  that came later is read from the page.
- **`SegmentedControl` takes its items from `options`**, like a chooser,
  and steps through them with `rovingIndex`.

## Acceptance checklist

- [ ] Every component listed at the top uses this engine for navigation
      and selection. The eight that are built do (`Select`, `MultiSelect`,
      `Combobox`, `Menu`, `RadioGroup`, `CheckboxGroup`, `SegmentedControl`,
      `Tabs`). `Listbox`, `ContextMenu`, `Toolbar` and `Tree` are phase 6.
- [x] Arrows, `Home`, `End`, `PageUp`, `PageDown` behave as specified in
      both orientations and both focus strategies. No built component has
      a horizontal list with an active descendant.
- [x] Wrap and stop behavior matches the table.
- [x] Disabled items are skipped by keys and typeahead and stay in the
      accessibility tree.
- [x] Typeahead: multi-character search, half-second reset, single
      character cycling, case and diacritics ignored.
- [x] Pointer movement activates; scrolling under a resting pointer does
      not.
- [x] The active item stays in view; it survives item changes when its key
      survives.
- [x] Default filter: word-based, case and diacritics ignored, keywords
      matched, empty groups hidden, result count announced.
- [x] `toOptions` with property names and functions, with grouping, and
      with `null`.
- [ ] 500 items open, filter and navigate smoothly on a mid-range phone.
      Measured in the desktop engines only, with `Select`.

## Open questions

| #   | Question                                                                              | Leaning                                                                            |
| --- | ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| CO1 | Should filtering rank results (prefix matches first) instead of keeping source order? | Keep source order in 1.0. Ranking surprises users whose lists are already ordered. |
