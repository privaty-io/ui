# Later-tier components — outlines

Status: Outline · Tier Later · Phase 6

These thirteen components are in the
[catalogue](../README.md#catalogue) so that nothing is forgotten, but none
of them is scheduled. Each section below is an outline: enough to remember
what the component is, how its API would look in the shared vocabulary, and
what it depends on. A full spec in the
[14-section layout](../../README.md#how-a-component-spec-is-laid-out) is
written when a component is scheduled, and the open points listed here are
settled then. Everything follows [the conventions](../../conventions.md);
an outline only names what is specific.

Contents: [SplitPane](#splitpane) · [SplitButton](#splitbutton) ·
[CommandPalette](#commandpalette) · [RangeSlider](#rangeslider) ·
[PinInput](#pininput) · [ColorPicker](#colorpicker) · [Rating](#rating) ·
[YearPicker](#yearpicker) · [HoverCard](#hovercard) · [Stat](#stat) ·
[CodeBlock](#codeblock) · [Timeline](#timeline) · [Stepper](#stepper)

**Moved** (decided 2026-12-01, D24). Three components that
were outlined here are no longer in this tier:

| Was              | Now                                                                        |
| ---------------- | -------------------------------------------------------------------------- |
| `CopyButton`     | A tier 1.x component with a full spec: [copy-button.md](./copy-button.md). |
| `StatusDot`      | A variant of `Badge`: [`variant="dot"`](./badge.md#variants).              |
| `ProgressCircle` | A variant of `Progress`: [`variant="circle"`](./progress.md#the-circle).   |

## SplitPane

v0: `TileSplit`. Two panes side by side or stacked, with a divider the user
drags to give one of them more room. It is a sizing control and nothing
more (D5, D12): no docking, no rearranging, no popping out, no pane tree
management. Use a plain grid when the proportions are fixed.

| Prop           | Type               | Notes                                                                                             |
| -------------- | ------------------ | ------------------------------------------------------------------------------------------------- |
| `start`, `end` | `Snippet`          | The two panes.                                                                                    |
| `orientation`  | `Orientation`      | `horizontal`: side by side. Default.                                                              |
| `value`        | `number`           | Bindable. Size in px of the sized pane (v0: `size`, renamed because `size` is the shared `Size`). |
| `sizedPane`    | `"start" \| "end"` | Which pane `value` measures; the other takes the rest (v0: `sized`).                              |
| `min`, `max`   | `number`           | Bounds in px, for drag and keys alike.                                                            |
| `resetValue`   | `number`           | What a double press on the divider returns to (v0: `initial`).                                    |
| `label`        | `string`           | Required. Names the divider ("Resize navigation").                                                |

Callbacks: `onvaluechange` while dragging, `onvaluecommit` on release, so a
project can persist the size.

- **Behavior.** The divider is the gutter between the panes with a handle
  that shows on hover and focus, and a hit area wider than it looks.
  Dragging follows the pointer ([gestures](../engines/gestures.md#drag-a-value));
  `Escape` during a drag restores the size.
- **Keyboard.** The divider is a tab stop. Arrows move it by a step,
  `Shift` + arrows by a large step, `Home` and `End` go to `min` and `max`.
- **Accessibility.** ARIA window splitter pattern: a focusable separator
  with `aria-valuenow`, `aria-valuemin`, `aria-valuemax`, `aria-orientation`
  and `aria-controls` for the sized pane.
- **Builds on**: the gestures engine; `--ui-gutter` for the divider width.
- **Open points.** v0's `collapsible` and `collapsedSize` (drag past `min`
  to snap a pane shut) are the closest thing to minimizing; leaning is to
  leave them out, since a collapsing sidebar is the layouts package's
  drawer. Sizes in px or as a share of the container. What happens on a
  compact viewport (leaning: the consumer does not render a split there).

## SplitButton

A button for the main action with an attached button that opens a menu of
alternatives: "Save" with "Save and close", "Save as draft". Use a plain
`Menu` when no action is the obvious default.

| Prop                                                                 | Type        | Notes                                                                       |
| -------------------------------------------------------------------- | ----------- | --------------------------------------------------------------------------- |
| `variant`, `tone`, `size`, `icon`, `loading`, `disabled`, `children` | as `Button` | The main action. `onclick` (and its promise handling) is the main action's. |
| `menu`                                                               | `Snippet`   | The `MenuItem`s of the alternatives.                                        |
| `menuLabel`                                                          | `string`    | Name of the menu button; default from config ("More options").              |
| `open`                                                               | `boolean`   | Bindable. The menu.                                                         |
| `placement`                                                          | `Placement` | Default `"bottom-end"`.                                                     |

- **Behavior.** Two buttons joined into one shape with a divider line.
  While the main action is loading, both parts ignore activation.
- **Keyboard.** Two tab stops. The menu button behaves as a
  [`Menu`](./menu.md) trigger.
- **Accessibility.** A group named by the main action; the second button
  is a menu button with its own name.
- **Builds on**: `Button`, `IconButton`, `Menu`, and `ButtonGroup` for the
  joined look.
- **Open points.** Whether this should be a component at all, or a
  documented composition of `ButtonGroup`, `Button` and `Menu`.

## CommandPalette

A search-driven list of commands in a dialog: type a few letters, pick an
action or a destination. Use a `Menu` for a handful of actions tied to one
button, and `Combobox` for choosing a form value.

| Prop          | Type                                                     | Notes                                                |
| ------------- | -------------------------------------------------------- | ---------------------------------------------------- |
| `open`        | `boolean`                                                | Bindable.                                            |
| `options`     | option contract, plus `shortcut?` and `href?` per option | Grouped with `OptionGroup`.                          |
| `query`       | `string`                                                 | Bindable.                                            |
| `filter`      | as `Select`                                              | `false` for server-side search with `onquerychange`. |
| `loading`     | `boolean`                                                | Results are being fetched.                           |
| `placeholder` | `string`                                                 |                                                      |

Snippets: `option({ option, active, query })`, `empty({ query })`, `footer`.
Callbacks: `onrun(value, { item })` when a command is chosen (not
`oncommand` or `onselect`, both DOM events), `onopenchange`,
`onquerychange`.

- **Behavior.** A modal dialog near the top of the viewport with a search
  field and a list under it. Choosing an item closes the palette and runs
  it; an item with `href` navigates. Matches are marked with
  [`Highlight`](./highlight.md). On a compact viewport it fills the
  screen.
- **Keyboard.** Focus stays in the search field; arrows move the active
  row, `Enter` runs it, `Escape` clears the query, then closes.
- **Accessibility.** A dialog containing an editable combobox with a
  listbox popup that is always open.
- **Builds on**: `Dialog`, the collection engine (active descendant,
  filtering), the `item` recipe, `Kbd` for shortcuts.
- **Open points.** The global shortcut that opens it is the project's to
  bind, or a prop here. Nested pages (choose a command, then its
  argument). Recently used items.

## RangeSlider

Picks a numeric range by dragging two thumbs on one track: a price span, a
year range. Use two `NumberInput`s when exact values matter more than the
gesture.

| Prop                   | Type                             | Notes                                                                          |
| ---------------------- | -------------------------------- | ------------------------------------------------------------------------------ |
| `value`                | `{ start: number; end: number }` | Bindable. Always a full range; never empty.                                    |
| `min`, `max`, `step`   | `number`                         | As `Slider`.                                                                   |
| `minDistance`          | `number`                         | Smallest allowed gap between the thumbs.                                       |
| `startName`, `endName` | `string`                         | Two submitted fields ([field engine](../engines/field.md#form-participation)). |
| `formatValue`          | as [`Slider`](./slider.md)       | Formats each thumb's value text.                                               |
| `orientation`          | `Orientation`                    |                                                                                |

Field contract props apply (group control: `floating` renders as `top`).
Callbacks: `onvaluechange`, `onvaluecommit` on release.

- **Behavior.** Pressing the track moves the nearer thumb. Thumbs stop at
  each other (respecting `minDistance`); they do not cross.
- **Keyboard.** Each thumb is a tab stop with the slider keys: arrows,
  `PageUp`/`PageDown`, `Home`/`End`.
- **Accessibility.** ARIA multi-thumb slider pattern; thumbs are named
  from config ("Minimum", "Maximum") plus the field label, and each
  thumb's bounds follow the other thumb.
- **Builds on**: `Slider` (tier 1.x), the gestures and field engines, the
  formatting engine.
- **Open points.** Whether the thumbs may cross and swap roles. Showing
  the values while dragging.

## PinInput

One box per character, for short codes: a one-time passcode, a
confirmation code. Use `TextInput` for anything longer or of unknown
length.

| Prop     | Type                          | Notes                                                       |
| -------- | ----------------------------- | ----------------------------------------------------------- |
| `value`  | `string`                      | Bindable. Text-like, so empty is `""`.                      |
| `length` | `number`                      | Number of boxes. Default 6.                                 |
| `type`   | `"numeric" \| "alphanumeric"` | Which characters are accepted and which keyboard is raised. |
| `masked` | `boolean`                     | Show dots instead of characters.                            |

Field contract props apply (group control). Callbacks: `onvaluechange` per
character; `onvaluecommit` when the last box is filled, and on blur.

- **Behavior.** Typing fills a box and moves on; `Backspace` clears and
  moves back; pasting a code fills all boxes. Autofill of one-time codes
  from SMS works.
- **Keyboard.** One tab stop; arrows move between boxes.
- **Accessibility.** One labelled control whose value is the whole code,
  not six unnamed inputs.
- **Builds on**: the field engine.
- **Open points.** One real input drawn as boxes (best for autofill, paste
  and screen readers; the leaning) or one input per box. Whether
  completing the code should submit the form.

## ColorPicker

A field showing a color, with a popup to choose one. Use a `Select` or
`RadioGroup` of swatches when only a fixed set is allowed.

| Prop        | Type                | Notes                                                           |
| ----------- | ------------------- | --------------------------------------------------------------- |
| `value`     | `string \| null`    | Bindable. A hex color (`#rrggbb`, or `#rrggbbaa` with `alpha`). |
| `alpha`     | `boolean`           | Adds an opacity slider.                                         |
| `swatches`  | `readonly string[]` | Preset colors offered in the popup.                             |
| `clearable` | `boolean`           | Default `!required`.                                            |

Field contract and overlay contract props apply, as on `Select`.
Callbacks: `onvaluechange` while dragging, `onvaluecommit` on release and
on close.

- **Behavior.** The trigger shows a swatch and the hex text. The popup
  holds a saturation and brightness area, a hue slider, an optional alpha
  slider, a hex text field and the presets. A sheet on compact viewports.
- **Keyboard.** The area is a two-dimensional slider (arrows in both
  axes); sliders and the text field as usual.
- **Accessibility.** Each control in the popup is named and announces its
  value as text, not only as a color.
- **Builds on**: the field, layers, presentation and gestures engines;
  `Slider`, `TextInput`.
- **Open points.** The value format (hex only, or any CSS color including
  wide-gamut ones). An inline panel as its own component. The browser's
  eyedropper where available.

## Rating

Picks a score on a small scale, shown as a row of icons. Also displays a
score read-only (an average). Use `Slider` or `NumberInput` for a wider
scale.

| Prop        | Type             | Notes                                         |
| ----------- | ---------------- | --------------------------------------------- |
| `value`     | `number \| null` | Bindable.                                     |
| `max`       | `number`         | Number of icons. Default 5.                   |
| `step`      | `number`         | `1`, or `0.5` for half steps.                 |
| `icon`      | `IconSource`     | The symbol. Needs a default: see open points. |
| `clearable` | `boolean`        | Choosing the current score again clears it.   |

Field contract props apply (group control). `readonly` shows fractional
values exactly (4.3 of 5).

- **Behavior.** Hovering previews a score; pressing sets it.
- **Keyboard.** A radio group: arrows change the score (selection follows
  focus), one tab stop.
- **Accessibility.** ARIA radio group, as in the practices' rating
  example; each option is named by a config function ("3 of 5"). The
  read-only form is an image with the score as its name.
- **Builds on**: the field and collection engines.
- **Open points.** The default symbol needs a `star` icon added to the
  config table. Whether hover preview is announced.

## YearPicker

A field plus popup for a year, completing the `MonthPicker` and
`WeekPicker` family. Use a `Select` when only a few years are possible.

| Prop         | Type              | Notes                                                                                         |
| ------------ | ----------------- | --------------------------------------------------------------------------------------------- |
| `value`      | `IsoYear \| null` | Bindable. `YYYY`. See open points.                                                            |
| `min`, `max` | `IsoYear`         | In the control's own value format ([calendar engine](../engines/calendar.md#disabled-dates)). |
| `clearable`  | `boolean`         | Default `!required`.                                                                          |

Field and overlay contract props as on [`MonthPicker`](./month-picker.md).

- **Behavior.** One typed `year` segment in the box. The popup shows a
  grid of twelve years with previous and next to move by a block. A sheet
  on compact viewports.
- **Keyboard.** Segment keys in the field; grid arrows, `PageUp` and
  `PageDown` for blocks in the popup.
- **Accessibility.** As `MonthPicker`: a spinbutton segment, a dialog with
  a grid.
- **Builds on**: the segment entry of `DateInput`, the popup of
  `MonthPicker`, the calendar and formatting engines.
- **Open points.** The value as an `IsoYear` string (the leaning:
  consistent with months and weeks, and with what is submitted; needs the
  type added to the calendar engine) or as a `number`.

## HoverCard

A preview of the thing a link points to, shown when the pointer rests on
the link: a user's card, a document summary. Unlike a `Tooltip` it may
contain rich content. Everything in it must also be reachable at the
link's destination. Use `Popover` for content the user is meant to operate.

| Prop                      | Type        | Notes                                                    |
| ------------------------- | ----------- | -------------------------------------------------------- |
| `open`                    | `boolean`   | Bindable.                                                |
| `openDelay`, `closeDelay` | `number`    | Longer defaults than a tooltip's.                        |
| `placement`               | `Placement` | And the other positioning props of the overlay contract. |

Snippets: `trigger({ props, open })`, `children`. Callback: `onopenchange`
with reasons `hover`, `focus`, `escape`.

- **Behavior.** Opens on hover after the delay and on keyboard focus;
  stays open while the pointer is on the trigger or the card. A popup
  layer; never modal.
- **Touch.** No hover exists. Leaning: a long press on the link opens the
  card as a sheet, and a tap follows the link.
- **Accessibility.** There is no established pattern. The card is
  supplementary and is not announced on focus; its content must not be
  the only route to anything.
- **Builds on**: the layers, positioning and presence engines; the
  tooltip's timing; `Popover`'s surface (`popup` recipe).
- **Open points.** Whether keyboard users can move focus into the card.
  The tap equivalent.

## Stat

A headline number with its label: revenue this month, open orders. Use
[`DescriptionList`](./description-list.md) for many small facts.

| Prop            | Type                       | Notes                                                   |
| --------------- | -------------------------- | ------------------------------------------------------- |
| `label`         | `string \| Snippet`        | What the number is.                                     |
| `value`         | `number \| string \| null` | A number is formatted with `formatOptions`.             |
| `formatOptions` | `Intl.NumberFormatOptions` |                                                         |
| `description`   | `string \| Snippet`        | Supporting text under the value.                        |
| `change`        | `number`                   | A change against a reference, shown with its direction. |
| `loading`       | `boolean`                  | Shows a skeleton in place of the value.                 |
| `size`          | `Size`                     |                                                         |

- **Behavior.** Label, large value, optional change and description,
  stacked. The change takes the positive or critical tone from its sign,
  with a way to invert that for figures where down is good.
- **Accessibility.** One group in which label and value are associated;
  the direction of a change is in text, not only in color or an arrow.
- **Builds on**: the formatting engine, `Skeleton`, the tone tokens.
- **Open points.** Direction icons need two new config icons. A
  `StatGroup` for a row of them. A sparkline is out of scope (no charts).

## CodeBlock

Preformatted code or output with a copy action. Use the `<code>` element
for code inside a sentence.

| Prop          | Type                | Notes                                                                 |
| ------------- | ------------------- | --------------------------------------------------------------------- |
| `code`        | `string`            | The text. Also what is copied.                                        |
| `language`    | `string`            | Shown as a caption and exposed as a hook; no highlighting of its own. |
| `title`       | `string \| Snippet` | A file name or caption.                                               |
| `copyable`    | `boolean`           | Default `true`.                                                       |
| `wrap`        | `boolean`           | Wrap long lines instead of scrolling sideways.                        |
| `lineNumbers` | `boolean`           |                                                                       |

Snippet: `children`, to render pre-highlighted markup in place of the plain
`code`.

- **Behavior.** Monospaced text on the sunken surface. Scrolls sideways
  unless `wrap`; scrolls vertically past a maximum height. The copy button
  stays in the corner.
- **Keyboard.** A scrolling block is a tab stop so it can be scrolled with
  the keyboard.
- **Accessibility.** `<pre><code>`; the scrolling region is named. Line
  numbers are not part of the copied or read text.
- **Builds on**: `CopyButton`, `ScrollArea`, `--ui-font-mono`,
  `--ui-sunken`.
- **Open points.** How a project plugs in a syntax highlighter without the
  library bundling one. A maximum-height prop or a token.

## Timeline

A sequence of events in time order: the history of an order, an audit
trail. Use `Stepper` for steps of a flow, and a table for events the user
sorts and filters.

| Prop          | Type                      | Notes                                                                                            |
| ------------- | ------------------------- | ------------------------------------------------------------------------------------------------ |
| `items`       | `readonly TimelineItem[]` | Each: `title`, optional `description`, `time` (an ISO date or date-time), `icon`, `tone`, `key`. |
| `orientation` | `Orientation`             | Default `vertical`.                                                                              |

Snippet: `item({ item })` for an event's content.

- **Behavior.** A marker per event on a connecting line, with the time and
  content beside it. Times are shown through the
  [formatting engine](../engines/formatting.md). Read-only.
- **Accessibility.** An ordered list; each time is a `<time>` element with
  the machine-readable value.
- **Builds on**: the formatting engine, `Icon`, the tone tokens.
- **Open points.** Whether `horizontal` is worth supporting. Grouping by
  day. A pending last event.

## Stepper

Shows progress through a flow with several steps and lets the user go back
to an earlier one: a checkout, a setup wizard. Use
[`Tabs`](./tabs.md) when the sections have no order, and
[`Progress`](./progress.md) when the steps have no names.

| Prop          | Type                     | Notes                                                                    |
| ------------- | ------------------------ | ------------------------------------------------------------------------ |
| `steps`       | `readonly StepperStep[]` | Each: `value: Key`, `label`, optional `description`, `icon`, `disabled`. |
| `value`       | `Key`                    | Bindable. The current step.                                              |
| `orientation` | `Orientation`            | Default `horizontal`.                                                    |
| `linear`      | `boolean`                | Only steps before the current one can be chosen.                         |

Callback: `onvaluechange(value, { step })`.

- **Behavior.** Steps before the current one are shown as done, the
  current one is marked, later ones are muted. It is an indicator and a
  way to jump; the content of each step and any validation between steps
  are the consumer's. On a narrow container it collapses to "Step 2 of 5"
  with the current label.
- **Keyboard.** Steps that can be chosen are buttons in tab order.
- **Accessibility.** A navigation landmark holding an ordered list; the
  current step has `aria-current="step"`; done and upcoming are stated in
  text for screen readers.
- **Builds on**: the `pressable` recipe, `Icon` (`check` for done steps).
- **Open points.** An error state per step. Whether completion is derived
  from position or given explicitly. Panels for step content as part of
  the component.
