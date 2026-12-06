# `@privaty/ui` — core

Status: Approved · the individual specs carry their own status

Core is the base library: the look, the primitives and every general-purpose
component. It is specced and built as a complete library in its own right
(D7). The other packages are built from it later and do not shape it now.

Everything here follows [the conventions](../conventions.md).

## Contents

- [Scope](#scope)
- [How core is layered](#how-core-is-layered)
- [Catalogue](#catalogue)
- [Build phases](#build-phases)
- [Renames from v0](#renames-from-v0)

## Scope

**In core:** design tokens and theming, configuration, the overlay and
collection machinery, and every component that is not specific to one of the
other packages' jobs.

**Left to the other packages** (specced after core):

| Concern                                                                                        | Package               |
| ---------------------------------------------------------------------------------------------- | --------------------- |
| Form state, validation, submission, wiring controls to a form                                  | `@privaty/ui-forms`   |
| Data tables, column definitions, row editing                                                   | `@privaty/ui-tables`  |
| Page shells: frames, headers, sidebars, navigation lists                                       | `@privaty/ui-layouts` |
| Filter bars, search and query state for a list                                                 | `@privaty/ui-query`   |
| The query engine: definitions, the wire format, converters. Not UI; it becomes its own project | `@privaty/query`      |

**Not goals for v1:**

- Window management: popout windows, minimize and maximize, docking,
  rearranging panes (D5).
- Layout and typography components (`Stack`, `Grid`, `Heading`, `Text`).
  Tailwind utilities and the tokens cover these.
- A headless (unstyled) distribution, or support for projects without
  Tailwind.
- Right-to-left layouts, list virtualization, charts, rich-text editing.

**Public surface.** Three entry points in 1.0, and two after it:

| Entry                   | Holds                                                                                              |
| ----------------------- | -------------------------------------------------------------------------------------------------- |
| `@privaty/ui`           | Every component, function and type, as named exports                                               |
| `@privaty/ui/theme.css` | Tokens and Tailwind wiring, imported once per project                                              |
| `@privaty/ui/recipes`   | `defineRecipe` and `useRecipe`: what a sibling package or a project styles its own components with |
| `@privaty/ui/testing`   | Test helpers. After 1.0: nothing is specified for it yet, and nothing built                        |
| `@privaty/ui/locales/*` | Label sets for other languages, Danish first. Optional imports, after 1.0 (D25)                    |

## How core is layered

Each layer uses only the layers above it in this list.

1. **Tokens** — CSS variables: color roles, type, spacing, radius, shadow,
   motion. See [theming](foundations/theming.md).
2. **Recipes and config** — the class recipes that turn tokens into each
   component's skin, and the project-level configuration (locale, labels,
   icons, default props).
3. **Engines** — shared, mostly internal machinery: positioning, layers,
   focus, presence, presentation, gestures, announcements, field wiring, collections,
   calendar, formatting. Each gets a spec because several components depend
   on it behaving one way.
4. **Components** — what consumers use.

The engines are why "custom popups for everything" (D4) is affordable: a
`Select`, a `Menu`, a `DatePicker` and a `Combobox` are the same layer,
focus, positioning and collection machinery with different content.

## Catalogue

Every component core could need, so that nothing is forgotten and the build
order is visible. All of them get a spec; the tier decides when they are
built.

- **Tier** — `1.0`: required for the 1.0 release. `1.x`: follows soon after.
  `Later`: specced, built when a project needs it.
- **Phase** — build order, see [Build phases](#build-phases).
- **Spec** — `—` not started, then `Draft`, `In review`, `Approved`,
  `Built`. `Outline` marks the later-tier components: what each one is, the
  shape of its API and what it depends on are written down
  ([later.md](components/later.md)); the full spec is written when the
  component is scheduled.

Totals: 55 components in tier 1.0, 15 in 1.x (one of which, `Card`, was
decided to be a `Tile` variant), 13 later, plus 9 foundation documents and
11 engines. Two planned components became variants instead: `StatusDot` of
`Badge` and `ProgressCircle` of `Progress`.

The 1.0 tier was 49 at the checkpoint. Six were promoted on 2026-12-01
(D19) because the other packages' 1.0 is built on them: `SkipLink`,
`ScrollArea`, `ToggleButton`, `LoadingOverlay`, `Truncate`, `TagsInput`.

### Foundations

| Name             | What it is                                                                                          | In v0                                | Tier | Phase | Spec                                             |
| ---------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------ | ---- | ----- | ------------------------------------------------ |
| Theming          | The direction: the five levers a project has to change the look                                     | New                                  | 1.0  | 0     | [Approved](foundations/theming.md)               |
| Design tokens    | CSS variables for every visual decision, in light and dark, shipped as `theme.css`                  | New; replaces the hard-coded palette | 1.0  | 0     | [Built](foundations/tokens.md)                   |
| Theme recipes    | Per-component class recipes, overridable and extendable per project                                 | `coreTheme`, reworked                | 1.0  | 0     | [Built](foundations/recipes.md)                  |
| Config           | Locale, labels, icons, default props, recipe overrides, marker policy                               | `setUiConfig`, extended              | 1.0  | 0     | [Built](foundations/config.md)                   |
| Theme switching  | `ThemeProvider`, `ThemeToggle`, `switchTheme`, server-rendering helpers                             | Exists                               | 1.0  | 0     | [Built](foundations/theme-switching.md)          |
| Density          | Ambient comfortable or compact spacing for a region                                                 | Exists as context; moves to tokens   | 1.0  | 0     | [Built](foundations/density.md)                  |
| `cn`             | Class merging                                                                                       | Exists                               | 1.0  | 0     | [Built](foundations/utilities.md#cn)             |
| `Icon`           | Renders an icon at a consistent size and stroke; the icons the library uses itself come from config | New                                  | 1.0  | 0     | [Built](foundations/utilities.md#icon)           |
| `VisuallyHidden` | Content for screen readers only                                                                     | New                                  | 1.0  | 0     | [Built](foundations/utilities.md#visuallyhidden) |

### Engines

| Name         | What it does                                                                                                    | In v0                                          | Tier | Phase | Spec                             |
| ------------ | --------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ---- | ----- | -------------------------------- |
| Field        | Ids, label/description/error wiring, label placements, the hidden form input, reset handling                    | `FieldFrame` plus code in each control         | 1.0  | 2     | [Built](engines/field.md)        |
| Formatting   | Displaying and parsing numbers and dates through `Intl` (public functions)                                      | New                                            | 1.0  | 2     | [Built](engines/formatting.md)   |
| Positioning  | `anchorTo` and `computeAnchorPosition` (public)                                                                 | Exists                                         | 1.0  | 3     | [Built](engines/positioning.md)  |
| Layers       | Opening in the top layer, the overlay stack, dismissal, scroll lock, inert page                                 | New; v0 leans on native behavior per component | 1.0  | 3     | [Built](engines/layers.md)       |
| Focus scope  | Initial focus, focus trap, returning focus                                                                      | New                                            | 1.0  | 3     | [Built](engines/focus-scope.md)  |
| Presence     | Enter and exit transitions, reduced motion                                                                      | New                                            | 1.0  | 3     | [Built](engines/presence.md)     |
| Presentation | Choosing popover or sheet; compact-viewport and pointer detection (`getUiViewport` is public)                   | New                                            | 1.0  | 3     | [Built](engines/presentation.md) |
| Gestures     | Drag and swipe for sheets, sliders and split panes                                                              | Partly (`TileSplit` drag)                      | 1.0  | 3     | [Approved](engines/gestures.md)  |
| Collection   | Option normalization (`toOptions`), keyboard navigation, typeahead, selection                                   | New (`toSelectOptions` exists)                 | 1.0  | 4     | [Built](engines/collection.md)   |
| Calendar     | Date math, month grids, ISO formats (public)                                                                    | Exists                                         | 1.0  | 5     | [Built](engines/calendar.md)     |
| Announcer    | The live regions behind every "announced" statement; `announce` is public. Added after the accessibility review | New                                            | 1.0  | 1     | [Built](engines/announcer.md)    |

### Surfaces and structure

| Name          | What it is                                                                       | In v0                       | Tier        | Phase | Spec                                     |
| ------------- | -------------------------------------------------------------------------------- | --------------------------- | ----------- | ----- | ---------------------------------------- |
| `Canvas`      | The page background that shows through the gutters between tiles                 | `TileCanvas`                | 1.0         | 1     | [Built](components/canvas.md)            |
| `Tile`        | A surface: one pane of a page                                                    | Exists                      | 1.0         | 1     | [Built](components/tile.md)              |
| `TileHeader`  | A tile's title row, with room for actions                                        | `TileTitle`                 | 1.0         | 1     | [Built](components/tile-header.md)       |
| `Divider`     | A separator line, optionally labelled                                            | Exists                      | 1.0         | 1     | [Built](components/divider.md)           |
| `Collapsible` | One section that opens and closes                                                | New                         | 1.0         | 4     | [Built](components/collapsible.md)       |
| `Tabs`        | Switch between panels                                                            | New                         | 1.0         | 4     | [Built](components/tabs.md)              |
| `Accordion`   | A set of collapsibles                                                            | New                         | 1.x         | 6     | [Approved](components/accordion.md)      |
| `Card`        | A grouping surface inside content. Not a component: it is `Tile variant="inset"` | New                         | 1.x         | 1     | [Built](components/card.md)              |
| `Toolbar`     | A row of controls with arrow-key navigation                                      | New                         | 1.x         | 6     | [Approved](components/toolbar.md)        |
| `ScrollArea`  | A scroll container with themed scrollbars                                        | New; tables style their own | 1.0         | 1     | [Built](components/scroll-area.md)       |
| `SplitPane`   | Two panes with a draggable divider                                               | `TileSplit`                 | Later (D12) | 6     | [Outline](components/later.md#splitpane) |

### Actions

| Name             | What it is                                                      | In v0                        | Tier  | Phase | Spec                                          |
| ---------------- | --------------------------------------------------------------- | ---------------------------- | ----- | ----- | --------------------------------------------- |
| `Button`         | Triggers an action                                              | Exists                       | 1.0   | 1     | [Built](components/button.md)                 |
| `IconButton`     | A button showing only an icon, with a required label            | New (v0: `Button` + classes) | 1.0   | 1     | [Built](components/icon-button.md)            |
| `Link`           | Navigates; shares the button's look                             | Exists                       | 1.0   | 1     | [Built](components/link.md)                   |
| `Menu`           | A dropdown of actions: items, checkable items, groups, submenus | New                          | 1.0   | 4     | [Built](components/menu.md)                   |
| `ButtonGroup`    | Buttons joined into one unit                                    | New                          | 1.x   | 6     | [Approved](components/button-group.md)        |
| `ToggleButton`   | A button that stays pressed                                     | New                          | 1.0   | 1     | [Built](components/toggle-button.md)          |
| `ContextMenu`    | A menu on right-click or long-press                             | New                          | 1.x   | 6     | [Approved](components/context-menu.md)        |
| `SplitButton`    | A button with an attached menu of alternatives                  | New                          | Later | 6     | [Outline](components/later.md#splitbutton)    |
| `CopyButton`     | Copies a value and confirms it                                  | New                          | 1.x   | 6     | [Approved](components/copy-button.md)         |
| `CommandPalette` | Search-driven list of commands                                  | New                          | Later | 6     | [Outline](components/later.md#commandpalette) |

### Form controls

All of these follow the [field contract](../conventions.md#8-the-field-contract).

| Name               | What it is                                                                 | In v0                                   | Tier  | Phase | Spec                                       |
| ------------------ | -------------------------------------------------------------------------- | --------------------------------------- | ----- | ----- | ------------------------------------------ |
| `Field`            | The label, description and error frame, for wrapping a custom control      | `FieldFrame`                            | 1.0   | 2     | [Built](components/field.md)               |
| `Fieldset`         | A group of fields with a legend; shared disabled state and label placement | New                                     | 1.0   | 2     | [Built](components/fieldset.md)            |
| `TextInput`        | Single-line text: text, email, URL, phone                                  | `Input`                                 | 1.0   | 2     | [Built](components/text-input.md)          |
| `Textarea`         | Multi-line text that grows with its content                                | Exists                                  | 1.0   | 2     | [Built](components/textarea.md)            |
| `PasswordInput`    | Text input with a reveal toggle                                            | New                                     | 1.0   | 2     | [Built](components/password-input.md)      |
| `SearchInput`      | Text input with a search icon and a clear button                           | New                                     | 1.0   | 2     | [Built](components/search-input.md)        |
| `NumberInput`      | Localized number entry with steppers; no browser spinner                   | Forms `NumberInput` over a native input | 1.0   | 2     | [Built](components/number-input.md)        |
| `Checkbox`         | On/off, including the mixed state                                          | Exists, native box                      | 1.0   | 2     | [Built](components/checkbox.md)            |
| `CheckboxGroup`    | Several checkboxes sharing one array value                                 | New                                     | 1.0   | 2     | [Built](components/checkbox-group.md)      |
| `RadioGroup`       | Pick one, all options visible                                              | New                                     | 1.0   | 2     | [Built](components/radio-group.md)         |
| `Switch`           | On/off that takes effect immediately                                       | New                                     | 1.0   | 2     | [Built](components/switch.md)              |
| `SegmentedControl` | Pick one of a few, shown as joined segments                                | New                                     | 1.0   | 4     | [Built](components/segmented-control.md)   |
| `Select`           | Pick one from a popup list                                                 | Exists as a native `<select>`           | 1.0   | 4     | [Built](components/select.md)              |
| `MultiSelect`      | Pick several from a popup list, shown as tags                              | New                                     | 1.0   | 4     | [Built](components/multi-select.md)        |
| `Combobox`         | Type to filter suggestions                                                 | New                                     | 1.0   | 4     | [Built](components/combobox.md)            |
| `Listbox`          | An always-visible list to select from                                      | New                                     | 1.x   | 6     | [Approved](components/listbox.md)          |
| `TagsInput`        | A free-form list of typed values                                           | New                                     | 1.0   | 4     | [Built](components/tags-input.md)          |
| `Slider`           | Pick a number by dragging                                                  | New                                     | 1.x   | 6     | [Approved](components/slider.md)           |
| `FileInput`        | Choose or drop files; lists what was chosen                                | New                                     | 1.x   | 6     | [Approved](components/file-input.md)       |
| `RangeSlider`      | Pick a numeric range                                                       | New                                     | Later | 6     | [Outline](components/later.md#rangeslider) |
| `PinInput`         | One box per character, for codes                                           | New                                     | Later | 6     | [Outline](components/later.md#pininput)    |
| `ColorPicker`      | Pick a color                                                               | New                                     | Later | 6     | [Outline](components/later.md#colorpicker) |
| `Rating`           | Pick a score                                                               | New                                     | Later | 6     | [Outline](components/later.md#rating)      |

### Date and time

| Name              | What it is                                                    | In v0                                                | Tier  | Phase | Spec                                       |
| ----------------- | ------------------------------------------------------------- | ---------------------------------------------------- | ----- | ----- | ------------------------------------------ |
| `Calendar`        | An inline grid for choosing a day, a week, a range or a month | The `DatePicker`, `WeekPicker`, `MonthPicker` panels | 1.0   | 5     | [Built](components/calendar.md)            |
| `DateInput`       | Typed date entry in segments, no popup                        | New; v0 uses native date inputs                      | 1.0   | 5     | [Built](components/date-input.md)          |
| `DatePicker`      | `DateInput` plus a `Calendar` popup                           | Forms `DatePickerInput`                              | 1.0   | 5     | [Built](components/date-picker.md)         |
| `DateRangePicker` | Start and end date in one control                             | New                                                  | 1.0   | 5     | [Built](components/date-range-picker.md)   |
| `MonthPicker`     | Field plus popup for a month                                  | Panel exists; field is forms `MonthPickerInput`      | 1.0   | 5     | [Built](components/month-picker.md)        |
| `WeekPicker`      | Field plus popup for an ISO week                              | Panel exists; field is forms `WeekPickerInput`       | 1.0   | 5     | [Built](components/week-picker.md)         |
| `TimeInput`       | Typed time entry in segments                                  | New                                                  | 1.0   | 5     | [Built](components/time-input.md)          |
| `TimePicker`      | `TimeInput` plus a popup                                      | New                                                  | 1.0   | 5     | [Built](components/time-picker.md)         |
| `DateTimePicker`  | Date and time in one control                                  | New                                                  | 1.x   | 6     | [Approved](components/date-time-picker.md) |
| `YearPicker`      | Field plus popup for a year                                   | New                                                  | Later | 6     | [Outline](components/later.md#yearpicker)  |

### Overlays

All of these follow the [overlay contract](../conventions.md#10-the-overlay-contract).

| Name            | What it is                                                                 | In v0   | Tier  | Phase | Spec                                     |
| --------------- | -------------------------------------------------------------------------- | ------- | ----- | ----- | ---------------------------------------- |
| `Popover`       | An interactive panel anchored to a trigger                                 | Exists  | 1.0   | 3     | [Built](components/popover.md)           |
| `Tooltip`       | A short hint on hover or focus; also a `tooltip` attachment for plain text | Exists  | 1.0   | 3     | [Built](components/tooltip.md)           |
| `Dialog`        | A modal surface in the center of the screen                                | `Modal` | 1.0   | 3     | [Built](components/dialog.md)            |
| `ConfirmDialog` | Asks before a consequential action                                         | New     | 1.0   | 3     | [Built](components/confirm-dialog.md)    |
| `Drawer`        | A panel that slides in from an edge                                        | New     | 1.0   | 3     | [Built](components/drawer.md)            |
| `Sheet`         | A bottom sheet; also how every popup presents on a compact viewport        | New     | 1.0   | 3     | [Built](components/sheet.md)             |
| `Toast`         | Brief notifications: a `Toaster` region and a `toast()` function           | New     | 1.0   | 6     | [Built](components/toast.md)             |
| `HoverCard`     | A rich preview on hover, with a tap equivalent                             | New     | Later | 6     | [Outline](components/later.md#hovercard) |

### Feedback

| Name             | What it is                                                                        | In v0                      | Tier | Phase | Spec                                   |
| ---------------- | --------------------------------------------------------------------------------- | -------------------------- | ---- | ----- | -------------------------------------- |
| `Spinner`        | Something is in progress                                                          | Exists                     | 1.0  | 1     | [Built](components/spinner.md)         |
| `Skeleton`       | A placeholder shaped like the content that is loading                             | Exists                     | 1.0  | 1     | [Built](components/skeleton.md)        |
| `Badge`          | A small status label                                                              | Exists                     | 1.0  | 1     | [Built](components/badge.md)           |
| `Alert`          | An inline message with a tone, title and optional actions                         | New                        | 1.0  | 1     | [Built](components/alert.md)           |
| `EmptyState`     | What to show when there is nothing to show                                        | New; tables have their own | 1.0  | 1     | [Built](components/empty-state.md)     |
| `Progress`       | A progress bar, measured or indeterminate                                         | New                        | 1.0  | 1     | [Built](components/progress.md)        |
| `LoadingOverlay` | A veil over a region while it reloads                                             | The tables' loading veil   | 1.0  | 3     | [Built](components/loading-overlay.md) |
| `ProgressCircle` | A circular progress indicator. Not a component: it is `Progress variant="circle"` | New                        | —    | —     | [`Progress`](components/progress.md)   |
| `StatusDot`      | A colored dot with a label. Not a component: it is `Badge variant="dot"`          | New                        | —    | —     | [`Badge`](components/badge.md)         |

### Display

| Name              | What it is                                       | In v0                 | Tier  | Phase | Spec                                       |
| ----------------- | ------------------------------------------------ | --------------------- | ----- | ----- | ------------------------------------------ |
| `Kbd`             | A keyboard key                                   | Exists                | 1.0   | 1     | [Built](components/kbd.md)                 |
| `Tag`             | A small labelled token, optionally removable     | New                   | 1.0   | 1     | [Built](components/tag.md)                 |
| `Avatar`          | A person or entity, as image or initials         | New                   | 1.x   | 6     | [Approved](components/avatar.md)           |
| `DescriptionList` | Label and value pairs                            | New                   | 1.x   | 6     | [Approved](components/description-list.md) |
| `Tree`            | A hierarchy that expands and selects             | New                   | 1.x   | 6     | [Approved](components/tree.md)             |
| `Truncate`        | Clips text and offers the full text in a tooltip | Tables do this inline | 1.0   | 3     | [Built](components/truncate.md)            |
| `Highlight`       | Marks the matching part of a text                | New                   | 1.x   | 6     | [Approved](components/highlight.md)        |
| `Stat`            | A headline number with a label                   | New                   | Later | 6     | [Outline](components/later.md#stat)        |
| `CodeBlock`       | Preformatted code with a copy action             | New                   | Later | 6     | [Outline](components/later.md#codeblock)   |
| `Timeline`        | A sequence of events                             | New                   | Later | 6     | [Outline](components/later.md#timeline)    |

### Navigation

| Name          | What it is                               | In v0 | Tier  | Phase | Spec                                   |
| ------------- | ---------------------------------------- | ----- | ----- | ----- | -------------------------------------- |
| `Pagination`  | Move between pages of results            | New   | 1.0   | 6     | [Built](components/pagination.md)      |
| `Breadcrumbs` | Where the current page sits              | New   | 1.x   | 6     | [Approved](components/breadcrumbs.md)  |
| `SkipLink`    | Jump past navigation to the main content | New   | 1.0   | 1     | [Built](components/skip-link.md)       |
| `Stepper`     | Progress through a multi-step flow       | New   | Later | 6     | [Outline](components/later.md#stepper) |

## Build phases

The order follows dependencies: each phase only needs what earlier phases
built.

| Phase | Builds                          | Contents                                                                                                                                                                                                                                  | Unlocks                                  |
| ----- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| 0     | Foundations                     | Tokens and `theme.css`, recipes, config, theme switching, density, `cn`, `Icon`, `VisuallyHidden`                                                                                                                                         | Everything                               |
| 1     | Static components               | The Announcer engine; `ThemeToggle`; `Button`, `IconButton`, `Link`, `Canvas`, `Tile`, `TileHeader`, `Divider`, `Badge`, `Tag`, `Kbd`, `Spinner`, `Skeleton`, `Progress`, `Alert`, `EmptyState`, `ScrollArea`, `SkipLink`, `ToggleButton` | Pages can be laid out and look right     |
| 2     | Field engine and typed controls | Field and Formatting engines; `Field`, `Fieldset`, `TextInput`, `Textarea`, `PasswordInput`, `SearchInput`, `NumberInput`, `Checkbox`, `CheckboxGroup`, `RadioGroup`, `Switch`                                                            | Simple forms                             |
| 3     | Overlay engines and overlays    | Positioning, Layers, Focus scope, Presence, Presentation, Gestures; `Popover`, `Tooltip`, `Dialog`, `ConfirmDialog`, `Drawer`, `Sheet`, `LoadingOverlay`, `Truncate`                                                                      | Every popup, on every screen size        |
| 4     | Collection engine and choosers  | Collection engine; `Select`, `MultiSelect`, `Combobox`, `TagsInput`, `Menu`, `SegmentedControl`, `Tabs`, `Collapsible`                                                                                                                    | Complete forms and toolbars              |
| 5     | Date and time                   | Calendar engine; `Calendar`, `DateInput`, `DatePicker`, `DateRangePicker`, `MonthPicker`, `WeekPicker`, `TimeInput`, `TimePicker`                                                                                                         | Date handling without native inputs      |
| 6     | The rest                        | `Toast`, `Pagination`, then tier 1.x, then later items on demand                                                                                                                                                                          | 1.0 once `Toast` and `Pagination` are in |

The three example specs were chosen to exercise one phase each: `Button`
(phase 1), `Popover` (phase 3) and `Select` (phase 4, and through it the
field, option and overlay contracts together).

A few things cross phases:

- `IconButton` is built in phase 1 and shows its label as a tooltip from
  phase 3, when `Tooltip` exists. The same holds for an icon-only
  `ToggleButton`.
- `Alert` is built in phase 1; its dismissal animates from phase 3, when
  the presence engine exists. Until then it disappears at once.
- `Progress` is built in phase 1 and formats its percentage with
  `Intl.NumberFormat` directly; it does not wait for the formatting engine
  of phase 2.
- The announcer engine is built in phase 1, because `Button`, `Spinner`
  and `Alert` announce. Announcing field errors is phase 2.
- `Tile variant="inset"`, the card, is built with `Tile` in phase 1.
- `ThemeToggle` is an `IconButton`, so it is built in phase 1 and not with
  the rest of theme switching in phase 0.
- `Calendar`'s month and year choosers are `Select`s, so phase 5 depends
  on phase 4, as the order already has it.
- `CheckboxGroup` and `RadioGroup` are built in phase 2 and take options.
  The option types, `toOptions`, normalization and movement over the
  enabled items of a list are built with them, inside the collection
  engine; its focus strategies, typeahead, selection modes, filtering and
  rows are phase 4.
- The choosers of phase 4 mark the matching part of an option's label. The
  matcher is built there, inside the collection engine; the public
  `Highlight` component that exposes it is tier 1.x.

## Renames from v0

v1 is a new major version, so names change where a better one exists (D9).
The table lists the component renames and the prop renames that cut across
components. A rename of one component's own prop is recorded in that
component's Decisions section.

| v0                                                     | v1                              | Why                                                                                                       |
| ------------------------------------------------------ | ------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `Input`                                                | `TextInput`                     | Says which input; matches `NumberInput`, `DateInput`, `PasswordInput`.                                    |
| `FieldFrame`                                           | `Field`                         | It is the field.                                                                                          |
| `Modal`                                                | `Dialog`                        | Matches the element and the ARIA role, and leaves room for `ConfirmDialog`.                               |
| `DatePicker`, `WeekPicker`, `MonthPicker` (panels)     | `Calendar`                      | They are inline calendars. `…Picker` now means a field with a popup.                                      |
| `DatePickerInput` and siblings (forms)                 | `DatePicker` and siblings       | The control people ask for gets the plain name, and lives in core.                                        |
| `TileCanvas`                                           | `Canvas`                        | Shorter; it is not itself a tile.                                                                         |
| `TileTitle`                                            | `TileHeader`                    | It holds a title and actions.                                                                             |
| `TileSplit`                                            | `SplitPane`                     | Describes what it does; it is not tied to tiles.                                                          |
| `toSelectOptions`                                      | `toOptions`                     | Every option-driven component uses it.                                                                    |
| `labelStyle`                                           | `labelPlacement`                | It chooses a position.                                                                                    |
| `errors`, `marker`                                     | `error`, ambient marker policy  | One message is the common case; markers are a form-wide decision.                                         |
| `labelClass`, `inputClass`, …                          | `classes={{ … }}`               | One prop, keyed by part.                                                                                  |
| `lightDismiss`                                         | `closeOnOutsidePress`           | Part of one `closeOn…` family.                                                                            |
| `padding` (positioning)                                | `viewportPadding`               | It was easy to mistake for inner padding.                                                                 |
| `vertical` (`Divider`)                                 | `orientation`                   | One name for direction.                                                                                   |
| `still` (`Tile`)                                       | Removed                         | The hover cue now applies only to tiles that hold something focusable, so there is nothing to switch off. |
| `flush` (`Tile`)                                       | `flush`                         | Kept: it names the feature it turns on.                                                                   |
| `label` (`Tile`)                                       | `title` or `aria-label`         | `label` is the name of a control; a surface has a `title`.                                                |
| `label` (`Divider`)                                    | `children`                      | It is the divider's content.                                                                              |
| `getUiDensity`, `setUiDensity`                         | The `data-ui-density` attribute | Density is a token scope, not a context ([density](foundations/density.md)).                              |
| `engine: "js"` (positioning)                           | `engine: "script"`              | Spelled out.                                                                                              |
| Form and table labels, `resolveMessage` in core config | Moved to their packages         | Each package brings its own strings and settings ([config](foundations/config.md#other-packages)).        |
