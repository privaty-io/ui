# Highlight

Status: Approved · Tier 1.x · Phase 6 · v0: new

## Purpose

Marks the parts of a text that match a search: the typed letters in a
list of results, the query in a table cell. It is what the choosers use to
mark matches in their options, exported for results rendered elsewhere.

Use something else when:

| Need                                       | Use                                                          |
| ------------------------------------------ | ------------------------------------------------------------ |
| Emphasis that is not a search match        | `<strong>`, `<em>`                                           |
| A status                                   | [`Badge`](./badge.md)                                        |
| Highlighting inside rich or formatted text | The project's own rendering; this component takes plain text |

## Anatomy

| Part | `data-ui`        | Element  | Notes                               |
| ---- | ---------------- | -------- | ----------------------------------- |
| Root | `highlight`      | `<span>` | The target element. Holds the text. |
| Mark | `highlight.mark` | `<mark>` | One per matching stretch.           |

## API

### Types

```ts
/** A stretch of the text: start index (inclusive) and end index (exclusive). */
type HighlightRange = readonly [start: number, end: number];
```

### Props

Rest props go to the root. The props type extends
`HTMLAttributes<HTMLSpanElement>`.

| Prop      | Type                        | Default  | Notes                                                                 |
| --------- | --------------------------- | -------- | --------------------------------------------------------------------- |
| `text`    | `string`                    | required | The text to show.                                                     |
| `query`   | `string`                    | `""`     | What to mark. Empty marks nothing.                                    |
| `ranges`  | `readonly HighlightRange[]` | —        | Stretches to mark, already computed. When given, `query` is not used. |
| `class`   | `ClassValue`                | —        | Root.                                                                 |
| `classes` | parts: `mark`               | —        |                                                                       |
| `ref`     | `HTMLSpanElement \| null`   | `null`   | Bindable.                                                             |

### Snippets

None. The content is `text`.

### Callbacks

None.

### Exported methods

None.

## Behavior

Matching follows the same rules as the default filter of the
[collection engine](../engines/collection.md#filtering), so what a list
keeps and what it marks always agree:

- The query is split into words at whitespace. Every occurrence of every
  word is marked, anywhere in the text, not only at the start of a word.
- Case and diacritics are ignored: `"jose"` marks `José`.
- The query is plain text. Characters that mean something in a pattern
  (`.`, `*`, `(`) match themselves.
- Overlapping and touching matches are merged into one mark.
- The text is shown exactly as given: marking never changes a character,
  its case or its accents.
- Characters are never split: a match covers whole characters as a user
  sees them, including letters with combining marks.
- An empty query, or a query with no match, renders the plain text with no
  marks.
- With `ranges`, exactly those stretches are marked, after merging and
  clamping to the text; out-of-order ranges are sorted.
- Inline: the root flows with the surrounding text, wraps normally and can
  sit inside a [`Truncate`](./truncate.md).
- The same `text` and `query` give the same markup on server and client.

## Keyboard

None.

## Accessibility

- The text is read as one piece; `<mark>` does not interrupt it. Most
  screen readers do not announce marks, and the component adds nothing to
  change that: highlighting is a visual aid, and the result itself is
  what the user searched for.
- A mark is told apart by more than color: it has a background and a
  heavier font weight.
- The marked text meets 4.5:1 against the mark's background.
- In forced-colors mode marks use the system's mark colors.

## Forms

None.

## Styling hooks

**Attributes on the root**: `data-ui="highlight"`, `data-matched` (at
least one mark).

**Recipe** (`recipes.highlight`): `base`; `parts.mark`.

**Component tokens**: `--ui-highlight-mark` (the mark's background;
defaults to `--ui-accent-soft`), `--ui-highlight-on-mark` (its text;
defaults to `--ui-on-accent-soft`).

## Configuration

- `defaults.Highlight` — default props.
- Labels: none. Icons: none.

## Usage sketches

```svelte
<Highlight text={customer.name} query={search} />

<!-- In a custom option row -->
<Select label="Customer" options={customers} bind:value searchable>
  {#snippet option({ option, query })}
    <Highlight text={option.label} {query} />
    <span class="text-ui-muted">{option.item.city}</span>
  {/snippet}
</Select>

<!-- Clipped, with the match still marked -->
<Truncate><Highlight text={row.description} query={search} /></Truncate>
```

## Decisions

- **`text` is a prop, not `children`.** The component has to split the
  text, which it cannot do with a snippet's rendered output. This is the
  one place where the main content is not `children`, and there is no
  `children` prop with another meaning.
- **Same matching as the filter.** A list that keeps "York, New" for the
  query "new york" must mark both words, or the highlight looks broken.
- **`ranges` as an alternative input**, so the collection engine (and
  server-side search that returns offsets) can pass matches it already
  found instead of matching twice.
- **A real `<mark>`.** It is the element for this, and it carries its own
  forced-colors behavior.
- **Plain text only.** Marking inside arbitrary markup means walking and
  rewriting someone else's DOM.
- **No announcements.** Reading "highlighted" around every match makes
  results harder to listen to, not easier.

## Acceptance checklist

- [ ] Every occurrence of every query word is marked; case and diacritics
      are ignored; the shown text is unchanged.
- [ ] Pattern characters in the query match literally.
- [ ] Overlapping and adjacent matches produce one mark.
- [ ] Combining marks and multi-unit characters are never split.
- [ ] An empty query and a query without matches render no `<mark>`.
- [ ] `ranges` marks exactly the given stretches and wins over `query`.
- [ ] The marks agree with the collection engine's default filter for the
      same query, in a `Select` and a `Combobox`.
- [ ] Works inside `Truncate` and wraps as normal text.
- [ ] Contrast of marked text; system mark colors in forced-colors mode.
- [ ] Identical markup on server and client.

## Open questions

| #   | Question                                                                                     | Leaning                                                                                                     |
| --- | -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| HL1 | Should the matching function be exported too (text and query in, ranges out)?                | Yes, once a second consumer needs ranges without rendering. It already exists inside the collection engine. |
| HL2 | Should `query` accept a list of terms, for searches that are not whitespace-separated words? | Not in 1.x. `ranges` covers it.                                                                             |
