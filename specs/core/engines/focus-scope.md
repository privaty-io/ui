# Focus scope engine

Status: Built (2026-12-03) · Tier 1.0 · Phase 3 · v0: new

Internal. Where focus goes when a layer opens, where it may go while the
layer is open, and where it returns when the layer closes. It implements
the Focus part of the
[overlay contract](../../conventions.md#10-the-overlay-contract).

## Initial focus

When a layer opens, focus moves into it, to the first of:

1. what the component's `initialFocus` prop returns, when it is a function
2. the element inside marked `autofocus`
3. the first focusable element inside
4. the layer's surface itself (which is focusable from script only)

Exceptions, each stated in the component's spec:

| Component                                        | Focus on open                                                                                                                                                                                           |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `Select`, `Combobox`, `MultiSelect` as a popover | Stays on the trigger or input; the list uses an active descendant.                                                                                                                                      |
| The same, in the sheet presentation              | Moves into the sheet, because the trigger outside it is inert: to the search or text field when there is one, else to the list, which then owns the active descendant. Returns to the trigger on close. |
| `Select` with `searchable`                       | The search field.                                                                                                                                                                                       |
| `Menu`                                           | The first item, or the last when opened with `ArrowUp`.                                                                                                                                                 |
| A submenu inside a sheet-presented `Menu`        | Entering it focuses its first item. The back control returns focus to the row it was opened from.                                                                                                       |
| `Tooltip`                                        | Never moves.                                                                                                                                                                                            |
| `Toast`                                          | Never moves.                                                                                                                                                                                            |
| `Drawer`, where the pointer is a finger          | The drawer itself when a text field would be first, as in a sheet. With a mouse, the field.                                                                                                             |
| `ConfirmDialog`                                  | The least destructive action.                                                                                                                                                                           |
| Date pickers                                     | The selected day in the grid, else today, else the first enabled day. Pickers open from their button or a key, never from focusing the field.                                                           |
| `TimePicker`                                     | The selected time in its list, else the nearest one.                                                                                                                                                    |
| Anything with `initialFocus="none"`              | Stays where it was.                                                                                                                                                                                     |

- Focus moved by the engine after a keyboard action shows the focus ring;
  after a pointer action it does not, except on text inputs.
- Moving focus never scrolls the page behind a modal.
- In the sheet presentation, a text input does not receive initial focus
  unless the component exists to type in (a searchable list), so opening a
  sheet does not raise the on-screen keyboard by surprise. When the first
  focusable element is such a text input, the sheet's surface takes focus
  instead, so reading starts at the heading and the fields follow. A
  [`Drawer`](../components/drawer.md#small-screens-and-touch) does the same
  where the pointer is a finger.
- A surface's own close button is never the initial focus while anything
  else inside can take it.

## Containment

| Layer kind   | `Tab` and `Shift+Tab`                                                                                                                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Modal        | Cycle within the layer. Focus cannot reach the page behind by any means.                                                                                                                                                              |
| Popup        | Move through the layer's content in order. Past the last element, focus continues to the element after the trigger in page order; before the first, it returns to the trigger. Leaving closes the popup when `closeOnFocusOut` is on. |
| Hint, notice | Not involved.                                                                                                                                                                                                                         |

- A modal with nothing focusable inside keeps focus on its surface.
- Content that is added to or removed from an open layer is picked up; the
  scope is not a snapshot.
- If the focused element is removed while the layer is open, focus moves
  to the layer's surface, not to the page.
- Nested layers each have their own scope; only the topmost one is active.

## Returning focus

When a layer closes, focus returns to the element that had it when the
layer opened (normally the trigger), with these rules:

- **The return target is the trigger**, recorded when the layer opens, not
  "whatever had focus". Some browsers do not focus a button when it is
  clicked, so the focused element at open time can be something else
  entirely. For the same reason a press on a control inside a layer never
  counts as focus leaving it.
- **For a modal, focus returns when the surface has left the top layer**
  ([presence](presence.md#lifecycle)); until then the trigger is still
  inert.
- **Not when the user moved on.** If the close was caused by focus leaving
  or by a press on another focusable control, focus stays where the user
  put it.
- **When the origin is gone** (removed, disabled, or hidden), focus goes to
  the nearest focusable ancestor of where it was, else to the parent
  layer's surface, else to the document body. It is never left on a
  detached element.
- **`returnFocus={false}`** turns returning off, for flows that move focus
  themselves.
- The focus ring shows on return if the layer was closed by keyboard.
- Returning focus does not scroll the page unless the origin is off
  screen.

## Accessibility

- A modal layer's inertness (see [layers](layers.md#modal-behavior)) keeps
  assistive technology's reading cursor inside it as well as keyboard
  focus.
- The layer surface that may receive focus has a role and an accessible
  name, so landing on it announces something meaningful.

## To verify when building

- Which parts the native modal dialog already provides (containment,
  return) and whether its rules match the ones above in each browser;
  anything that differs is handled by the engine.
- How the focus ring is decided after script-moved focus in each browser,
  and that the keyboard-versus-pointer rule above holds.
- Sequential focus order for a top-layer popup whose DOM position is not
  right after its trigger.
- Focus and "focus left" detection on real Safari (macOS and iOS), where a
  clicked button does not take focus.

## Decisions

- **Focus goes in by default.** A popup you cannot reach without knowing a
  shortcut fails keyboard users; v0's popover left focus on the trigger.
- **Popups are not traps.** `Tab` leaves them in a predictable direction
  instead of cycling, because the page behind is still live.
- **Return focus follows intent.** Yanking focus back to a trigger after
  the user clicked into another field is the most common overlay
  annoyance.
- **No keyboard raised by a sheet opening** unless typing is the point.
- **The engine traps focus itself.** With no native modal dialog underneath,
  `Tab` is handled on the window for the topmost modal: it cycles through the
  surface's tab stops and comes back inside from nowhere. Focus that was on an
  element which has left the page goes to the surface.
- **The press that closes a layer is over before focus goes back.** A press on
  a backdrop takes focus away from everything when it ends, in Chromium and
  Firefox, and would undo a return made at its start.
- **The focus ring follows the last input.** Focus the engine moves is given a
  visible ring after a key and none after a press, in all three engines, by
  `focusVisible` where `focus()` takes it and by the browser's own rule
  elsewhere.

Corrections made while building phase 4 (D30):

- **A text field always shows its ring when the engine moves focus to it**,
  as the rule at the top has it. Chromium and Firefox showed none after a
  press, where the engine had asked for none.
- **A `Tab` that a control inside a popup has handled is left alone.** A
  list with a footer moves focus itself, and the popup's own rule for the
  last tab stop would move it again.
- **Where focus goes on from a trigger is asked of the engine**
  (`tabStopBeside`): the tab stop after it in the page, or before it,
  outside the popup that was opened from it.
- **Whether the last thing the user did was a key can be asked**
  (`usingKeyboard`). A `Menu` moves focus from row to row itself and shows
  a ring only for a key: it asks as it opens, and decides for every move
  after that from the event that caused it.
- **A body that is a tab stop only so that it can be scrolled is not
  where a modal starts** ([layers](layers.md#decisions)). The first focus
  passes over it as it passes over the close button, and takes it only
  when nothing else is there.

Added for `@privaty/ui-layouts`, phase L3:

- **`focusQuietly` and `watchModality` are exported from the main
  entry.** A scaffold moves the focus by itself, to a pane that comes
  into view, and a ring after a tap is wrong there as it is on a modal.
  Safari gives the focus to nothing for a tap, and shows a ring on what a
  script focuses next. A component that calls `focusQuietly` calls
  `watchModality()` in an effect.

## Acceptance checklist

- [x] Initial focus follows the four-step order and every listed exception.
      (The four steps, the close button rule and `initialFocus="none"` are
      tested on `Popover` and `Dialog`. Each exception is tested with its
      component: the choosers, `Menu` and its submenus, `Tooltip`, `Toast`,
      `ConfirmDialog`, the pickers, and a `Drawer` under a finger in
      `layers/first-focus.svelte.test.ts`.)
- [x] Modal: `Tab` cycles; focus cannot reach the page by keyboard,
      pointer or assistive technology.
      By `inert` on the page; no screen reader was run.
- [x] Popup: tabbing past either end leaves in page order and closes it.
      Past the last element it leaves and closes. Before the first it goes back
      to the trigger, and the popup stays open: focus is still on what opened
      it.
- [x] Removing the focused element inside a layer keeps focus in the
      layer.
- [x] Focus returns to the trigger on `Escape`, close button and choosing
      an item.
      Choosing is tested with `ConfirmDialog`'s confirm action; menus come in
      phase 4.
- [x] Focus is not pulled back after a press on another control or after
      tabbing away.
- [x] A removed trigger falls back as specified.
- [x] The focus ring appears after keyboard-caused moves only.
- [x] Opening a non-searchable sheet does not raise the on-screen
      keyboard.
      By the rule that focus does not start in a text field there. No test
      browser has an on-screen keyboard to show it.
- [x] Nested layers restore focus level by level.

## Open questions

None.
