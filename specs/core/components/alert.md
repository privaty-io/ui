# Alert

Status: Built (2026-12-02) · Tier 1.0 · Phase 1 · v0: new

## Purpose

A message set into the page, about the content next to it: a form could
not be saved, a trial is about to end, an import finished with warnings, a
setting has a consequence. It stays where it is until the situation
changes or the user dismisses it.

Use something else when:

| Need                                             | Use                                                                                |
| ------------------------------------------------ | ---------------------------------------------------------------------------------- |
| A brief confirmation that goes away on its own   | [`Toast`](./toast.md).                                                             |
| Something the user must answer before continuing | [`Dialog`](./dialog.md), [`ConfirmDialog`](./confirm-dialog.md).                   |
| The error of one form field                      | The field's `error` ([field contract](../../conventions.md#8-the-field-contract)). |
| A one-word status                                | [`Badge`](./badge.md).                                                             |
| Nothing to show                                  | [`EmptyState`](./empty-state.md).                                                  |

## Anatomy

| Part    | `data-ui`       | Element    | Notes                                            |
| ------- | --------------- | ---------- | ------------------------------------------------ |
| Root    | `alert`         | `<div>`    | The target element. Carries the role.            |
| Icon    | `alert.icon`    | wrapper    | The tone's icon, or the `icon` prop. Decorative. |
| Content | `alert.content` | `<div>`    | Wraps title, body and actions.                   |
| Title   | `alert.title`   | `<div>`    | Only when `title` is given.                      |
| Body    | `alert.body`    | `<div>`    | The `children`. Only when given.                 |
| Actions | `alert.actions` | `<div>`    | Only when `actions` is given.                    |
| Close   | `alert.close`   | `<button>` | Only when `dismissible`.                         |

## API

### Types

```ts
type AlertVariant = "soft" | "outline";
type AlertTone = Tone; // all six
type AlertCloseReason = "close-button";
```

Extendable: `AlertVariants`, `AlertTones`.

### Variants

| Variant   | Looks like                                                      | Use for                                                    |
| --------- | --------------------------------------------------------------- | ---------------------------------------------------------- |
| `soft`    | The tone's quiet background, with a border and icon in the tone | The default.                                               |
| `outline` | The plain surface, with a border and icon in the tone           | Inside an already tinted area, or several alerts in a row. |

There is no filled variant: an alert is part of the page, and the page
keeps one loud element.

### Props

Rest props go to the root. The props type extends
`HTMLAttributes<HTMLDivElement>`, minus `title` (redefined).

| Prop          | Type                                                          | Default  | Notes                                                                         |
| ------------- | ------------------------------------------------------------- | -------- | ----------------------------------------------------------------------------- |
| `tone`        | `AlertTone`                                                   | `"info"` | What kind of message it is. Sets color, default icon and how it is announced. |
| `variant`     | `AlertVariant`                                                | `"soft"` |                                                                               |
| `title`       | `string \| Snippet`                                           | —        | A short heading line. At least one of `title` and `children` is required.     |
| `children`    | `Snippet`                                                     | —        | The message.                                                                  |
| `icon`        | `IconSource \| null`                                          | by tone  | Replaces the tone's icon. `null` shows none.                                  |
| `dismissible` | `boolean`                                                     | `false`  | Shows a close button.                                                         |
| `politeness`  | `"polite" \| "assertive" \| "off"`                            | by tone  | How an alert that appears is announced. See [Accessibility](#accessibility).  |
| `open`        | `boolean`                                                     | `true`   | Bindable. Whether the alert is shown.                                         |
| `class`       | `ClassValue`                                                  | —        | Root.                                                                         |
| `classes`     | parts: `icon`, `content`, `title`, `body`, `actions`, `close` | —        |                                                                               |
| `ref`         | `HTMLDivElement \| null`                                      | `null`   | Bindable.                                                                     |

Default icon per tone: `info`, `positive`, `warning` and `critical` use
the config icon of the same name. `neutral` and `accent` have none.

### Snippets

| Snippet    | Argument | Notes                                                                  |
| ---------- | -------- | ---------------------------------------------------------------------- |
| `children` | —        | The message body.                                                      |
| `actions`  | —        | Buttons or links that act on the message ("Retry", "Upgrade", "Undo"). |

`title` accepts a snippet in place of a string.

### Callbacks

| Callback       | Arguments                              | Notes                             |
| -------------- | -------------------------------------- | --------------------------------- |
| `onopenchange` | `(open, { reason: AlertCloseReason })` | Fires when the user dismisses it. |

### Exported methods

None.

## Behavior

- **In the flow.** An alert is ordinary page content. It is not an
  overlay: no top layer, no backdrop, no focus movement when it appears.
- **Layout.** Icon at the start, content beside it, close button at the
  end. Inside the content: title, then body, then actions. With only a
  title or only a body, that one line is vertically centered on the icon.
- **Width.** Fills its container. Text wraps; nothing is truncated.
- **Dismissing.** With `dismissible`, the close button sets `open` to
  `false`. The alert leaves with a short fade and collapse
  ([presence engine](../engines/presence.md)) and is then removed from
  the DOM. As
  with any bindable state, a function binding on `open` can refuse the
  close.
- **Focus on dismissal.** If the close button had focus, focus moves to
  the next focusable element after the alert, or, if there is none, the
  previous one. It is never left on a removed element.
- **Showing again.** Setting `open` back to `true` renders it again. An
  alert that should stay dismissed across visits is the consumer's to
  remember.
- **No timer.** An alert never dismisses itself. Messages that should go
  away are toasts.
- **Server rendering.** An alert that is open renders on the server,
  with no entry transition on hydration.
- **Small screens and touch.** Same layout. The close button's hit area
  is at least 44 by 44 px on coarse pointers.

## Keyboard

| Where        | Key                | Action                                               |
| ------------ | ------------------ | ---------------------------------------------------- |
| Close button | `Enter`, `Space`   | Dismisses the alert.                                 |
| Anywhere     | `Tab`, `Shift+Tab` | Moves through actions and the close button in order. |

`Escape` does nothing: an alert is not an overlay.

## Accessibility

- **Announced by tone.** An alert that _appears_ after the page has
  loaded has its title and body announced through the
  [announcer](../engines/announcer.md):

  | Tone                                               | `politeness` default | Announced           |
  | -------------------------------------------------- | -------------------- | ------------------- |
  | `critical`                                         | `assertive`          | Immediately         |
  | `neutral`, `accent`, `info`, `positive`, `warning` | `polite`             | Politely, when idle |

  This follows the
  [baseline](../../conventions.md#12-accessibility-baseline): assertive
  announcements are reserved for failures the user must act on. A warning
  is something to weigh, not a failure, so it waits its turn.

- The root has no live-region role. A `status` or `alert` role on an
  element that is mounted together with its text is not announced
  reliably, and with the announcer it would announce twice.
- An alert that is part of the page from the start (in the server's markup
  or the first client render) is not announced; it is read where it
  stands. Only one that is mounted later, or whose `open` becomes `true`
  later, is.
- `politeness` overrides the default: `"assertive"` to raise a warning's
  urgency, `"off"` for a notice that should never be announced.
- The title is not a heading: an alert is not a section of the page.
- The icon is decorative. The tone must also be evident from the words:
  "Could not save", not only a red box.
- The close button's name comes from config.
- Text meets 4.5:1 against the alert's background in every tone and
  variant; the border meets 3:1 against the surface.
- Visible border in forced-colors mode.
- Development warning: neither `title` nor `children`.

## Forms

None. For a summary of a form's errors, the forms package renders an
alert; core's alert knows nothing about forms.

## Styling hooks

**Attributes on the root**: `data-ui="alert"`, `data-variant`,
`data-tone`, `data-state` (`open` / `closed`, for the exit transition).

**Recipe** (`recipes.alert`):

| Key                                                                                        | Styles                                                               |
| ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------- |
| `base`                                                                                     | Layout, radius, padding, the exit transition                         |
| `tones.<tone>`                                                                             | Points the alert's color tokens (below) at that tone's global tokens |
| `variants.<variant>`                                                                       | Which color tokens the background, border, text and icon use         |
| `parts.icon`, `parts.content`, `parts.title`, `parts.body`, `parts.actions`, `parts.close` | The parts                                                            |

As on [`Badge`](./badge.md#styling-hooks), tone and variant are
independent: tones assign colors, variants use them. The close button
draws on the shared `pressable` recipe.

**Component tokens**:

| Token                | Default for `tone="info"` | Used by                     |
| -------------------- | ------------------------- | --------------------------- |
| `--ui-alert-soft`    | `--ui-info-soft`          | `soft` background           |
| `--ui-alert-on-soft` | `--ui-on-info-soft`       | Icon and title color        |
| `--ui-alert-line`    | `--ui-info-line`          | Border                      |
| `--ui-alert-radius`  | `--ui-radius-surface`     |                             |
| `--ui-alert-padding` | `--ui-tile-padding`       | Follows density through it. |

Body text uses `--ui-text` in both variants, so long messages keep full
contrast.

## Configuration

- `defaults.Alert` — default props.
- Labels: `labels.alert.close` ("Dismiss").
- Icons: `info`, `positive`, `warning`, `critical`, `close`.

## Usage sketches

```svelte
<Alert tone="critical" title="Could not save the supplier">The VAT number is already in use.</Alert>

<Alert tone="warning" title="Your trial ends in 3 days">
  {#snippet actions()}
    <Link href="/billing" variant="secondary" size="sm">Choose a plan</Link>
  {/snippet}
</Alert>

<!-- Dismissible, remembered by the consumer -->
<Alert tone="info" dismissible bind:open={showTip} onopenchange={rememberDismissal}>
  Tip: paste a spreadsheet to import many rows at once.
</Alert>

<!-- The actions snippet defined once and passed as an attribute -->
<Alert tone="positive" title="Import finished" actions={importActions} />
```

## Decisions

- **Role follows tone.** One prop decides color, icon and urgency
  together, so they cannot disagree. Only `critical` interrupts.
- **The consumer's `role` wins.** Urgency is occasionally a judgment the
  tone does not capture.
- **`icon={null}` removes the icon.** `null` is the library's "nothing",
  and it avoids a separate boolean that names an absence.
- **`dismissible` plus bindable `open`.** Dismissal is state like any
  other: bind it, control it or let the component hold it. There is no
  `onclose`/`ondismiss`; `onopenchange` is the one callback
  ([conventions §4](../../conventions.md#change-callbacks)).
- **An alert is open unless `open` is `false`.** Unlike an overlay, an
  alert that is rendered is meant to be seen. The prop has no declared
  fallback, like every bindable prop, so a bound value that is still
  `undefined` reads as open and stays `undefined` until something is
  written to it.
- **No filled variant.** It would compete with the primary button.
- **Title is not a heading** (see Accessibility).
- **`politeness` is a new prop**, named after the announcer's option. An
  earlier draft used the root's role (`status`, `alert`) to announce, and
  let a consumer `role` change it. A role mounted together with its text
  is not announced reliably, so the announcement moved to the announcer
  and the override became a prop.
- **No auto-dismiss and no `duration`.** That is what separates an alert
  from a toast.
- **All six tones, default `info`.** `neutral` is for notes that carry no
  status at all.

Corrections made while building (D30):

- **`open` has no declared fallback.** The spec gave it a default of `true`
  and asked for a defined boolean to be bound, which the shared rule for
  bindable props rules out. Anything but `false` is open.
- **The way out collapses from a measured height.** No height animates
  from `auto`, so the alert's own height is written as
  `--ui-alert-height` just before it closes, and the recipe takes it to
  zero with the padding, the border and the opacity. It has no way in:
  an alert that appears is simply there. Shown again on its way out, it
  is back at once.
- **The announcement is the title and the body as two sentences.** A full
  stop is put after a title that does not end in punctuation, so "Saved" and
  "All changes are stored." are not read as one run.

## Acceptance checklist

- [x] All 6 tones × 2 variants render from the recipe, in light and dark,
      with the default icon for the four status tones and none for
      `neutral` and `accent`.
- [x] `icon` replaces the default; `icon={null}` removes it.
- [x] Title only, body only, and both lay out correctly; an alert with
      neither warns in development.
- [x] An alert inserted after load is announced through the announcer,
      assertively for `critical` and politely otherwise; one present from
      the start is not; `politeness` overrides both; the root has no
      live-region role.
- [x] `dismissible`: close button named from config; pressing it sets `open`
      to `false`, fires `onopenchange` with `close-button`, and removes the
      alert after its exit transition.
- [x] A function binding on `open` can refuse the dismissal.
- [x] Focus moves to the next focusable element when the focused close
      button's alert is removed.
- [x] `open={false}` renders nothing; setting it back to `true` shows the
      alert again.
- [x] No movement with reduced motion: the alert is removed at once.
- [x] `actions` render under the body, inline and as an attribute.
- [x] Text contrast and border contrast meet the minimums; visible border in
      forced-colors mode. (Contrast from the token tests in both themes; the
      forced-colors border read from computed styles with the mode emulated
      in Chromium.)
- [x] Server-renders open without an entry animation on hydration.
- [x] Rest props and attachments reach the root; `ref` is the root.

## Open questions

| #   | Question                                                                              | Leaning                                                                                        |
| --- | ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| AL1 | Should `warning` interrupt like `critical` does?                                      | No. Polite by default; pass `politeness="assertive"` for the rare warning that cannot wait.    |
| AL2 | Is a page-wide banner (full bleed, no radius, above the layout) a variant of `Alert`? | Not in 1.0. Utilities on `class` remove the radius; revisit when the layouts package needs it. |
