# Pagination

Status: Built (2026-12-04) · Tier 1.0 · Phase 6 · v0: new

## Purpose

Move between pages of a long result set: previous, next, and direct jumps
to nearby pages. Optionally lets the user choose how many rows a page
holds.

It is a general component. A table places one under itself; a card grid
or a search result list uses the same thing.

Use something else when:

| Need                                | Use                        |
| ----------------------------------- | -------------------------- |
| Loading more into the same list     | A "Load more" `Button`     |
| Steps of a process                  | `Stepper`                  |
| Switching between a few named views | `Tabs`, `SegmentedControl` |

## Anatomy

| Part      | `data-ui`              | Element             | Notes                                                                                 |
| --------- | ---------------------- | ------------------- | ------------------------------------------------------------------------------------- |
| Root      | `pagination`           | `<nav>`             | The target element.                                                                   |
| Page size | `pagination.page-size` | `<div>`             | Only when `pageSizeOptions` is given. Holds the [`Select`](./select.md).              |
| List      | `pagination.list`      | `<ul>`              | Holds the controls below, one per `<li>`.                                             |
| First     | `pagination.first`     | `<button>` or `<a>` | Only with `firstLast`.                                                                |
| Previous  | `pagination.previous`  | `<button>` or `<a>` | Always.                                                                               |
| Item      | `pagination.item`      | `<button>` or `<a>` | One per page number shown.                                                            |
| Ellipsis  | `pagination.ellipsis`  | `<span>`            | Stands in for skipped pages. Not interactive.                                         |
| Next      | `pagination.next`      | `<button>` or `<a>` | Always.                                                                               |
| Last      | `pagination.last`      | `<button>` or `<a>` | Only with `firstLast`.                                                                |
| Status    | `pagination.status`    | `<span>`            | "Page 3 of 12". Visible in the compact form; otherwise for assistive technology only. |

Controls are `<a>` elements when `href` is given, `<button>` elements
otherwise.

## API

### Types

None.

### Props

Rest props go to the `<nav>`.

| Prop              | Type                                                                                         | Default      | Notes                                                                                                                 |
| ----------------- | -------------------------------------------------------------------------------------------- | ------------ | --------------------------------------------------------------------------------------------------------------------- |
| `page`            | `number`                                                                                     | `1`          | Bindable. The current page, counted from 1.                                                                           |
| `pageCount`       | `number`                                                                                     | —            | The number of pages. Give this, or `total`.                                                                           |
| `total`           | `number`                                                                                     | —            | The number of rows. The page count is then `total` divided by `pageSize`, rounded up.                                 |
| `pageSize`        | `number`                                                                                     | `25`         | Bindable. Rows per page. Used with `total`, and by the page-size select.                                              |
| `pageSizeOptions` | `readonly number[]`                                                                          | —            | Shows a select for the page size with these choices.                                                                  |
| `siblings`        | `number`                                                                                     | `1`          | Page numbers shown on each side of the current page.                                                                  |
| `boundaries`      | `number`                                                                                     | `1`          | Page numbers always shown at the start and at the end.                                                                |
| `firstLast`       | `boolean`                                                                                    | `false`      | Adds first-page and last-page controls.                                                                               |
| `href`            | `(page: number) => string`                                                                   | —            | Renders every control as a link to that page. See [Links](#links).                                                    |
| `disabled`        | `boolean`                                                                                    | `false`      | Makes every control unavailable, for example while a page is loading. They stay focusable; see [Controls](#controls). |
| `size`            | `Size`                                                                                       | from density | Same height as a button of that size.                                                                                 |
| `class`           | `ClassValue`                                                                                 | —            | Root.                                                                                                                 |
| `classes`         | parts: `pageSize`, `list`, `first`, `previous`, `item`, `ellipsis`, `next`, `last`, `status` | —            |                                                                                                                       |
| `ref`             | `HTMLElement \| null`                                                                        | `null`       | Bindable. The `<nav>`.                                                                                                |

`page` and `pageSize` accept `undefined`, which is read as the value in
the Default column, so `let page = $state()` can be bound. Neither prop
has a declared fallback: binding `undefined` to a prop that has one is an
error in Svelte.

### Snippets

None.

### Callbacks

| Callback           | Arguments        | Notes                                                                                 |
| ------------------ | ---------------- | ------------------------------------------------------------------------------------- |
| `onpagechange`     | `(page, {})`     | User-caused changes only. Not fired in link mode.                                     |
| `onpagesizechange` | `(pageSize, {})` | User-caused changes only. Followed by `onpagechange` when the page moved as a result. |

### Exported methods

None.

## Behavior

### Which pages are shown

- Always: the first `boundaries` pages, the last `boundaries` pages, and
  the current page with `siblings` pages on each side.
- A run of skipped pages is shown as an ellipsis. A gap of exactly one
  page shows that page instead: an ellipsis never hides a single number.
- **The number of slots is constant** for a given page count:
  `2 × boundaries + 2 × siblings + 3`. Near either end, extra numbers fill
  the slots an ellipsis would have used, so the controls do not shift under
  the pointer while paging.
- When there are no more pages than slots, every page is shown and there
  are no ellipses.

For 20 pages with the defaults: `1 2 3 4 5 … 20`, `1 … 9 10 11 … 20`,
`1 … 16 17 18 19 20`.

### Controls

- Pressing a page number sets `page` to it. Pressing previous, next, first
  or last moves accordingly.
- The current page is marked and does nothing when pressed.
- On the first page, previous and first are unavailable; on the last,
  next and last. Unavailable controls are dimmed and announced as
  disabled, but stay focusable, so focus is not thrown out of the
  component when the user pages to an end with the keyboard.
- After a press, focus stays on the control that was pressed; after a
  press on a page number, focus follows that number to its new position.
- `disabled` makes every control unavailable in the same way: marked
  `aria-disabled`, dimmed, ignoring activation, and still focusable. It is
  not the native `disabled` attribute, because the usual reason to set it
  is a page that is loading, and native `disabled` would take focus away
  from the control the user has just pressed.

### Edge cases

- **One page or none** (`pageCount` of 0 or 1): page 1 is shown as
  current, with previous and next unavailable. The component keeps its
  place in the layout; hide it with an `{#if}` if it should disappear.
- **`page` out of range** (a filter shrank the result): the nearest valid
  page is shown as current. The prop is not rewritten; correcting it is
  the consumer's decision.
- **Neither `pageCount` nor `total`**: development warning; treated as one
  page.
- Non-integer and negative input is rounded and clamped for display.

### Page size

With `pageSizeOptions`, a compact [`Select`](./select.md) precedes the
list, labelled from config ("Rows per page"), not clearable, with the
options as given.

- Choosing a size writes `pageSize` and fires `onpagesizechange`.
- The page is then adjusted so the first row of the page the user was on
  is still on screen: `page` becomes
  `floor((page − 1) × oldSize / newSize) + 1`, and `onpagechange` fires if
  that changed it.
- A `pageSize` that is not among `pageSizeOptions` is added to the
  options the select is given, in numeric order, so the select can show
  it. A `Select` shows its empty state for a value that matches no option
  ([`Select`](./select.md#the-trigger)), which would be wrong here.

### Links

With `href`, the controls are real links: `href(page)` gives each one its
address.

- The browser (or the framework's router) performs the navigation. The
  component does not intercept it, does not write `page`, and does not
  fire `onpagechange`. The URL is the state, and the consumer derives
  `page` from it.
- Opening a page in a new tab, copying a page's address and crawling all
  work.
- Unavailable controls and the current page are rendered without an
  `href`. An anchor without `href` has no role and cannot take focus, so
  such a control gets `role="link"`, `aria-disabled="true"` and
  `tabindex="0"`, as a disabled [`Link`](./link.md) does. It is announced
  as an unavailable link and keeps its place in the tab order.
- The page-size select still writes `pageSize`; reflecting it in the URL
  is done in `onpagesizechange`.

### Narrow containers

The layout follows the width of the component's own container, not the
viewport. It is measured: the component tries its forms on, widest
first, and keeps the first whose controls fit the row. It measures again
when its width changes, when what stands in the row changes, and when a
font arrives. Until it has measured, on a server and before hydration,
it is in the full form and the row may wrap, so nothing reaches out of a
narrow box in the meantime.

| Width available       | Shows                                                               |
| --------------------- | ------------------------------------------------------------------- |
| Enough for every slot | The full form.                                                      |
| Less                  | The compact form: previous, the status text ("Page 3 of 12"), next. |

- The page-size select stays in both forms and wraps onto its own line
  when there is no room beside the controls.
- First and last controls, when enabled, are kept in the compact form if
  they fit and dropped otherwise.

### Touch

Every control has a hit area of at least 44 by 44 px on coarse pointers.

## Keyboard

| Key                | Action                                                   |
| ------------------ | -------------------------------------------------------- |
| `Tab`, `Shift+Tab` | Moves through the controls in order. Each is a tab stop. |
| `Enter`            | Activates the focused control.                           |
| `Space`            | Activates the focused control when it is a button.       |

There is no arrow-key navigation: these are a short row of ordinary
buttons or links, and the arrow keys stay free for scrolling. The
page-size select has the keys of [`Select`](./select.md#keyboard).

## Accessibility

- There is no ARIA pattern for pagination; this follows the common
  practice of a navigation landmark holding a list.
- The root is a `<nav>` named from config ("Pagination"). Pass
  `aria-label` to tell several on one page apart ("Orders pagination").
- Page controls are named "Page 3" from config, not just "3". The current
  one has `aria-current="page"`.
- Previous, next, first and last show an icon and take their names from
  config.
- Unavailable controls have `aria-disabled="true"` and stay focusable, in
  button mode and in link mode, and so does every control while the
  `disabled` prop is set.
- Ellipses are hidden from assistive technology.
- After a page change, the status text ("Page 3 of 12") is announced
  politely through the [announcer](../engines/announcer.md). The status
  element itself is not a live region, and nothing is announced on first
  render.
- Loading the new page's content, and moving focus to it if that is
  wanted, is the consumer's job; the component cannot know where the
  content is.

## Forms

None. `page` and `pageSize` are view state, not form fields. To send them
with a form, add hidden inputs.

## Styling hooks

**Attributes**: `data-ui` on every part as listed under Anatomy. On the
root: `data-size` when set, `data-layout` (`full` / `compact`) once it has
been measured, and `data-trimmed` while the compact form has no room for
first and last. On each `<li>`: `data-slot` (`end`, `step`, `page`, `gap`,
`status`), which the recipe hides and shows by. On controls:
`aria-current`, `aria-disabled`, and `data-page` on a number.

**Recipe** (`recipes.pagination`): `base`; `sizes.sm` / `md` / `lg`;
`parts.pageSize`, `list`, `first`, `previous`, `item`, `ellipsis`, `next`,
`last`, `status`.

Shared recipes: `pressable` for the controls. Controls take their height
and padding from the control-size tokens, so they line up with buttons.
Interaction styles must work on both `<button>` and `<a>`.

**Component tokens**: `--ui-pagination-gap`.

## Configuration

- `defaults.Pagination` — default props.
- Labels: `labels.pagination.label` ("Pagination"), `previous` ("Previous
  page"), `next` ("Next page"), `first` ("First page"), `last` ("Last
  page"), `page` (`(page) => "Page " + page`), `status`
  (`(page, pageCount) => "Page " + page + " of " + pageCount`), `pageSize`
  ("Rows per page").
- Icons: `chevronLeft`, `chevronRight`, `chevronsLeft`, `chevronsRight`,
  `more` (the ellipsis).
- Displayed numbers are formatted with the configured locale.

## Usage sketches

```svelte
<!-- Known page count -->
<Pagination bind:page pageCount={12} />

<!-- From a row total, with a page-size choice -->
<Pagination
  bind:page
  bind:pageSize
  total={orders.total}
  pageSizeOptions={[25, 50, 100]}
  firstLast
/>

<!-- Pages are URLs -->
<Pagination
  page={Number(page.url.searchParams.get("page") ?? 1)}
  pageCount={data.pageCount}
  href={(page) => `?page=${page}`}
/>

<!-- Fetch on change -->
<Pagination bind:page pageCount={data.pageCount} disabled={loading} onpagechange={load} />
```

## Decisions

- **`page` and `pageSize` are bindables outside the shared vocabulary.**
  `value` would hide what the number means, and there are two of them.
  They follow the vocabulary's rules all the same: bindable, with
  `onpagechange` and `onpagesizechange` as their callbacks, fired for user
  changes only.
- **Pages count from 1**, because that is what is shown and what goes in
  URLs. Converting to an offset is one subtraction in the consumer.
- **`pageCount` or `total`.** An API that returns a page count uses the
  first; one that returns a row total uses the second and lets the
  component divide.
- **A constant number of slots.** Controls that move as you page make
  "press next repeatedly" impossible with a pointer.
- **Unavailable controls stay focusable, including under `disabled`.**
  Removing the previous or next control from the tab order at the moment
  it was used would drop keyboard focus on the page body, and so would
  natively disabling every control while a page loads. This is a recorded
  exception to the conventions' `disabled` ("not focusable"): the prop
  here means "the pager cannot be used right now", and it is set and
  cleared around something the user just did.
- **Link mode hands navigation to the browser.** Writing `page` as well
  would give two sources of truth for one number.
- **Out-of-range `page` is displayed clamped, not rewritten.** The
  component renders from the prop and does not change consumer state on
  its own ([conventions §4](../../conventions.md#4-state-and-bindings)).
- **Changing the page size keeps the user's place** instead of jumping to
  page 1.
- **The compact form follows the container**
  ([conventions §11](../../conventions.md#11-responsive-and-touch)), so a
  pagination in a narrow tile is compact on a wide screen too.
- **Not built on the collection engine.** It is a row of buttons or
  links, each its own tab stop, with no active item and no selection.
- **`siblings`, `boundaries` and `firstLast`** are new props, named after
  what they add.
- **No row summary.** "26–50 of 312" is about rows, not pages. The tables
  package renders it next to its pagination; this component stays a set of
  page controls. This settles what was open question PG1.

Corrections made while building (D30):

- **The form is chosen by a measure, not by a container query (PG4).** A
  container query compares the container with a fixed length, and the width
  the full form needs is not one: it follows the number of slots, the digits
  of the numbers, `firstLast`, the size, the density and the font. The
  component tries the forms on and keeps the first that fits. Until then the
  row may wrap, so server markup in a narrow box overflows nothing; the switch
  to the compact form happens once, after hydration.
- **The root may shrink.** As an item of a grid or a flex box a `<nav>` is as
  wide as its row at the least, and would never be short of room. The root
  says `min-w-0 max-w-full`. The check against the playground found this, and
  the test page is a grid for it.
- **`data-trimmed` and `data-slot`.** The compact form without first and last
  is its own state on the root, and each `<li>` says what kind of slot it is;
  the recipe goes by both.
- **The page-size part is a `<div>` around the `Select`,** which has a root of
  its own. While `disabled`, the select is `readonly`: it keeps its place in
  the tab order and its focus, like the controls beside it.
- **With `href`, a new page size writes no `page`.** The address says which
  page it is, and is the consumer's to change, in `onpagesizechange`. Without
  `href` the page moves to keep the first row on screen, and `onpagechange`
  follows.
- **`pageSize` and `pageCount` are read as whole numbers of at least one,**
  and a page as a whole number within the count. Anything else (`NaN`, a
  fraction, a negative) is read as the nearest that is.
- **Numbers are written as the locale writes them,** in the controls, in their
  names and in the status, and the labels are handed them as text: `page:
  (page: string) => string`, `status: (page: string, pageCount: string) =>
  string`.
- **A slot keeps its element, and the number in it changes.** The numbers
  are keyed by their place in the row, not by their page. Keyed by page,
  the element of the page that was current moved a slot on while its fill
  was still fading, and the mark was seen there first and then at the new
  number: a jump, found on the playground and measured frame by frame. In
  the middle of the range the current page now stays in one element.
- **Focus follows a pressed number after the page has been written,** and
  only if the press had the focus: the number may stand in another slot
  once it is the current one. The ring shows if the press was a key.
- **Verified against the playground** in Chromium, Firefox and WebKit:
  hydration, a pointer that pages on without moving, the keyboard, links
  followed by the router and opened in a new tab, a box dragged narrow and
  wide again, 390 px, and `disabled` around a load. Forced colors, a coarse
  pointer and the second density are Chromium's.

## Acceptance checklist

- [x] `bind:page` works both ways; `onpagechange` fires for user changes
      only.
- [x] `pageCount` and `total` with `pageSize` give the same result for
      equivalent input.
- [x] The visible pages match the rules for `siblings` and `boundaries`,
      including the single-page gap and the constant slot count, at the
      start, middle and end.
- [x] Previous and first are unavailable on page 1, next and last on the
      last page; they stay focusable and are announced as disabled.
- [x] Focus stays on the pressed control, and follows a pressed page
      number.
- [x] `disabled` makes every control unavailable (`aria-disabled`, no
      activation) without moving focus off the pressed control.
- [x] Link mode: an unavailable control and the current page have no
      `href`, are announced as unavailable links and are focusable.
- [x] A `pageSize` outside `pageSizeOptions` is shown in the select.
- [x] Zero pages, one page and an out-of-range `page` render as
      specified, without writing the prop.
- [x] Page-size select: writes `pageSize`, keeps the first visible row on
      screen, fires both callbacks in order.
- [x] `href`: every control is a link with the right address; a plain
      click navigates without the component writing `page`; new-tab and
      modifier clicks work; unavailable and current controls have no
      `href`.
- [x] Narrow container: compact form with the status text; the full form
      returns when there is room; driven by container width.
- [ ] The landmark, control names, `aria-current` and the live status match
      the Accessibility section, checked with a screen reader in each
      supported browser.
      Tested: the landmark and its name, the name of every control,
      `aria-current`, `aria-disabled`, the hidden gaps, and that the status
      goes to the announcer when the page changes and not on first render.
      Heard on GitHub's runners on 2026-12-05, under VoiceOver with WebKit and
      NVDA with Chromium and with Firefox: "Previous page, button,
      unavailable" ("dimmed" from VoiceOver), "Page 1, button, current page",
      and "Page 2 of 20" after a press. The landmark has not been heard: the
      journey starts inside it.
- [x] Labels and number formatting follow config.
- [x] Controls are as tall as a `Button` of the same size; 44 px hit area
      on coarse pointers; light and dark; both densities.
- [x] Server-renders the full form and hydrates without warnings.

## Open questions

| #   | Question                                                                                                   | Leaning                                                                                                                                                     |
| --- | ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PG2 | A "go to page" field for very long sets?                                                                   | Not in 1.0.                                                                                                                                                 |
| PG3 | Cursor-based data has no page count, only "is there a next page". Support a previous/next-only mode?       | Likely needed by the tables or the query UI package. Add it then, as a mode without `pageCount` (for example `hasNext`), instead of guessing its shape now. |
| PG4 | The server renders the full form; a narrow container then switches to compact after hydration. Acceptable? | Resolved: yes, with a script step. A container query cannot decide it. See the Decisions.                                                                   |
