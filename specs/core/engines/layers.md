# Layers engine

Status: Approved · Tier 1.0 · Phase 3 · v0: new; v0 leaned on native
behavior separately in each overlay

Internal. Everything that opens above the page goes through this engine:
it puts the surface in the browser's top layer, keeps track of which
overlay is inside which, and decides what closes when. It implements the
State, Layering, Mounting and Dismissal parts of the
[overlay contract](../../conventions.md#10-the-overlay-contract).

## Kinds of layer

| Kind       | Blocks the page | Examples                                                                                             |
| ---------- | --------------- | ---------------------------------------------------------------------------------------------------- |
| **Modal**  | Yes             | `Dialog`, `ConfirmDialog`, `Drawer`, `Sheet`, any popup in its sheet presentation                    |
| **Popup**  | No              | `Popover`, `Menu`, the popups of `Select`, `Combobox` and the pickers, in their popover presentation |
| **Hint**   | No              | `Tooltip`                                                                                            |
| **Notice** | No              | The `Toaster` region                                                                                 |

## The top layer

- Every layer renders in the top layer, in the DOM position where its
  component is written. Nothing is moved to the end of the document.
- Consequences that components and projects can rely on: a layer is never
  clipped by an overflowing, transformed or contained ancestor; it needs
  no z-index; it inherits theme, density and every other token from its
  DOM ancestors; context and events flow as the component tree suggests.
- Later-opened layers are above earlier ones.
- **Notices and announcements stay usable while a modal is open.** A toast
  shown while a dialog is open is visible, can be operated, and is read by
  assistive technology; so is the [announcer](announcer.md). A native modal
  dialog makes everything outside its own subtree inert whatever the
  stacking order, so this needs a deliberate mechanism, chosen in phase 3
  from two: modality built from the top layer plus `inert` on the rest of
  the page, with the notice region and the announcer exempt; or the notice
  region and the announcer moving into the topmost modal while one is
  open. The second is the one exception to "nothing is moved". The
  requirement holds whichever is chosen. Each has a cost that the choice
  must accept:
  - _Own modality._ The modal surfaces are still dialog elements, but the
    engine, not the browser's modal mode, makes the rest of the page inert
    and traps focus. A popup inside an inert ancestor is dead, so the
    engine must mark what is inert precisely and exempt every open layer.
  - _Moving the region._ Toasts then inherit tokens from the dialog's
    position in the DOM, their buttons join the modal's tab cycle, and the
    move repeats for each stacked modal.

## The stack

Open layers form a tree. A layer's parent is the layer it was opened from:
the layer that contains its trigger, or its anchor, or the element that
had focus when it was opened from script.

- **Chains.** A popup opened from inside another popup is its child.
  Opening a popup that is not a descendant of the current popup chain
  closes that chain first: one chain of popups is open at a time.
- **Modals stack.** A modal opened from a modal sits above it; the lower
  one becomes inert until the upper one closes.
- **A popup inside a modal** belongs to that modal. A popup outside it is
  closed when the modal opens.
- **Hints are outside the tree.** A tooltip never closes a popup and is
  never the parent of anything. One hint is visible at a time.
- **Notices are outside the tree.** They do not close, and are not closed
  by, anything else.
- Closing a layer closes its descendants first, innermost first.

## Dismissal

| Cause                                     | Reason          | What closes                                                                                                             |
| ----------------------------------------- | --------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Trigger activated again                   | `trigger`       | That layer.                                                                                                             |
| `Escape`                                  | `escape`        | The topmost layer only. One press, one layer.                                                                           |
| Press outside                             | `outside-press` | Every layer the press is outside of, innermost first.                                                                   |
| Focus leaves                              | `focus-out`     | Each popup that focus has left, where `closeOnFocusOut` is on.                                                          |
| Close control                             | `close-button`  | That layer. Includes the `close()` function a component hands to its snippets (a Done or Cancel button in the content). |
| An item was chosen or an action confirmed | `select`        | That layer, and for menus the whole chain. A `ConfirmDialog` reports its confirm action this way.                       |
| Swipe                                     | `swipe`         | That layer (sheets and drawers).                                                                                        |

Details:

- **A press is "outside"** when it starts outside the layer's surface,
  outside its trigger, and outside all of its descendant layers. Where the
  press ends does not matter, so selecting text from inside a popup and
  releasing outside does not close it.
- **Outside presses on a popup pass through**: the control that was
  pressed receives the press. One press closes the popup and activates the
  thing pressed.
- **Outside presses on a modal** land on the backdrop and go no further.
- **Pressing a layer's own trigger** while it is open closes it and does
  not reopen it.
- **Escape** is consumed by the layer it closes. A component may use the
  first `Escape` for something else (clearing a query) and close on the
  next.
- **The engine handles `Escape` itself**, on the key press, and opts every
  surface out of the browser's own close handling. The browser's handling
  gives neither a reliable refusal (a dialog whose `cancel` event is
  prevented still closes on a later press) nor "carry on to the next
  layer".
- **`Escape` closes a visible tooltip and carries on.** The same press
  also reaches the layer underneath. A tooltip opens on keyboard focus, so
  if it swallowed the key, `Escape` would appear to do nothing on every
  control in a dialog that has a tooltip.
- **Toasts are not layers with `open`.** They leave for their own reasons
  (a timeout, their action, a dismissal), defined in
  [`Toast`](../components/toast.md), not from the table above.
- Each cause can be switched off with its `closeOn…` prop. A close can be
  refused through a function binding on `open`; the layer then stays open
  and nothing else changes.
- **A layer whose trigger or anchor leaves the document closes.**
- **A popup anchored to a point** (a `ContextMenu`) closes when the page
  under it scrolls, since the point it belongs to has moved away. It
  reports `outside-press`.
- `onopenchange` fires for every cause in the table, with its reason, and
  never for a change made through the `open` prop.

## Modal behavior

While at least one modal is open:

- Everything outside the topmost modal is inert: not focusable, not
  clickable, hidden from assistive technology.
- Page scroll is locked without moving the layout (the space of the
  scrollbar is kept). Scrolling inside the modal works, and does not chain
  to the page.
- A backdrop covers the page. It belongs to the modal and is styled by the
  [`backdrop` recipe](../foundations/recipes.md#shared-recipes).
- Focus is trapped ([focus scope](focus-scope.md)).

Popups, hints and notices do none of this.

## Mounting

- A layer's content is mounted when it opens and removed when its exit
  transition has finished ([presence](presence.md)).
- `keepMounted` keeps the content in the DOM while closed: hidden, inert,
  and out of the accessibility tree.
- Nothing about a closed layer is rendered on the server.

## Close reasons

The union every overlay's `onopenchange` draws from:

```ts
type CloseReason =
  | "trigger"
  | "escape"
  | "outside-press"
  | "focus-out"
  | "close-button"
  | "select"
  | "swipe"
  | "hover"
  | "focus";
```

- A component's own reason type (`PopoverCloseReason`, `SelectCloseReason`)
  is the subset that can occur for it.
- The same `reason` field is used when `open` becomes `true`: `trigger` for
  everything opened by activating a trigger.
- `hover` and `focus` belong to hints: a tooltip reports `hover` when the
  pointer arriving or leaving changed it, and `focus` when keyboard focus
  did.

## To verify when building

- Which native mechanism gives each kind its behavior in every supported
  browser: the popover attribute in its manual and hint modes, and
  `<dialog>` opened as modal. In particular: nesting popups opened from
  script (passing the invoker), and controlling a dialog's dismissal.
- Which of the two mechanisms keeps the notice region and the announcer
  operable and audible over a modal (see [The top layer](#the-top-layer)).
  This is the highest-risk item in the overlay phase: build a spike for it
  before the modal components.
- That inert-outside and scroll lock hold on iOS Safari, including with
  the on-screen keyboard open.
- That the platform's back gesture and back button (Android, iOS) close
  the topmost layer, or at least do not leave it open over a changed page,
  once the engine has taken over `Escape` and dismissal.
- That a top-layer element inside a modal dialog is interactive.

## Decisions

- **Top layer, no portal, no z-index scale.** Moving nodes to the document
  end breaks token inheritance, context and event flow, and a z-index
  scale is a negotiation that never ends.
- **One chain of popups.** Two unrelated popups open at once is never what
  the user intended.
- **Outside presses pass through for popups.** It is how native popups
  behave and saves a click.
- **"Outside" is decided at press start.** Deciding on release closes
  popups during text selection and drags.
- **Refusing a close is a binding, not an event to cancel.** One mechanism
  ([conventions §4](../../conventions.md#4-state-and-bindings)).
- **The engine owns dismissal entirely.** v0 mixed the native light
  dismiss of popovers and dialogs with its own handling, and each overlay
  ended up slightly different.

## Acceptance checklist

- [ ] Layers are never clipped by `overflow`, `transform` or `contain` on
      an ancestor.
- [ ] A layer inherits theme and density from where it is written.
- [ ] Nested popups: `Escape` closes one level; a press in the child is
      inside the parent; a press outside both closes both.
- [ ] Opening an unrelated popup closes the current chain.
- [ ] A modal over a modal: the lower one is inert and regains focus when
      the upper closes.
- [ ] A popup inside a modal works; a popup outside closes when the modal
      opens.
- [ ] A tooltip over an open popup does not close it.
- [ ] A toast stays visible and operable above a dialog opened after it.
- [ ] An outside press on a popup activates the pressed control; on a
      modal it does not.
- [ ] Text selection that ends outside does not close.
- [ ] Each `closeOn…` prop disables its cause; a function binding can
      refuse any close.
- [ ] `onopenchange` reports every reason and stays silent for prop
      changes.
- [ ] Modal: page inert, scroll locked without layout shift, in all three
      engines and on iOS.
- [ ] Removing the trigger closes the layer.

## Open questions

| #   | Question                                                         | Leaning                                                                                         |
| --- | ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| L1  | Should a client-side navigation close open popups automatically? | Yes for popups and hints, no for modals and notices. Most are unmounted with their page anyway. |
