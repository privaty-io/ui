# Layers engine

Status: Built (2026-12-03) · Tier 1.0 · Phase 3 · v0: new; v0 leaned on native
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
  stacking order, so no layer is opened in the browser's modal mode:
  modality is the engine's own ([Modal behavior](#modal-behavior)), and the
  notice region and the announcer are exempt from it.
- **A layer is a DOM descendant of where it is written**, so an ancestor's
  `:hover` and `:focus-within` match while the pointer or focus is in the
  layer. A tile that outlines itself when focus is inside it does so while
  a dialog opened from it is open.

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
  closed when the modal opens, except the popups the modal was opened
  from: they are its ancestors, and stay open and inert under it.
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
  outside its trigger, outside the box its trigger stands in where it has
  one (`box`), and outside all of its descendant layers. Where the
  press ends does not matter, so selecting text from inside a popup and
  releasing outside does not close it.
- **Outside presses on a popup pass through**: the control that was
  pressed receives the press. One press closes the popup and activates the
  thing pressed.
- **Outside presses on a modal** land on the backdrop and go no further.
  Only a press of the primary button that starts on the backdrop counts: a
  right-click there closes nothing, and neither does a press on the
  scrollbar of a backdrop that scrolls its dialog.
- **While a modal is on its way out, the keyboard is held.** Focus is back
  where the modal was opened from as soon as it starts to leave, and a key
  pressed before it has left is swallowed: the page it would act on is
  still behind the modal.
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

A modal surface is an element with the dialog role and `aria-modal="true"`,
shown as a manual popover like every other layer. It is not a `<dialog>`,
and nothing is opened in the browser's modal mode: the engine does what
that mode would.

While at least one modal is open:

- Everything outside the topmost modal is inert: not focusable, not
  clickable, hidden from assistive technology. The engine walks from the
  surface up to the document and sets `inert` on what stands beside the
  path, and takes it off again when the modal starts to leave. Until it has
  left, its backdrop goes on taking the presses, its own surface is inert,
  and the page stays locked.
- An element marked `data-layer-exempt` is left out of that, wherever it
  stands. The announcer's regions carry the mark, and so does the notice
  region. One that is in the top layer is put above the modal again when a
  modal opens, so that it is seen and can be pressed. A press on it is not
  an outside press.
- Page scroll is locked without moving the layout (the space of the
  scrollbar is kept). Scrolling inside the modal works, and does not chain
  to the page.
- A backdrop covers the page. It belongs to the modal, is an element of its
  own that enters the top layer just before its surface, and is styled by
  the [`backdrop` recipe](../foundations/recipes.md#shared-recipes). A
  dialog's surface is written inside its backdrop instead, which is then the
  one element in the top layer and what scrolls the dialog
  ([`Dialog`](../components/dialog.md#layout)).
- Focus is trapped ([focus scope](focus-scope.md)).
- An on-screen keyboard makes the visual viewport smaller and leaves the
  layout viewport as it was, and with it every CSS unit and everything that is
  fixed. A browser then pans the visual viewport, to bring the field that has
  focus above the keyboard. Left to that, iOS pans past the end of the page,
  where nothing is drawn. So a modal rides the keyboard: the page is kept
  where it is, and the modal moves.
- While a modal is open the root element carries `--ui-visual-viewport-
  height` and `--ui-visual-viewport-top`: how much can be seen, and where it
  starts. They are not written while the page is pinch-zoomed.
- A modal on an edge of the screen, a sheet or a drawer, is placed and sized
  by both: it stands on the keyboard and is no taller than what is left.
- A modal in the middle, a dialog, takes its room from both and is no smaller
  for it: the room is its backdrop's padding, and the backdrop scrolls the
  dialog as a whole.
- The field that has focus in a modal is kept in sight inside what scrolls
  there, as the visual viewport changes: a sheet's body, a dialog's backdrop.
  It is shown inside the scroller's scroll padding, and at least a small
  margin from its edge. A modal's body has the size of its fade as scroll
  padding, so the field is never shown half faded.
- On iOS, focus on its way to a text field in a modal is put there without
  scrolling, so that the page is not panned for it: iOS draws the page around
  its keyboard and nothing fixed below the end of the layout viewport, and a
  panned page ends in a strip of bare page there. Focus that the keyboard's
  own button drops goes to the surface.
- A finger that starts on a modal or its backdrop never moves the page. A
  drag is judged at its first move: when something under the finger can
  scroll the way the finger goes, it scrolls, and otherwise the browser is
  told not to scroll at all. That holds for a body with nothing to scroll,
  for one at its end, and for a header, a footer and the backdrop. Two
  fingers still zoom, a slider still slides, and a selection can still be
  adjusted by its handles.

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
  The scroll lock does not hold there: see "The page is held still by
  refusing the drag" under Decisions.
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
- **Own modality, not the browser's** (the phase 3 spike). Every modal is a
  manual popover; the engine makes the rest of the page inert, traps focus and
  locks scrolling. The browser's modal mode makes the notice region and the
  announcer inert with everything else, and moving them into the modal would
  give toasts the dialog's tokens and its tab cycle. The cost is that the
  engine has to mark what is inert precisely: it marks siblings along the path
  from the surface to the document, so the modal's own subtree, with every
  layer written inside it, is never under an inert ancestor.
- **A modal surface is a `<div>` with the dialog role, not a `<dialog>`.** A
  `<dialog>` shown as a popover is focused by rules of the browser's own:
  focus went to the close button, and in WebKit after the engine had put it
  where it belongs. The role, `aria-modal` and the name give assistive
  technology the same as the element would.
- **The backdrop is an element, not `::backdrop`.** It is what an outside
  press on a modal is decided by, it takes its classes from a recipe and a
  project's overrides like any other part, and it leaves through the same
  presence mechanism as its surface.
- **Scroll lock is `overflow: hidden` on the root element**, with `scrollbar-
  gutter: stable` for as long as a scrollbar took room there. Nothing is
  measured or padded, so nothing fixed in the page moves either.
- **Exempt regions are marked, not listed.** `data-layer-exempt` on an element
  keeps it out of the inert page; the engine knows neither the announcer nor
  the toaster. An exempt region in the top layer is hidden and shown again
  when a modal opens, which is the only way to put it above a later layer.
- **A modal's focus goes back as the modal starts to leave, not when it has
  left.** The page stops being inert at that moment, so that the trigger can
  take the focus; keys pressed until the modal has left are swallowed, and
  its backdrop is still over the page. Corrected on 2026-12-05. Focus used
  to wait for the way out, with the trigger inert until then. A surface is
  inert from the moment it closes, so the focus stood on the body for the
  length of the transition, and the first thing NVDA said of every dialog
  that was closed was "out of region, blank", in Chromium and in Firefox.
  Only the first phrase after a key was listened to then, so what it said
  once the dialog had left is not known. With the focus back at once NVDA
  says the trigger ("Invite, button, collapsed, opens dialog") and VoiceOver
  does too.
- **The inherited `:hover` and `:focus-within` of an ancestor are left
  alone.** They follow from writing a layer where it belongs, and undoing them
  would take the portal this engine exists to avoid.
- **A region can be held inert, and gives way to a modal inside it.**
  `LoadingOverlay` holds its content this way. Because modality is the
  engine's own, a modal written inside an inert region would be inert with it;
  the engine lifts the region's inertness while the topmost modal stands
  inside it, and that modal isolates the rest. Popups and the hint opened from
  inside a region are closed when it is taken.
- **A layer's kind can be decided as it opens.** A popover is a popup beside
  its anchor and a modal as a sheet; the kind is asked for at each opening and
  held until the layer has closed.
- **A modal follows where the visual viewport is, and not only how tall.** The
  surfaces took its height alone and stood a keyboard's height too high once
  the browser had panned the page for a field. (Correction made while
  building, D30. Found on an iPhone: no test browser has an on-screen
  keyboard.)
- **iOS is known by a property only it has**, `-webkit-touch-callout`, and for
  one thing: there the page shows through around the keyboard while nothing
  fixed is drawn below the layout viewport. Elsewhere the browser pans as it
  likes and the modal follows.
- **The visual viewport is read at its event and again a moment later.**
  WebKit has reported the size first and the place after.
- **No test browser has an on-screen keyboard.** The tests put a fake visual
  viewport in the window's place, and the playground has a page, `/keyboard`,
  that shows what a phone's browser reports beside a field in each modal.
  Safari in the iOS Simulator has one, and `apps/checks` goes through that
  page there with a real touch (`src/ios/keyboard.ts`): it reads what the
  page reports, asks the phone where the sheet, its field and the keyboard
  stand on the screen, and reads the color under the sheet's edge off a
  screenshot. With the handling of the keyboard switched off, as it was
  before it was written, that check fails as an iPhone showed it: the page
  is panned, the sheet stands a keyboard's height too far up, and its field
  is off the screen. It covers the sheet; the other modals, a finger that
  drags, and a real phone's own speed are not in it.
- **Every modal rides the keyboard, each in its own way.** A dialog was first
  sized by the visual viewport, and pressed into what the keyboard left. It
  was then left to the browser, which on iOS pans past the end of the page
  and draws nothing there. It now keeps its size and gets a smaller room,
  and its backdrop scrolls it. A sheet and a drawer stand on the edge the
  keyboard comes from, and are placed and sized. (Corrections made while
  building, D30. Each found on an iPhone.)
- **The page is held still by refusing the drag, not by styles.** The scroll
  lock and `overscroll-behavior` were to keep a finger on a modal from
  moving the page, with `touch-action` on a sheet and a drawer. On an
  iPhone none of them did: with a keyboard up the page is taller than what
  is seen and a finger moves it whatever its overflow says, WebKit hands a
  drag on a scroller that has nothing to scroll on to the page
  ([bug 243452](https://bugs.webkit.org/show_bug.cgi?id=243452)), and a
  `touch-action` stops at the nearest scroller, which is the body. A drawer
  then ran after the visual viewport, a transition behind it, and a dialog
  after the page. A `touchmove` listener on the document, which is not
  passive, now refuses a drag that nothing under the finger scrolls for.
  It is stricter than the browser at the end of a scroller: a drag that
  starts there and turns around scrolls nothing until the finger is lifted.
  (Correction made while building, D30. Found on an iPhone.)
- **What is published is where a fixed element has to stand.** iOS pans past
  the end of the page and then reports a smaller `offsetTop` than is true,
  so the top that is published comes from `visibleFrame`, not from the
  viewport's own number. A drawer placed by the smaller number stood above
  the screen by the difference. (Correction made while building, D30. Read
  off an iPhone.)
- **A modal's place is final when its transition has ended.** A drawer gets
  shorter and a dialog's room does, both in a transition, and the field that
  has focus is looked for again when either has ended. (Correction made
  while building, D30.)
- **Where a place is counted from differs by browser.** By the standard
  `getBoundingClientRect` counts from the layout viewport. WebKit counts from
  the visual viewport once the page is panned or pinched, while `left` and
  `top` of a fixed element count from the layout viewport everywhere.
  `visibleFrame` in `presentation/` gives what can be seen in the coordinates
  of the browser at hand, and where the layout viewport starts in them.
  (Correction made while building, D30. Read off an iPhone.)

- **A modal's body marks and fades its own edges, and is no `ScrollArea`.**
  The frame all modals share draws the body: an edge with more beyond it
  fades, and the header and the footer each keep a part of the padding
  between them and the body (`--ui-modal-gap`), which the body gives up, so
  that what scrolls stays clear of the description and the actions and
  nothing moves at rest. The measuring and the fade are a `ScrollArea`'s
  (`scroll-area/edges.ts`, `edgeFades` in the recipes), shared. The
  component itself is not used: it becomes a tab stop when nothing inside it
  takes focus and wants a name for that, which would change where focus goes
  in every modal that holds text alone. What is left of the body's padding
  is the room a focus ring at its edge needs. (Correction made while
  building, D30. Asked for on 2026-12-03.)
- **A layer can name the box its trigger stands in** (`box` of `Overlay`).
  The trigger of a `Combobox` is its input, and the chevron and the clear
  button stand beside it in the control's box: a press on them is not an
  outside press, or the list would close under the button that opens it.
  (Correction made while building `Combobox`, D30.)
- **What watches a scrolling body observes new content a frame later.** A
  layer inside a modal's body measures its gap with a probe from the report
  of its own `ResizeObserver`, and the body's watcher took that change for
  new content and observed everything again there and then. A browser calls
  that a loop and reports an error on the page. Only a change of the body's
  own children is new content now, and it is observed from the next frame.
  (Found with a `Combobox` in a `Dialog`, D30.)
- **A trigger's props can carry a key handler** (`onkeydown`), and an
  element can be made a layer's trigger without the props
  (`holdTrigger`). `ArrowDown` and `ArrowUp` open a `Menu` from its
  button, and the row of a submenu is the trigger of its layer, with the
  wiring of a menu item and not of a button. (Building `Menu`, D30.)
- **The header of a modal has a place before its title** (`lead` of the
  header). The way back out of a submenu stands there in a menu that is a
  sheet. (Building `Menu`, D30.)
- **A modal's body is a tab stop while the keyboard has no other way to
  scroll it** (was L2). Where the body overflows and holds nothing that
  takes focus, focus is on the header or the footer, and Safari, which
  makes no tab stop of a scroller, leaves the keys nothing to scroll. The
  body is then a tab stop itself, marked `data-scroll-stop`: a group named
  by the modal's title, with a ring inside its edge. It is one in every
  browser, so the order of the keys is the same everywhere. A modal does
  not put its first focus there: that stays on the first control, and the
  body is a last resort as the close button is. The sheet of a `Popover`
  does the same. The sheet of a chooser, a picker or a menu does not: its
  list takes no focus by design, and the keys move through it from the
  trigger or the search field. Checked against the playground in
  Chromium, Firefox and WebKit: `Tab` reaches the body of a dialog of
  text alone, and `PageDown` and the arrow keys scroll it.

## Acceptance checklist

- [x] Layers are never clipped by `overflow`, `transform` or `contain` on
      an ancestor.
- [x] A layer inherits theme and density from where it is written.
- [x] Nested popups: `Escape` closes one level; a press in the child is
      inside the parent; a press outside both closes both.
- [x] Opening an unrelated popup closes the current chain.
- [x] A modal over a modal: the lower one is inert and regains focus when
      the upper closes.
- [x] A popup inside a modal works; a popup outside closes when the modal
      opens.
- [x] A tooltip over an open popup does not close it.
- [x] A toast stays visible and operable above a dialog opened after it.
      `Toaster` is built on a top-layer region marked `data-layer-exempt`:
      tested in its own tests and against the playground in the three
      browsers, for a dialog that opens after the toast and before it.
- [x] An outside press on a popup activates the pressed control; on a
      modal it does not.
- [x] Text selection that ends outside does not close.
- [x] Each `closeOn…` prop disables its cause; a function binding can
      refuse any close.
- [x] `onopenchange` reports every reason and stays silent for prop changes.
- [ ] Modal: page inert, scroll locked without layout shift, in all three
      engines and on iOS.
      Holds in the three engines' tests. On an iPhone a finger on a modal
      moved the page, with a keyboard up and without; a drag that nothing
      scrolls for is now refused. In the iOS Simulator (an iPhone 17 on iOS
      26.5, Safari, a real touch) on 2026-12-05 a finger dragged on a sheet, a
      popover's sheet, both drawers and a dialog leaves the page still, with
      the keyboard up and without, and each is still open after it. On a real
      iPhone the dialog, the sheet and the popover were found right on
      2026-12-03, and the drawer not.
- [x] Removing the trigger closes the layer.

## Open questions

| #   | Question                                                         | Leaning                                                                                         |
| --- | ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| L1  | Should a client-side navigation close open popups automatically? | Yes for popups and hints, no for modals and notices. Most are unmounted with their page anyway. |
