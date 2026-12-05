# Presentation engine

Status: Built (2026-12-03) · Tier 1.0 · Phase 3 · v0: new

Decides how an anchored popup shows itself: as a popover next to its
anchor, or as a modal bottom sheet. It is what makes "custom popups
everywhere, fully responsive" (D4) one mechanism instead of a rule each
component implements. It also holds the library's single definition of a
compact viewport and of a coarse pointer.

Public from this engine: `getUiViewport`. The rest is internal.

## Compact viewport and coarse pointer

| Term           | Definition                                                     |
| -------------- | -------------------------------------------------------------- |
| Compact        | Viewport width below the compact breakpoint (default `40rem`). |
| Coarse pointer | The device's primary pointer is coarse (a finger).             |

The compact breakpoint has one source: the theme breakpoint
`--breakpoint-ui-compact`, declared in `theme.css`
([tokens](../foundations/tokens.md#breakpoint)). Styles use it through the
Tailwind variants it produces, which work in server-rendered markup with no
script. The theme file also publishes the value as the custom property
`--ui-compact-breakpoint` on the root element, derived from the theme
breakpoint, and that is what script reads. Script hands the value to a
media query as it is and never converts units itself.

```ts
function getUiViewport(): {
  readonly compact: boolean;
  readonly coarsePointer: boolean;
};
```

- Called during component initialization. The returned properties are
  reactive.
- Both are `false` on the server and during hydration, and take their real
  values afterwards, so server markup never depends on them.
- **Layout that must be right at first paint uses the CSS variants, not
  this function.** A page shell that hides its sidebar on a phone does it
  with the compact variant, so a phone never shows the desktop layout while
  waiting for script. `getUiViewport` is for behavior that only starts
  after an interaction: which presentation a popup opens in, whether a
  sidebar toggle opens a drawer.
- Other packages and projects use the variants and this function when they
  need the same breakpoint, so nothing defines its own.
- Styles that only need the pointer type use the media query directly and
  need no script.
- Inside the library, a listener that has no business on a page with a
  mouse is added through `whileCoarse`: it is there while the primary
  pointer is a finger, and taken away when it stops being one. The tap that
  opens a [`Truncate`](../components/truncate.md) is listened for that way,
  because NVDA calls text that listens for a click "clickable".

## Choosing a presentation

Applies to every anchored popup: `Popover`, `Menu`, and the popups of
`Select`, `MultiSelect`, `Combobox` and the date and time pickers.
`Tooltip` and `ContextMenu` are covered below.

| `presentation` | Result                                              |
| -------------- | --------------------------------------------------- |
| `"popover"`    | Always anchored.                                    |
| `"sheet"`      | Always a bottom sheet.                              |
| `"auto"`       | A sheet on a compact viewport, a popover otherwise. |

- **Decided at open, held until close.** Rotating a phone or resizing a
  window while a popup is open does not swap its presentation. The next
  opening uses the new answer.
- The result is exposed as `data-presentation` on the surface.
- A popup opened from inside a sheet (a `Select` inside a sheet-presented
  `Popover`) follows the same rule, so on a compact viewport it is a sheet
  above the first one.
- A popup's surface is one element that is shown either anchored or as a
  sheet. Its content is not moved between two elements when the
  presentation differs from one opening to the next, so `keepMounted`
  content keeps its state across presentations.

Exceptions:

| Component     | Rule                                                                                                                       |
| ------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `Tooltip`     | Never a sheet. It does not appear on touch at all.                                                                         |
| `ContextMenu` | A popover at the pointer on fine pointers; a sheet on long-press on coarse ones.                                           |
| `Combobox`    | A sheet moves the text input into the sheet, so the suggestions stay above the on-screen keyboard.                         |
| Submenus      | In a sheet-presented menu, a submenu replaces the sheet's content, with a back control, instead of opening a second sheet. |

## What changes in the sheet presentation

The component's content stays the same. Around it:

| Aspect             | Popover                                          | Sheet                                                                                                    |
| ------------------ | ------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| Layer kind         | Popup                                            | Modal ([layers](layers.md))                                                                              |
| Position           | Anchored ([positioning](positioning.md))         | Bottom edge, full width, up to `--ui-sheet-max-height`                                                   |
| Heading            | Only if the component has a `title`              | The `title`, or the field's `label`                                                                      |
| Close control      | None                                             | A close button, always                                                                                   |
| Dismissal          | Escape, outside press, focus out                 | Escape, backdrop press, close button, swipe down                                                         |
| Focus              | Per component; choosers keep it on their trigger | Inside the sheet, trapped; no keyboard raised unless typing is the point ([focus scope](focus-scope.md)) |
| Rows               | `--ui-item-height`                               | At least `--ui-hit-target` tall                                                                          |
| Scrolling          | The popup scrolls                                | The body scrolls under a fixed heading; search fields and footers stay fixed                             |
| Safe areas         | —                                                | Padded for the home indicator and notches                                                                |
| On-screen keyboard | Popup repositions                                | The sheet stays above it and keeps the focused field visible                                             |

The sheet surface is the [`Sheet`](../components/sheet.md) component's, so
every sheet in a project looks and behaves the same, whether it was written
as a `Sheet` or arrived as a popup's presentation.

How the parts are named and structured in the sheet presentation:

- The popup is presented with the `Sheet`'s chrome. The chrome around its
  content (backdrop, handle, header, title, close button, body, footer) is
  the sheet's, and carries the sheet's part names: `sheet.handle`,
  `sheet.title`, `sheet.close` and so on. A popup component has no parts of
  its own for them, and they are styled through the shared `sheet` recipe.
- The sheet's header also takes a control of the popup's own where it has
  one (the back control of a menu showing a submenu).
- A popup's own `footer` snippet is placed in the sheet's fixed footer
  (`sheet.footer`), so it stays in view while the body scrolls.
- The popup's own surface keeps its name and its content role inside the
  sheet's body: a menu is still `menu` with the menu role, a list is still
  the listbox. The dialog role and the modal behavior belong to the sheet.
  A surface whose role was a dialog (`Popover`) becomes a plain container,
  so there is one dialog, not two.
- Focus moves into the sheet for every component, including the choosers
  that keep focus on their trigger as a popover
  ([focus scope](focus-scope.md#initial-focus)). `Tab` cycles through what
  the sheet holds: the content, a footer, the close button.

## Decisions

- **One switch, in one place.** Each popup component gets sheet behavior
  from this engine and `Sheet`; none implements its own small-screen mode.
- **Width decides, not touch.** A tablet in landscape has room for
  popovers; a narrow desktop window does not. Hit-area sizes are what
  follow the pointer type.
- **Held while open.** Swapping the surface under the user's finger loses
  focus, scroll position and half-typed input.
- **`false` on the server.** Guessing a device from request headers would
  make server and client disagree.
- **`getUiViewport` is public** so the layouts package's sidebar and a
  project's own responsive pieces break at the same width as the popups.
- **Decided before anything of the opening is rendered.** The choice is made
  in the same update that opens the popup, ahead of its markup, so a popup is
  never drawn as a popover first and as a sheet a moment later. (Correction
  made while building, D30: the first version decided as the markup was read,
  one opening late.)
- **The breakpoint is read each time it is needed**, from the property the
  theme publishes on the root, and handed to a media query as it is written. A
  project that changes it at run time is followed without a reload.
- **The test browsers are as wide as a desktop.** Their default viewport is
  narrower than the breakpoint, where every popover is a sheet. The suite sets
  a wide viewport, and a test of the compact case narrows it for itself.
- **What can be seen of the page is asked here as well.** `visibleFrame` is
  the visual viewport in the coordinates `getBoundingClientRect` uses, with
  where the layout viewport starts in them. Browsers differ in that: WebKit
  counts an element's place from the visual viewport once the page is panned
  or pinched, the others from the layout viewport. Positioning, the layers
  engine and `LoadingOverlay` each compared places with
  `visualViewport.offsetTop` and were an offset out in WebKit. (Correction
  made while building, D30. Read off an iPhone.)
- **Where WebKit counts from the visual viewport, what is seen starts at
  zero.** It was first the layout viewport's start plus `offsetTop`, which is
  zero as long as `offsetTop` is true. iOS pans past the end of the page and
  then reports less than it panned, while a fixed element still says where
  the layout viewport is. (Correction made while building, D30. Read off an
  iPhone.)

## Acceptance checklist

- [x] `auto` gives a sheet below the breakpoint and a popover at or above it,
      for every anchored popup component. (Tested where a presentation is
      drawn: `Popover`, the popup of the choosers on `Select` and `Combobox`,
      `Menu`, and the popup of the pickers on `DatePicker`, `DateRangePicker`
      and `TimePicker`. `MultiSelect`, `MonthPicker` and `WeekPicker` are
      drawn by the same code.)
- [x] Overriding `--breakpoint-ui-compact` in a project's stylesheet moves
      the switch for the CSS variants and for script alike.
      The value script reads is derived from the theme breakpoint by the
      stylesheet itself. Tested: script and the variant switch at the same
      width, and script follows the published value.
- [x] The presentation does not change while a popup is open.
- [x] `presentation="popover"` and `"sheet"` force the choice at any
      width.
- [x] `data-presentation` reports the result.
- [ ] Every row of the popover-versus-sheet table holds for `Popover`,
      `Menu`, `Select` and `DatePicker`. (Holds for `Popover`, but for the
      safe areas and the on-screen keyboard, which no test browser has.
      `Menu`, `Select` and `DatePicker` are built on the same sheet and
      tested as sheets; their rows of the table were not gone through one by
      one.)
- [ ] The listed exceptions behave as written. (`Tooltip`, `Combobox`, whose
      text field is in the sheet, and submenus, which stand in the menu's
      place with a way back, hold in their tests. `ContextMenu` is tier 1.x.)
- [x] `getUiViewport` is `false`/`false` on the server and during
      hydration, then correct, with no hydration warning.

## Open questions

| #   | Question                                                                                | Leaning                                                             |
| --- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| PR1 | Should short viewports (a phone in landscape) count as compact even when they are wide? | No in 1.0: width only. Revisit with real devices in the playground. |
