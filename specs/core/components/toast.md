# Toast

Status: Built (2026-12-04) · Tier 1.0 · Phase 6 · v0: new

## Purpose

A brief message about something that just happened, shown at the edge of
the screen without interrupting: "Saved", "Link copied", "Could not reach
the server". It can carry one action, such as Undo.

Two pieces:

- `Toaster`, a component mounted once in the root layout. It is the region
  toasts appear in.
- `toast()`, a function callable from anywhere in the browser, which shows
  a toast in that region.

Use something else when:

| Need                                                    | Use                       |
| ------------------------------------------------------- | ------------------------- |
| A message that belongs to a place on the page and stays | `Alert`                   |
| An error on a specific field                            | The field's `error`       |
| Something the user must answer before continuing        | `Dialog`, `ConfirmDialog` |
| Progress of a long task the user is watching            | `Progress`                |

A toast disappears and can be missed. Nothing essential may exist only in
a toast, and an action offered in a toast must also be reachable some
other way.

## Anatomy

| Part        | `data-ui`           | Element     | Notes                                                        |
| ----------- | ------------------- | ----------- | ------------------------------------------------------------ |
| Region      | `toaster`           | `<section>` | `Toaster`'s root and target element. Lives in the top layer. |
| List        | `toaster.list`      | `<ol>`      | The visible toasts, newest nearest the screen edge.          |
| Toast       | `toast`             | `<li>`      | One per toast. A plain list item: no live-region role.       |
| Icon        | `toast.icon`        | wrapper     | The tone's icon, or a spinner while loading.                 |
| Content     | `toast.content`     | `<div>`     | Holds title and description.                                 |
| Title       | `toast.title`       | `<div>`     |                                                              |
| Description | `toast.description` | `<div>`     | Only when given.                                             |
| Action      | `toast.action`      | `<button>`  | Only when the toast has an action. A `Button`.               |
| Close       | `toast.close`       | `<button>`  | Unless `dismissible` is off.                                 |

## API

### Types

```ts
type ToastTone = "neutral" | "info" | "positive" | "warning" | "critical";

type ToasterPlacement = "top" | "top-start" | "top-end" | "bottom" | "bottom-start" | "bottom-end";

type ToastDismissReason = "timeout" | "close-button" | "swipe" | "escape" | "action";

interface ToastAction {
  label: string;
  /** May return a promise; the action is loading until it settles. */
  onclick: () => void | Promise<unknown>;
}

interface ToastOptions {
  /** Reusing an id replaces that toast in place instead of adding one. */
  id?: string;
  title?: string;
  description?: string;
  tone?: ToastTone; // default "neutral"
  /** A different icon, or `false` for none. Default: the tone's icon. */
  icon?: IconSource | false;
  /** Milliseconds on screen. `Infinity` keeps it until dismissed. */
  duration?: number;
  dismissible?: boolean; // default true
  action?: ToastAction;
  /** Shows a spinner in place of the icon. */
  loading?: boolean;
  /** Anything a custom `content` snippet needs. */
  data?: unknown;
  class?: ClassValue;
  ondismiss?: (detail: { reason: ToastDismissReason }) => void;
}

interface ToastPromiseMessages<T> {
  loading: string | ToastOptions;
  success: string | ToastOptions | ((value: T) => string | ToastOptions);
  failure: string | ToastOptions | ((error: unknown) => string | ToastOptions);
}
```

### The `toast` function

| Call                               | Returns      | What it does                                                                                                                                                                     |
| ---------------------------------- | ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `toast(title, options?)`           | `string`     | Shows a toast and returns its id. The string is shorthand for `options.title`.                                                                                                   |
| `toast(options)`                   | `string`     | The same, with everything in the options. `title` is required.                                                                                                                   |
| `toast.update(id, options)`        | `void`       | Changes a toast that is on screen or queued. Unknown ids are ignored.                                                                                                            |
| `toast.dismiss(id?)`               | `void`       | Removes one toast, or all of them when called without an id.                                                                                                                     |
| `toast.promise(promise, messages)` | `Promise<T>` | Shows a loading toast and turns it into the success or failure toast when the promise settles. Returns the promise unchanged. `promise` may also be a function that returns one. |

### `Toaster` props

Rest props go to the region. It is named from config
(`labels.toast.region`); pass `aria-label` to name it differently. There is
no `label` prop: `label` is the name of a control, and this is a landmark.

| Prop         | Type                  | Default        | Notes                                                                               |
| ------------ | --------------------- | -------------- | ----------------------------------------------------------------------------------- |
| `placement`  | `ToasterPlacement`    | `"bottom-end"` | The corner or edge of the viewport toasts appear at.                                |
| `maxVisible` | `number`              | `3`            | How many toasts are shown at once. The rest wait their turn.                        |
| `duration`   | `number`              | `5000`         | Milliseconds a toast stays when it does not set its own. See [Lifetime](#lifetime). |
| `hotkey`     | `string \| null`      | `"F8"`         | The key that moves focus into the region. `null` for none.                          |
| `class`      | `ClassValue`          | —              | Region.                                                                             |
| `classes`    | parts: `list`         | —              | Toasts are styled through `recipes.toast` and a toast's own `class`.                |
| `ref`        | `HTMLElement \| null` | `null`         | Bindable. The region.                                                               |

### Snippets

| Snippet   | Argument             | Notes                                                                                                                                                                                        |
| --------- | -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `content` | `{ toast, dismiss }` | Optional, on `Toaster`. Replaces what is inside a toast's content part. `toast` is the toast's options plus its `id`; `dismiss()` removes it. The shell, icon, action and close button stay. |

A toast is created from script, so its `title` and `description` are
strings. Markup inside a toast goes through this snippet, with `data` to
carry what it needs.

### Callbacks

`ondismiss` in a toast's options. It fires when the toast leaves for one of
the reasons in `ToastDismissReason`, and not for `toast.dismiss()` or a
replacement by id.

### Exported methods

None on `Toaster`. The imperative surface is the `toast` function.

## Behavior

The toaster is a **notice** layer
([layers](../engines/layers.md#kinds-of-layer)): it blocks nothing, is
outside the overlay stack and is closed by nothing. A toast shown while a
dialog, drawer or sheet is open must be visible, operable and read by
assistive technology. A native modal dialog makes everything outside it
inert, so this does not come for free; the
[layers engine](../engines/layers.md#the-top-layer) states the requirement
and the two mechanisms it can be met with.

### Showing

- A new toast enters at the screen-edge end of the list and pushes older
  ones away from the edge.
- At most `maxVisible` are shown. Further toasts queue in order and appear
  as others leave. A queued toast's lifetime starts when it appears.
- Calling `toast()` with the `id` of an existing toast replaces its content
  in place, without a new entry, and restarts its lifetime. That is how
  repeated messages are kept from stacking up.
- Toasts created before a `Toaster` is mounted appear when it mounts.
  Development warning when the application has started and no `Toaster`
  exists, and when two are mounted.
- The `Toaster` is in the root layout, so toasts survive client-side
  navigation.

### Lifetime

| Toast             | Default duration                     |
| ----------------- | ------------------------------------ |
| Plain             | The toaster's `duration` (5 seconds) |
| With an `action`  | Stays until dismissed                |
| `tone="critical"` | Stays until dismissed                |
| `loading`         | Stays until updated                  |

- A toast's own `duration` overrides the table.
- A toast with an action does not time out by default, because the user,
  not the project, must be the one who controls a time limit on something
  they can act on (WCAG 2.2.1): a keyboard or screen-reader user needs
  longer than any fixed window to find the region and reach the action.
- All timers pause while the pointer is over the region, while focus is
  inside it, while a toast is being dragged, and while the page is hidden
  (another tab, a minimized window). They resume with the time that was
  left.
- `toast.update` restarts the timer.

### Dismissing

| Cause                                | Reason         |
| ------------------------------------ | -------------- |
| The lifetime ran out                 | `timeout`      |
| The close button                     | `close-button` |
| A swipe toward the region's edge     | `swipe`        |
| `Escape` while focus is in the toast | `escape`       |
| The action completed                 | `action`       |

- `dismissible: false` removes the close button, the swipe and `Escape`.
  Such a toast needs a `duration`, an action or a later `toast.dismiss`.
- **Action.** Activating it calls `onclick`. If that returns a promise the
  action is loading until it settles, as a
  [`Button`](./button.md#behavior). The toast is dismissed when the
  handler returns or the promise resolves; it stays when the promise
  rejects.
- **Swipe** ([gestures](../engines/gestures.md#swipe-to-dismiss)): toward
  the nearer side for `-start` and `-end` placements, toward the top or
  bottom edge for the centered ones. It works with a mouse as well as a
  finger.
- When the toast that has focus is dismissed, focus moves to the next
  toast, or back to where it was before it entered the region.

### `toast.promise`

1. Shows the `loading` message with a spinner; it stays until the promise
   settles.
2. On resolve, the same toast becomes the `success` message with the
   positive tone; on reject, the `failure` message with the critical tone.
   Each may be a function of the value or the error.
3. The returned promise is the one passed in. A rejection is not caught;
   the caller still handles it.

### Small screens and touch

- On a compact viewport toasts span the width of the screen, less a
  margin, at the top or bottom edge of the chosen `placement`. The
  horizontal part of the placement is ignored.
- One toast is shown at a time there; the rest queue.
- The region keeps clear of device safe areas and of the on-screen
  keyboard.
- The close button and the action meet the 44 px hit area on coarse
  pointers.

### Motion

A toast slides in from the region's edge and leaves by fading and
collapsing, so the others close the gap smoothly
([presence](../engines/presence.md#default-motion)). With reduced motion
toasts appear and disappear in place.

### Server rendering

- `Toaster` renders its empty region on the server, identical to the
  client's first render.
- `toast()` and its methods do nothing on the server: no toast is created
  and nothing is stored. `toast()` still returns an id so calling code
  need not branch.
- The list of toasts is client-only state, created in the browser. It is
  never written during server rendering, so nothing can pass from one
  request to another. This is the one place the library keeps state
  outside component context, because `toast()` must work where there is no
  component.

## Keyboard

| Where         | Key                 | Action                                                                                                                                                                                                                                                               |
| ------------- | ------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Anywhere      | the `hotkey` (`F8`) | Moves focus to the newest toast. Pressed again, returns focus to where it was. Works while a modal is open.                                                                                                                                                          |
| Toast         | `Tab`, `Shift+Tab`  | Moves through the toast's action and close button, then to the next toast. Past the last toast (or before the first), focus returns to where it was before it entered the region: back into the open modal when there is one, otherwise to that element in the page. |
| Toast         | `Escape`            | Dismisses the focused toast, if dismissible.                                                                                                                                                                                                                         |
| Action, close | `Enter`, `Space`    | Activates it.                                                                                                                                                                                                                                                        |

Focus never moves into the region by itself. A toast appearing does not
take focus. The hotkey is discoverable: it is part of the region's
accessible name and is exposed through `aria-keyshortcuts`.

## Accessibility

- The region is a landmark: `role="region"`, named from config with the
  hotkey in the name ("Notifications (F8)"), so it can be reached with a
  screen reader's landmark navigation as well as the hotkey.
- A toast is announced through the
  [announcer](../engines/announcer.md), not by a live-region role of its
  own: assertively for `critical`, politely for all others. Only the title
  and description are announced, not the names of its buttons. A toast
  updated in place is announced again only if its text changed.
- Each toast stays a plain list item, so the list keeps its item count. A
  role of `status` or `alert` on the `<li>` would remove the list
  semantics, would be created together with its text (which is not
  announced reliably), and would read the buttons along with the message.
- The tone's icon is decorative; the tone is conveyed by the text.
- The close button's name comes from config. The action is a real button
  named by its label.
- Timers pause on hover and focus, and a toast with an action does not
  time out unless the project sets a `duration` for it, so there is time
  to read and act (WCAG 2.2.1).
- A loading toast is announced when it appears and again when it is
  updated with its result. It carries no `aria-busy`: busy content is held
  back by some screen readers, and the message is the content.
- Development warning: a toast with `dismissible: false`, an infinite
  lifetime and no action, which nothing on screen can remove.

## Forms

None.

## Styling hooks

**Attributes**: on the region `data-ui="toaster"`, `data-placement`; on
each toast `data-ui="toast"`, `data-tone`, `data-state`, `data-loading`,
`data-dragging` while it is dragged, `data-swiped` once a swipe has sent it
off, and `data-fresh` for its way in.

**Recipe** (`recipes.toaster`):

| Key                      | Styles                                                 |
| ------------------------ | ------------------------------------------------------ |
| `base`                   | The fixed region, its distance from the viewport edges |
| `placements.<placement>` | Which corner or edge, and the order toasts stack in    |
| `parts.list`             | The gap between toasts                                 |

**Recipe** (`recipes.toast`):

| Key                                                                                              | Styles                                                                                                      |
| ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| `base`                                                                                           | The raised surface (`--ui-raised`), border, `--ui-radius-popup`, `--ui-shadow-popup`, width, entry and exit |
| `tones.<tone>`                                                                                   | The tone's border and icon color                                                                            |
| `parts.icon`, `parts.content`, `parts.title`, `parts.description`, `parts.action`, `parts.close` | The parts                                                                                                   |

`ToastTone` is extendable through `recipes.toast.tones` and the
`ToastTones` interface.

**Component tokens**: `--ui-toast-width`, `--ui-toast-padding`,
`--ui-toast-radius`, `--ui-toaster-gap`, `--ui-toaster-offset` (distance
from the viewport edges). A tone declares `--ui-toast-line` and
`--ui-toast-mark`, the colors of its border and its icon.

## Configuration

- `defaults.Toaster` — default props (`placement`, `maxVisible`,
  `duration`, `hotkey`).
- Labels: `labels.toast.region` (`(hotkey) => "Notifications (F8)"`, and
  "Notifications" when there is no hotkey), `labels.toast.close`
  ("Dismiss").
- Icons: `info`, `positive`, `warning`, `critical`, `close`, `spinner`.
  A neutral toast has no icon unless one is given.

## Usage sketches

```svelte
<!-- Root layout, once -->
<Toaster />
```

```ts
toast("Saved");

toast("Supplier deleted", {
  action: { label: "Undo", onclick: () => restore(supplier) },
});

toast({
  title: "Could not save",
  description: "The server did not answer. Your changes are still here.",
  tone: "critical",
});

// One toast that follows a request
await toast.promise(upload(file), {
  loading: "Uploading…",
  success: (result) => `Uploaded ${result.name}`,
  failure: "Upload failed",
});

// The same id replaces instead of stacking
toast("Connection lost", { id: "connection", tone: "warning", duration: Infinity });
toast("Back online", { id: "connection", tone: "positive" });
```

```svelte
<!-- Custom content for toasts that carry data -->
<Toaster placement="top">
  {#snippet content({ toast })}
    {#if toast.data?.user}
      <Avatar name={toast.data.user.name} /> {toast.title}
    {:else}
      {toast.title}
    {/if}
  {/snippet}
</Toaster>
```

## Decisions

- **A function, not a component per message.** A toast is an event, not a
  piece of page state: it is raised from handlers, requests and code that
  has no markup. This is the "genuinely imperative" case the conventions
  leave room for.
- **Client-only state outside context.** See
  [Server rendering](#server-rendering). The conventions' rule exists to
  stop per-request data leaking on the server; a store that is never
  written there cannot leak.
- **One `Toaster`.** Several regions would need routing rules for where a
  toast goes. One region, one `placement`.
- **`placement` here is a position in the viewport**, not a position
  relative to an anchor: there is no anchor, and it never flips. This is a
  recorded exception to the shared meaning of `placement`; the type is
  `ToasterPlacement`, and `data-placement` reports the value as given.
- **No `label` prop on `Toaster`.** The region is a landmark, named from
  config or `aria-label`, as `Pagination` is. v0's habit of calling every
  accessible name `label` is what the conventions removed.
- **Announced through the announcer, not by roles on the toast.** See
  Accessibility.
- **Critical toasts stay.** An error that vanishes after five seconds
  while the user is looking elsewhere is the classic toast failure.
- **Toasts with an action stay until dismissed.** An earlier draft gave
  them twice the normal time. Any fixed window is too short for someone
  who has to find the region first, and the action is the reason the toast
  exists.
- **Replace by `id` instead of automatic de-duplication.** Guessing that
  two toasts are "the same" from their text goes wrong; the caller knows.
- **`failure`, not `error`**, in `toast.promise`. `error` already means a
  field's validation message throughout the library.
- **`duration: Infinity`** for a toast that stays, so `duration` is always
  a number.
- **`hotkey` and `maxVisible` are new prop names.** Neither concept exists
  in the shared vocabulary. Both follow the naming rules: a noun for a
  value, camelCase.
- **`F8` as the default hotkey.** It is the convention other toast
  implementations use and is not taken by browsers.
- **`ondismiss` covers the timeout** even though the user did not cause
  it. There is no bindable state to observe instead, and "the Undo window
  has passed" is the event callers most often need.
- **Strings for content, a snippet on `Toaster` for the rest.** A function
  call cannot take markup in a way that works in every calling context.
- **No tone shorthands** (`toast.positive(…)`). One way to set the tone
  (see TO1).

Corrections made while building (D30):

- **The store is module state of the browser.** It is created on first use,
  and never on a server: there `toast()` does nothing and returns the id it
  was given, or `"toast"`. What the region shows is a getter of the store and
  no `$derived`. A derived that module state creates belongs to the component
  that was first to read it, and gives its last value for ever once that
  component is gone.
- **The way in goes by `data-fresh`, not by a starting style.** The region is
  a popover that is shown again, by the layers engine over each modal that
  opens and by the `Toaster` for each new toast, so that the newest notice is
  over whatever opened since. A starting style would run again for every toast
  on screen each time. The toast takes the attribute off once it is in the
  page.
- **Leaving toasts take no place of `maxVisible`.** The next one in the queue
  shows while the last one fades. A queued toast is announced when it is
  shown, not when it was raised.
- **The gap is each toast's own margin,** with the list taking it back at the
  edge, so a toast that collapses takes its gap with it. Its height collapses
  from a measured length (`--ui-toast-height`), as an `Alert` does.
- **The announcement** is the title and the description joined with a full
  stop, unless the title ends in punctuation of its own.
- **`dismiss()` of the `toast` snippet** does what `toast.dismiss(id)` does,
  and reports no reason.
- **Focus that goes with the window has not left the region.** A focused toast
  keeps its time while another window has the focus, and goes on when the user
  is back.
- **The whole toast is a mouse's grip.** A sheet is dragged by its handle with
  a mouse, because its content is selected and scrolled. A toast has no
  handle, and its buttons are kept out of the drag.
- **The hotkey is ignored while a modifier is held,** and is named by
  `aria-keyshortcuts` on the region as well as in its label.
- **The action is a small `Button`,** set back by half of what it is taller
  than a line, so a toast of one line is no taller for having one.
- **Three development warnings:** a toast raised with no `Toaster` mounted two
  seconds later (once), a second `Toaster`, and a toast nothing on screen can
  remove.
- **Verified against the playground** in Chromium, Firefox and WebKit:
  hydration, lifetimes by the real clock, a toast over an open `Dialog`, the
  hotkey and `Tab` from inside the dialog, a client-side navigation, reduced
  motion, a real mouse drag toward the edge and away from it, and 390 px. A real finger is
  Chromium's, through a CDP session; forced colors is Chromium's too.

## Acceptance checklist

- [x] `toast()` shows a toast and returns an id; both call forms work.
- [x] `toast.update`, `toast.dismiss(id)` and `toast.dismiss()` work on
      visible and queued toasts.
- [x] Reusing an `id` replaces in place and restarts the lifetime.
- [x] `maxVisible` is respected; queued toasts appear in order and their
      lifetime starts when shown.
- [x] Default lifetimes follow the table; a toast's `duration` overrides;
      `Infinity` stays.
- [x] Timers pause on hover, on focus inside the region, during a drag and
      while the page is hidden, and resume with the remaining time.
- [x] Each dismiss reason is reported through `ondismiss`;
      `toast.dismiss()` does not fire it.
- [x] An action returning a promise shows loading, dismisses on resolve
      and stays on reject.
- [x] `toast.promise` moves one toast through loading to success or
      failure and returns the original promise, rejection included.
- [x] `dismissible: false` removes the close button, swipe and `Escape`.
- [x] Swipe works by touch and mouse, in the right direction for each
      placement.
- [x] A toast shown while a `Dialog` is open is visible, focusable and
      operable; opening a dialog does not remove existing toasts.
- [x] The hotkey moves focus to the newest toast and back, also while a
      modal is open; it is in the region's name; focus is never taken by a
      toast appearing.
- [x] `Tab` past the last toast returns focus to where it was, inside the
      open modal when there is one.
- [x] Dismissing the focused toast moves focus sensibly.
- [ ] Critical toasts are announced assertively, others politely, each once,
      title and description only, through the announcer, in the screen readers
      of each supported browser; also while a `Dialog` is open.
      Tested: each toast is handed to the announcer once, assertively for
      `critical` and politely otherwise, with its title and description and
      nothing else, also while a `Dialog` is open. Heard on GitHub's runners
      on 2026-12-05, under VoiceOver with WebKit and NVDA with Chromium and
      with Firefox: "Saved", and "Link copied. Anyone with the link can view
      the report.", once each. A critical toast, and one over a dialog, have
      not been heard.
- [x] A toast `<li>` has no live-region role and no `aria-busy`; the list
      reports the right number of items.
- [x] A toast with an action stays until dismissed unless it sets a
      `duration`.
- [ ] Compact viewport: full width, one at a time, clear of safe areas.
      Tested at 390 px in the three browsers: full width, one at a time. The
      region's offsets add the safe-area insets, and it stands above an
      on-screen keyboard by the visible frame, which is tested with the fake
      visual viewport. Not looked at on a phone.
- [x] `toast()` on the server does nothing; two concurrent server requests
      cannot see each other's toasts; the region hydrates without
      warnings.
- [x] Toasts survive a client-side navigation.
- [x] No sliding with reduced motion.

## Open questions

| #   | Question                                                                                               | Leaning                                                                                                                                      |
| --- | ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| TO1 | Tone shorthands such as `toast.critical("…")`?                                                         | No. `tone` in the options is enough and keeps one way to do it.                                                                              |
| TO2 | Should toasts beyond `maxVisible` show as a collapsed stack that expands on hover, instead of queuing? | Queue in 1.0. A stack is a visual refinement that can be added through the same API.                                                         |
| TO3 | Is `F8` the right default hotkey?                                                                      | Built as `F8`. The check for conflicts on macOS keyboards and with screen readers is still to do: neither can be tried on the build machine. |
| TO4 | Should a toast raised on the server (a form action's result) be carried to the client?                 | Not in core. That is a pattern for the forms package or the application, built on `toast()`.                                                 |
