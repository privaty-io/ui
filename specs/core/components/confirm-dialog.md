# ConfirmDialog

Status: Built (2026-12-03) · Tier 1.0 · Phase 3 · v0: new

## Purpose

Asks the user to confirm or cancel before something consequential happens:
deleting a record, discarding changes, sending something that cannot be
recalled. It is a [`Dialog`](./dialog.md) with a fixed shape: a question,
an optional explanation, a cancel action and a confirm action. For the few
actions that are irreversible or far-reaching it can also ask the user to
type a phrase before the confirm action becomes available
([Type to confirm](#type-to-confirm)).

Use something else when:

| Need                                | Use                                                                                                                                                            |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| More than two outcomes, or a form   | `Dialog`                                                                                                                                                       |
| An action that can be undone        | Do it, and keep it reversible in the page. A `Toast` with an Undo action is the shortcut to that: it stays until dismissed, but it is never the only way back. |
| Telling the user something happened | `Toast`, `Alert`                                                                                                                                               |

## Anatomy

The surface is a `Dialog` and keeps `Dialog`'s part names for everything
they share.

| Part         | `data-ui`                    | Element                          | Notes                                                                                                               |
| ------------ | ---------------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Trigger      | —                            | the consumer's                   | Rendered by the `trigger` snippet. Not wrapped.                                                                     |
| Surface      | `confirm-dialog`             | `<div>`                          | The root and target element.                                                                                        |
| Backdrop     | `dialog.backdrop`            | —                                |                                                                                                                     |
| Header       | `dialog.header`              | `<div>`                          |                                                                                                                     |
| Title        | `dialog.title`               | `<h2>`                           | The question.                                                                                                       |
| Description  | `dialog.description`         | `<p>`                            | Only when `description` is given.                                                                                   |
| Body         | `dialog.body`                | `<div>`                          | Only when `children` or `confirmPhrase` is given.                                                                   |
| Phrase       | `confirm-dialog.phrase`      | `<div>`                          | Only with `confirmPhrase`. Last in the body; holds the next two parts.                                              |
| Phrase text  | `confirm-dialog.phrase-text` | `<span>`                         | The phrase itself, as text that can be read, selected and copied.                                                   |
| Phrase field | `text-input`                 | a [`TextInput`](./text-input.md) | Where the phrase is typed. It keeps `TextInput`'s own names, root included; `classes.phraseField` reaches its root. |
| Footer       | `dialog.footer`              | `<div>`                          | Holds the two actions.                                                                                              |
| Cancel       | `confirm-dialog.cancel`      | `<button>`                       | A `Button`, `variant="secondary"`.                                                                                  |
| Confirm      | `confirm-dialog.confirm`     | `<button>`                       | A `Button`, `variant="primary"`, in the dialog's `tone`.                                                            |

There is no close button: the two actions are the ways out.

## API

### Types

```ts
type ConfirmDialogTone = "neutral" | "critical";

type ConfirmDialogCloseReason =
  | "trigger"
  | "escape"
  | "outside-press"
  | "close-button" // the cancel action
  | "select"; // the confirm action
```

### Props

Rest props go to the surface. The props type extends the attributes of a
`<div>`; `oncancel` and `title` (the visible heading, not the HTML tooltip
attribute) are redefined as below.

| Prop                  | Type                                                                                                                              | Default                        | Notes                                                                                                                                                                     |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `open`                | `boolean`                                                                                                                         | `false`                        | Bindable.                                                                                                                                                                 |
| `title`               | `string \| Snippet`                                                                                                               | required                       | The question. Names the dialog.                                                                                                                                           |
| `description`         | `string \| Snippet`                                                                                                               | —                              | What will happen. Becomes the dialog's description.                                                                                                                       |
| `confirmLabel`        | `string`                                                                                                                          | `labels.confirmDialog.confirm` | Text of the confirm action. Say what it does: "Delete supplier".                                                                                                          |
| `cancelLabel`         | `string`                                                                                                                          | `labels.confirmDialog.cancel`  | Text of the cancel action.                                                                                                                                                |
| `tone`                | `ConfirmDialogTone`                                                                                                               | `"neutral"`                    | `critical` for destructive actions: the confirm button takes the critical tone.                                                                                           |
| `confirmPhrase`       | `string`                                                                                                                          | —                              | Opt-in. The user must type this text before the confirm action becomes available. See [Type to confirm](#type-to-confirm). An empty string is the same as not passing it. |
| `loading`             | `boolean`                                                                                                                         | `false`                        | Shows the confirm action as busy and holds the dialog open. For work tracked outside `onconfirm`.                                                                         |
| `size`                | `Size`                                                                                                                            | `"sm"`                         | Maximum width, as on `Dialog`.                                                                                                                                            |
| `closeOnEscape`       | `boolean`                                                                                                                         | `true`                         | `Escape` cancels.                                                                                                                                                         |
| `closeOnOutsidePress` | `boolean`                                                                                                                         | `false`                        | When on, a backdrop press cancels. It never confirms.                                                                                                                     |
| `returnFocus`         | `boolean`                                                                                                                         | `true`                         | [Focus scope](../engines/focus-scope.md#returning-focus).                                                                                                                 |
| `class`               | `ClassValue`                                                                                                                      | —                              | Surface.                                                                                                                                                                  |
| `classes`             | parts: `backdrop`, `header`, `title`, `description`, `body`, `phrase`, `phraseText`, `phraseField`, `footer`, `cancel`, `confirm` | —                              |                                                                                                                                                                           |
| `ref`                 | `HTMLDivElement \| null`                                                                                                          | `null`                         | Bindable. `null` while closed.                                                                                                                                            |

Not available: `closeButton`, `initialFocus`, `keepMounted`, a `footer`
snippet. A confirmation that needs them is a `Dialog`.

### Snippets

| Snippet    | Argument          | Notes                                                                                        |
| ---------- | ----------------- | -------------------------------------------------------------------------------------------- |
| `trigger`  | `{ props, open }` | Optional. The [trigger contract](../../conventions.md#the-trigger-snippet).                  |
| `children` | —                 | Optional. Extra content between the description and the actions: a list of what is affected. |

### Callbacks

| Callback       | Arguments                                      | Notes                                                                               |
| -------------- | ---------------------------------------------- | ----------------------------------------------------------------------------------- |
| `onconfirm`    | `()`                                           | The confirm action was chosen. May return a promise. See [Confirming](#confirming). |
| `oncancel`     | `()`                                           | The dialog was dismissed without confirming, by any route.                          |
| `onopenchange` | `(open, { reason: ConfirmDialogCloseReason })` | User-caused changes only.                                                           |

### Exported methods

None.

## Behavior

A modal layer with everything a [`Dialog`](./dialog.md#behavior) does:
inert page, scroll lock, backdrop, focus trap, layering, layout, motion and
server rendering. What differs:

### Confirming

1. The user activates the confirm action. `onconfirm` is called.
2. If it returns a promise, the confirm action is loading until the
   promise settles. Meanwhile the cancel action, `Escape` and the backdrop
   do nothing, and a second activation is ignored. The cancel action is
   marked `aria-disabled="true"` for that time (it stays focusable), so its
   state is exposed and not just silently ignored.
3. The dialog closes (`reason: "select"`) when the handler returns, or the
   promise resolves, with anything other than `false`.
4. It stays open when the handler returns or resolves `false`, and when
   the promise rejects. The loading state ends and the user can try again
   or cancel. A rejection is not caught or hidden.

`loading` set by the consumer has the same effect as a pending promise.

### Cancelling

- The cancel action, `Escape`, and (when enabled) a backdrop press close
  the dialog and call `oncancel`.
- Closing through the `open` prop calls neither callback.
- Nothing is confirmed by dismissing. An outside press never confirms.

### Type to confirm

Off unless `confirmPhrase` is given. With it:

- The body ends with the phrase shown as text and a text field under it.
  The field's label comes from config and names the phrase ("Type Acme to
  confirm").
- **The confirm action is unavailable until the field holds the phrase.**
  The two are compared after trimming whitespace at both ends of what was
  typed. The comparison is case-sensitive, and nothing else is forgiven:
  inner spaces and punctuation must match. Both sides are compared in the
  same Unicode normalization form, so an accented letter matches however
  it was entered.
- While unavailable, the confirm button stays focusable and is marked
  `aria-disabled="true"`. Activating it does nothing and `onconfirm` is not
  called.
- `Enter` in the field confirms once the phrase matches, exactly as
  activating the confirm action would (including a pending promise). Before
  that `Enter` does nothing.
- Pasting into the field works, and the phrase text can be selected and
  copied. The point is a deliberate extra step, not a typing test.
- No error is shown and the field is never marked invalid while the text
  does not match yet. The unavailable confirm action is the feedback.
- The field starts empty every time the dialog opens. If `confirmPhrase`
  changes while it is open, what was typed is compared against the new
  phrase.
- While confirming, the field takes no edits and looks as it did
  (`readonly="busy"`, [field](../engines/field.md#busy)).
- The field does not suggest or correct: no autofill, no automatic
  capitals, no spell checking.

### Focus

- On open, focus goes to the cancel action: the least destructive choice,
  so a stray `Enter` or `Space` changes nothing. With `confirmPhrase`,
  focus goes to the phrase field instead: typing is the next step, and
  `Enter` there does nothing until the phrase matches, so a stray key still
  changes nothing.
- The order is the phrase field (when there is one), cancel, then confirm.
  `Tab` cycles between them and any focusable content in `children`.
- On close, focus returns to the element that opened it. If that element
  is gone (the row was deleted), the
  [focus scope](../engines/focus-scope.md#returning-focus) fallback applies.

### Small screens and touch

As `Dialog`. The two actions stay side by side while they fit and stack
when they do not, in DOM order (cancel, then confirm), so the visual order
and the focus order stay the same; each meets the 44 px hit area on coarse
pointers.

## Keyboard

| Where        | Key                | Action                                                                                                   |
| ------------ | ------------------ | -------------------------------------------------------------------------------------------------------- |
| Trigger      | `Enter`, `Space`   | Opens the dialog.                                                                                        |
| Dialog       | `Tab`, `Shift+Tab` | Cycles between the phrase field (when present), cancel, confirm and any content controls.                |
| Dialog       | `Enter`, `Space`   | Activates the focused action. On open that is cancel. A confirm action that is unavailable does nothing. |
| Phrase field | `Enter`            | Confirms when the phrase matches; otherwise nothing.                                                     |
| Phrase field | other keys         | Edit the text, as in any [`TextInput`](./text-input.md#keyboard).                                        |
| Dialog       | `Escape`           | Cancels, unless `closeOnEscape` is off or confirming is in progress.                                     |

## Accessibility

- Follows the ARIA alert dialog pattern.
- The surface has `role="alertdialog"` and `aria-modal="true"`, is named by
  the `title` and described by the `description`.
- Development warning when `tone="critical"` and there is no
  `description`: a destructive confirmation should say what is lost.
- While confirming, the confirm action is busy (`aria-busy`) and stays
  focusable, as a loading [`Button`](./button.md#behavior); the cancel
  action is `aria-disabled="true"` and also stays focusable.
- Tone is not the only signal of a destructive action: the confirm label
  names the action.
- With `confirmPhrase`:
  - The field is named by its label from config, which contains the
    phrase, and is described by the phrase text part, so the exact spelling
    is read after the name.
  - The confirm button is `aria-disabled="true"` until the phrase matches,
    stays in the tab order, and is described by the field's label, so a
    user who lands on it hears why it is unavailable.
  - Nothing is announced while typing. The confirm button's own state is
    what changes, and it is read when the user reaches the button.

## Forms

None. The actions are `type="button"`; a confirmation that submits a form
does so from `onconfirm`.

## Styling hooks

**Attributes on the surface**: `data-ui="confirm-dialog"`, `data-state`,
`data-size`, `data-tone`, `data-loading`.

**Recipe** (`recipes.confirmDialog`): `base`; `tones.critical`;
`parts.phrase`, `parts.phraseText`, `parts.phraseField`, `parts.cancel`,
`parts.confirm`. Everything else comes from
[`recipes.dialog`](./dialog.md#styling-hooks), applied first, the two
actions from `recipes.button`, and the phrase field from
[`TextInput`](./text-input.md#styling-hooks)'s recipes.

**Component tokens**: none of its own; `Dialog`'s apply.

## Configuration

- `defaults.ConfirmDialog` — default props.
- Labels: `labels.confirmDialog.confirm` ("Confirm"),
  `labels.confirmDialog.cancel` ("Cancel"), `labels.confirmDialog.phrase`
  (`(phrase) => "Type " + phrase + " to confirm"`, the phrase field's
  label).
- Icons: `spinner`.

## Usage sketches

```svelte
<ConfirmDialog
  title="Delete supplier?"
  description="Acme and its 14 contacts are removed. This cannot be undone."
  confirmLabel="Delete supplier"
  tone="critical"
  onconfirm={() => remove(supplier)}
>
  {#snippet trigger({ props })}
    <Button {...props} variant="ghost" tone="critical" icon={TrashIcon}>Delete</Button>
  {/snippet}
</ConfirmDialog>

<!-- remove() returns a promise: the dialog shows it working and closes when done -->
```

```svelte
<!-- Type to confirm, for something that cannot be taken back -->
<ConfirmDialog
  bind:open={deleting}
  title="Delete the workspace?"
  description="All 312 suppliers, their contacts and every order are removed for everyone."
  confirmLabel="Delete workspace"
  tone="critical"
  confirmPhrase={workspace.name}
  onconfirm={() => removeWorkspace(workspace)}
/>
```

```svelte
<!-- No trigger: one dialog for a whole table -->
<ConfirmDialog
  bind:open={confirming}
  title="Discard changes?"
  confirmLabel="Discard"
  cancelLabel="Keep editing"
  onconfirm={discard}
/>
```

## Decisions

- **Parts keep `Dialog`'s names** (`dialog.title`, `dialog.footer`, …)
  under a `confirm-dialog` root. This bends the rule that parts are
  prefixed with their own component: the surface _is_ a `Dialog`, and one
  set of hooks and recipe keys styles both.
- **Props, not composition.** Every confirmation has the same four pieces.
  Making it one tag with strings keeps a hundred call sites identical;
  anything that does not fit is a `Dialog`.
- **`onconfirm` may return a promise**, the same idea as `Button` (D16):
  the dialog shows the work and closes when it succeeded, with no `open`
  or `loading` bookkeeping at the call site.
- **`false` or a rejection keeps it open.** A failed delete should leave
  the question on screen. Resolving `false` is the way to keep it open
  after an error that was already handled.
- **Focus starts on cancel, always**, including for the neutral tone. One
  rule is easier to trust than "it depends on the tone" (see CD2). The one
  exception is a dialog with `confirmPhrase`, where focus starts in the
  phrase field: the field is just as safe a place for a stray key, and it
  is where the user has to go next.
- **Type to confirm is opt-in** (`confirmPhrase`), for actions that are
  irreversible or far-reaching. It is off by default because most
  confirmations do not need it, and friction that is everywhere stops
  meaning anything.
- **Pasting is allowed and the phrase can be copied.** The step exists to
  make the user stop and read what is about to be destroyed. Blocking paste
  would punish long names and assistive input without adding safety.
- **Exact match, case-sensitive, trimmed at the ends.** Forgiving case
  would make a typed "delete" confirm for a phrase that was meant to be a
  specific name; trimming forgives the stray space a paste brings along.
- **No error for a phrase that does not match yet.** The user is still
  typing. The confirm action being unavailable says everything needed.
- **The unavailable confirm action stays focusable** (`aria-disabled`, not
  natively disabled), so keyboard and screen-reader users can find it and
  learn why it does nothing.
- **`closeOnOutsidePress` defaults to off.** A press next to a destructive
  question should not be read as an answer. `Dialog` defaults to on.
- **No close button.** A third control that means the same as cancel only
  adds doubt.
- **`alertdialog`, not `dialog`.** It interrupts and needs a response.
- **Close reasons reuse the shared set.** Cancel is `close-button` and
  confirm is `select` ("an item was chosen"). `onconfirm` and `oncancel`
  are the callbacks to act on; the reason is for logging.
- **`oncancel` is redefined.** The attribute types have an `oncancel` for
  the native `cancel` event of a `<dialog>`; this callback replaces it,
  takes no arguments and also covers the cancel action and the backdrop.
  It is fired by the component, and no native event is behind it: `Escape` is handled by the layers engine, as for
  [`Dialog`](./dialog.md#opening-and-closing).
- **The surface is a `<div>` with `role="alertdialog"`**, as
  [`Dialog`](./dialog.md#decisions)'s is one with the dialog role.
- **The phrase field keeps `TextInput`'s names.** There is no `confirm-
  dialog.phrase-field` element: a selector reaches the field as the `text-
  input` inside `confirm-dialog.phrase`, and the `phraseField` part of the
  recipe and of `classes` styles its root.
- **The parts shared with `Dialog` keep `Dialog`'s names** (`dialog.backdrop`,
  `dialog.header`, `dialog.title`, `dialog.description`, `dialog.body`,
  `dialog.footer`); the root and what only this component has are `confirm-
  dialog…`.
- **A rejection is not caught.** A promise from `onconfirm` that rejects ends
  the busy state and leaves the dialog open, and the rejection goes on to the
  page's own handling.
- **The phrase is compared after Unicode normalization** as well as trimming,
  so a phrase typed with composed characters matches one written with
  combining ones.

## Acceptance checklist

- [x] Renders title, description, optional content and two actions with
      the given or default labels.
- [x] Opens from the trigger and from `bind:open`.
- [x] Focus starts on cancel; `Tab` cycles; focus returns on close, with
      the fallback when the trigger is gone.
- [x] `confirmPhrase`: the phrase text and a labelled field are shown;
      focus starts in the field; the field is empty on every opening.
- [x] `confirmPhrase`: the confirm action is `aria-disabled`, focusable
      and inert until the trimmed text equals the phrase exactly
      (case-sensitive); activating it before that does not call
      `onconfirm`.
- [x] `confirmPhrase`: `Enter` in the field does nothing before the match
      and confirms after it; pasting the phrase works; no error or invalid
      state is shown while it does not match.
- [x] `confirmPhrase`: the field is read-only while confirming; an empty
      phrase behaves as if the prop were absent.
- [x] `onconfirm` returning nothing closes the dialog; returning or
      resolving `false` keeps it open.
- [x] A pending promise: confirm is loading, a second activation is
      ignored, cancel, `Escape` and backdrop do nothing; resolve closes;
      reject keeps it open and the rejection reaches the page.
- [x] While confirming, cancel is `aria-disabled` and still focusable.
- [x] `loading` behaves like a pending promise.
- [x] When the actions stack, they stack in DOM order (cancel, confirm).
- [x] Cancel, `Escape` and (when enabled) backdrop press call `oncancel`
      and report their reasons; confirm reports `select`.
- [x] Closing through the prop calls neither callback.
- [x] `tone="critical"` gives a critical primary confirm button.
- [x] `role="alertdialog"`, named and described; development warning for a
      critical dialog without a description.
- [x] Everything in `Dialog`'s checklist that concerns the modal layer
      holds.
      It is the same frame and the same overlay controller as `Dialog`, whose
      tests cover the layer.

## Open questions

| #   | Question                                                                                                             | Leaning                                                                                                                    |
| --- | -------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| CD1 | Should there be an imperative form, `await confirm({ title, … })`, so a delete action needs no dialog in its markup? | Yes, in 1.x. It needs a host mounted once (like `Toaster`) and the same options as these props. The component ships first. |
| CD2 | With `tone="neutral"`, should initial focus go to confirm, so `Enter` confirms as in a native prompt?                | No. Keep cancel in every tone.                                                                                             |
