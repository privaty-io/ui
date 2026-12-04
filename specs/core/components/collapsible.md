# Collapsible

Status: Built (2026-12-03) · Tier 1.0 · Phase 4 · v0: new

## Purpose

One section that opens and closes in place: "Advanced options" in a form,
the details of an error, a filter group in a sidebar. The content stays in
the page flow and pushes what follows down.

Use something else when:

| Need                                                 | Use         |
| ---------------------------------------------------- | ----------- |
| Several sections where opening one may close another | `Accordion` |
| Content that floats above the page                   | `Popover`   |
| Switching between alternative panels                 | `Tabs`      |
| A hierarchy that expands                             | `Tree`      |

## Anatomy

| Part    | `data-ui`             | Element    | Notes                                                                                                                            |
| ------- | --------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Root    | `collapsible`         | `<div>`    | The target element.                                                                                                              |
| Trigger | `collapsible.trigger` | `<button>` | The built-in trigger. Not rendered when a `trigger` snippet is given.                                                            |
| Chevron | `collapsible.chevron` | `<span>`   | Inside the built-in trigger, before the title. Holds the icon. Points at the title while closed and down while open. Decorative. |
| Title   | `collapsible.title`   | `<span>`   | Inside the built-in trigger. The `title`.                                                                                        |
| Content | `collapsible.content` | `<div>`    | The part that opens and closes. Holds `children`.                                                                                |

## API

### Types

None.

### Props

Rest props go to the root.

| Prop          | Type                                            | Default | Notes                                                                                                                 |
| ------------- | ----------------------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------- |
| `open`        | `boolean`                                       | `false` | Bindable.                                                                                                             |
| `title`       | `string \| Snippet`                             | —       | The text of the built-in trigger. Required unless a `trigger` snippet is given. Redefines the HTML `title` attribute. |
| `disabled`    | `boolean`                                       | `false` | The trigger cannot be focused or activated. The section stays as it is.                                               |
| `keepMounted` | `boolean`                                       | `false` | Keep the content in the DOM while closed.                                                                             |
| `class`       | `ClassValue`                                    | —       | Root.                                                                                                                 |
| `classes`     | parts: `trigger`, `chevron`, `title`, `content` | —       |                                                                                                                       |
| `ref`         | `HTMLDivElement \| null`                        | `null`  | Bindable. The root.                                                                                                   |

### Snippets

| Snippet    | Argument          | Notes                                                                                                                                                 |
| ---------- | ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `children` | —                 | Required. The collapsible content.                                                                                                                    |
| `trigger`  | `{ props, open }` | Optional. Replaces the built-in trigger. The [trigger contract](../../conventions.md#the-trigger-snippet): spread `props` onto one focusable element. |

### Callbacks

| Callback       | Arguments                       | Notes                     |
| -------------- | ------------------------------- | ------------------------- |
| `onopenchange` | `(open, { reason: "trigger" })` | User-caused changes only. |

### Exported methods

None. Open and close through `open`.

## Behavior

- Activating the trigger toggles the section.
- **Mounting.** The content is mounted when the section opens and removed
  when its closing transition ends ([presence](../engines/presence.md)).
  With `keepMounted` it stays in the DOM while closed: `hidden`, so not
  focusable and out of the accessibility tree, with its inner state intact.
  Content on its way out is `inert`.
- **Motion.** The content's height runs between zero and the height its
  content needs, using motion tokens. The component measures that height
  and writes it on the content as `--ui-content-height` for as long as the
  height moves; that long the content carries `data-sizing` and is clipped.
  Reversing mid-way continues from the current height. With reduced motion
  it opens and closes at once.
- Content that changes size while open is not clipped: once the section is
  open and has arrived, nothing holds its height.
- `open` changes immediately when toggled; only the pixels take time.
- **The trigger.** The built-in trigger is a full-width row: a chevron,
  then the `title`. A `trigger` snippet replaces all of it and is rendered
  in the same place, before the content, with no wrapper added. With both
  `title` and `trigger` given, `trigger` wins.
- **Disabled.** The built-in trigger is disabled and dimmed. A `trigger`
  snippet is handed `aria-disabled` in its `props`, and its press does
  nothing; whether that element still takes focus is the snippet's to
  decide. An open section stays open and its content stays usable; `open`
  can still be changed from outside.
- **Server rendering.** A section with `open` set is rendered open on the
  server and does not animate on hydration.
- **Small screens and touch.** No special behavior. The trigger has a hit
  area of at least 44 px high on coarse pointers.

## Keyboard

| Key                | Action                                                 |
| ------------------ | ------------------------------------------------------ |
| `Enter`, `Space`   | On the trigger: toggles the section.                   |
| `Tab`, `Shift+Tab` | Moves through the trigger and, when open, the content. |

Opening does not move focus. Closing while focus is inside the content
moves focus to the trigger.

## Accessibility

- Follows the ARIA "disclosure" pattern.
- The trigger is a `<button>` with `aria-expanded`, and `aria-controls`
  pointing at the content while the content is in the DOM. A custom
  trigger gets the same attributes through `props`.
- The content has no role. It is ordinary page content that follows its
  trigger in reading order.
- The chevron is hidden from assistive technology; the state is conveyed
  by `aria-expanded`.
- The trigger is not a heading. Where the section should appear in the
  page's heading outline, pass a `trigger` snippet that wraps the button
  in a heading of the right level.
- Development warning: neither `title` nor `trigger`; a `trigger` snippet
  that did not spread `props`.

## Forms

None. Controls inside closed, unmounted content are not in the DOM and are
not submitted. A form section that must submit while collapsed needs
`keepMounted`.

## Styling hooks

**Attributes**: `data-ui` on every part as listed under Anatomy.
`data-state` (`open` / `closed`) on the root and on the content, for the
whole enter and exit lifecycle. `aria-expanded` and `:disabled` on the
trigger. `data-sizing` on the content while its height is held.

**Recipe** (`recipes.collapsible`): `base`; `parts.trigger`, `chevron`,
`title`, `content`.

Shared recipes: `pressable` for the built-in trigger.

**Component tokens**: `--ui-collapsible-gap` (between trigger and
content, `0.5rem`). The gap is part of the content, and opens and closes
with it. The content publishes `--ui-content-height` while its height moves
([tokens](../foundations/tokens.md#set-by-the-library-read-by-styles)).

## Configuration

- `defaults.Collapsible` — default props.
- Labels: none.
- Icons: `chevronDown`.

## Usage sketches

```svelte
<Collapsible title="Advanced options">
  <TextInput label="Reference" bind:value={reference} />
  <Switch label="Notify the customer" bind:checked={notify} />
</Collapsible>
```

```svelte
<!-- Controlled, with state kept while closed -->
<Collapsible title="Filters" bind:open={filtersOpen} keepMounted>
  <FilterForm />
</Collapsible>
```

```svelte
<!-- Own trigger, inline snippet -->
<Collapsible>
  {#snippet trigger({ props, open })}
    <h3>
      <Button {...props} variant="text">{open ? "Hide" : "Show"} stack trace</Button>
    </h3>
  {/snippet}

  <pre>{error.stack}</pre>
</Collapsible>

<!-- Or a snippet defined elsewhere, passed as an attribute -->
<Collapsible trigger={stackTraceTrigger}>
  <pre>{error.stack}</pre>
</Collapsible>
```

## Decisions

- **`title` for the common case, `trigger` as the escape hatch.** Most
  collapsibles are a row of text with a chevron; that is one prop. The
  snippet uses the same trigger contract as every overlay, so it is
  already familiar.
- **`title`, not `label`.** `label` is the name of a control. This text
  heads a section of content, like a tile's or a dialog's title.
- **The built-in trigger is not a heading.** The right heading level
  depends on the page, and a wrong level is worse than none. `Accordion`,
  where a heading is the norm, takes a level.
- **Unmounted while closed by default**, consistent with overlays and tab
  panels. `keepMounted` is the same opt-out.
- **No `open` default prop.** `open={true}` without `bind:` is the starting
  state ([conventions §4](../../conventions.md#4-state-and-bindings)).
- **Disabled freezes the trigger, not the content.** A disabled, open
  section that hid or locked its content would lose information.
- **One reason, still a `detail` object.** `onopenchange` has the same
  shape as on every other component, so handlers are interchangeable.
- **Built for reuse by `Accordion`**, which is a set of these sharing
  `expanded` state.

Corrections made while building (D30):

- **The height is held only while it moves.** `--ui-content-height` is
  written on the content as a transition starts, and taken away when the
  way in has arrived. The way in starts from zero, or from where the way
  out had got to; the way out starts from the height the content has,
  which is written before the closed state is. No height runs to or from
  `auto`. Open and at rest the content has no height of ours and is not
  clipped, so content that grows is not held and a focus ring that reaches
  out of it is whole.
- **The gap to the trigger belongs to the content.** A closed section is
  exactly as tall as its trigger, and the gap opens and closes with the
  content. A gap on the root would stay behind for a moment, or need a
  transition of its own.
- **The chevron is `chevronDown`, turned.** Closed it points at the title,
  toward the end of the line, and the other way where text runs from right
  to left. Open it points down, at the content. The spec said only that it
  turns.
- **A `trigger` snippet of a disabled section gets `aria-disabled`.** The
  library cannot disable an element it did not write. The press is refused
  in the component, so the section stays as it is whatever the element
  does with the attribute. `TriggerProps` gained `aria-disabled` for it.
- **Content on its way out is `inert`**, kept or not: nothing in it is
  reached while it shrinks. Kept content is `hidden` once it is closed.
- **`onopenchange` is not called for a change the page refused** through a
  function binding.
- **`aria-controls` is there whenever the content is in the page**, which
  with `keepMounted` is always.
- **A section that is open as the page loads runs no transition and is held
  to no height**, on a server and through hydration. The way in is run only
  for a change from closed to open.
- **No bindable prop has a fallback**, as
  [conventions §4](../../conventions.md#4-state-and-bindings) say. Building
  this found 39 declarations across the library that had one (`ref` in 21
  components, and `open`, `query`, `checked`, `value` and `revealed` in 14):
  binding a variable that was still `undefined` to any of them threw as the
  component was created. All are corrected, each component reads
  `undefined` as the default itself, and `bindings.test.ts` fails on a new
  one.

Not verified, and why:

- **How a screen reader says the trigger and its change of state.** The
  role, the name and `aria-expanded` are checked in the page in the three
  browsers; no screen reader runs here.
- **A coarse pointer and forced colors** are emulated, in Chromium only.
- **A phone.** Nothing here is specific to touch, and it has not been
  looked at on one.
- **Find-in-page opening kept content** (CL1) is not built: kept content is
  `hidden`, not `hidden="until-found"`.

## Acceptance checklist

- [x] The trigger toggles; `aria-expanded` and `aria-controls` follow.
- [x] `bind:open` works both ways; a function binding can refuse a
      change; `onopenchange` fires for user changes only.
- [x] Content is absent while closed, present during the closing
      transition, and removed when it ends.
- [x] `keepMounted` content keeps its state while closed and cannot be
      focused or read.
- [x] Height animates both ways and reverses smoothly when toggled
      mid-way; no animation with reduced motion.
- [x] Content that grows while open is not clipped.
- [x] A `trigger` snippet replaces the built-in trigger, gets the ARIA
      attributes through `props`, and is not wrapped.
- [x] `disabled` blocks the trigger and leaves open content usable.
- [x] Closing with focus inside the content moves focus to the trigger.
- [x] Rendered open on the server when `open`; hydrates without warnings
      and without animating.
- [x] Rest props reach the root; `ref` is the root.
- [x] Light and dark; both densities; 44 px trigger hit area on coarse
      pointers (a coarse pointer emulated, in Chromium).

## Open questions

| #   | Question                                                                                                  | Leaning                                                                                             |
| --- | --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| CL1 | Should closed, kept-mounted content be findable by the browser's find-in-page and open itself when found? | Yes where the platform supports it, as an enhancement verified at build time. Not required for 1.0. |
| CL2 | Should the chevron's position (start or end of the row) be a prop?                                        | No. It is skin: the recipe decides.                                                                 |
