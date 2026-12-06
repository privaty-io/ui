# Conventions

Status: Approved · applies to every library in the family, core first.

These are the rules every component follows. A component spec only describes
what is specific to that component; anything it does not mention behaves as
written here. If a spec needs to break a rule, it says so in its Decisions
section, with the reason.

## Contents

1. [Principles](#1-principles)
2. [Naming](#2-naming)
3. [The shared vocabulary](#3-the-shared-vocabulary)
4. [State and bindings](#4-state-and-bindings)
5. [Content and snippets](#5-content-and-snippets)
6. [The element contract](#6-the-element-contract)
7. [Styling hooks](#7-styling-hooks)
8. [The field contract](#8-the-field-contract)
9. [The option contract](#9-the-option-contract)
10. [The overlay contract](#10-the-overlay-contract)
11. [Responsive and touch](#11-responsive-and-touch)
12. [Accessibility baseline](#12-accessibility-baseline)
13. [Language and formats](#13-language-and-formats)
14. [Server rendering](#14-server-rendering)
15. [Platform and dependencies](#15-platform-and-dependencies)
16. [Definition of done](#16-definition-of-done)

## What this fixes

The rules below are written against real inconsistencies in v0. The main
ones:

| In v0                                                                                                                               | In v1                                                                                                   |
| ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Per-part classes are named after elements: `labelClass`, `inputClass`, `selectClass`, `textareaClass`, `markerClass`, `tableClass`  | One `classes` prop keyed by documented part names ([§6](#6-the-element-contract))                       |
| Direction is a boolean on `Divider` (`vertical`) and an enum on `TileSplit` (`orientation`)                                         | Always `orientation` ([§3](#3-the-shared-vocabulary))                                                   |
| The color/style axis is `variant` on `Button` and `tone` on `Badge`                                                                 | Two separate axes with fixed meanings: `variant` and `tone`                                             |
| `label` is a field label on `Input`, an accessible name on `Tile`, and visible text on `Divider`                                    | `label`, `title` and `children` have one meaning each                                                   |
| The floating label works on `Input` only                                                                                            | Every control with a box supports it; elsewhere it falls back predictably ([§8](#8-the-field-contract)) |
| Each overlay hands its trigger a different prop bag, and finds its anchor through a wrapper element                                 | One trigger contract ([§5](#5-content-and-snippets))                                                    |
| Dismissal is `lightDismiss` on `Modal` and not configurable on `Popover`                                                            | One `closeOn…` family ([§10](#10-the-overlay-contract))                                                 |
| Pickers report changes with `onselect`, inputs with nothing, tables with `ondelete`/`onsuccess`                                     | Every bindable prop has one matching change callback ([§4](#4-state-and-bindings))                      |
| `Button`, `Tile` and `Input` forward unknown props; `Badge`, `Divider`, `Popover`, `Modal` and the pickers do not                   | Every component forwards them to one documented element                                                 |
| No `size` prop anywhere; density reaches `Input`, `Select` and `Textarea` only                                                      | `size` on every sized component, defaulted from ambient density                                         |
| "Nothing selected" is `""`, `undefined` or `false` depending on the component                                                       | One empty value per kind of control                                                                     |
| `Input` (core) vs `TextInput` (forms); `DatePicker` is an inline calendar while the real picker field is `DatePickerInput` in forms | Names say what the thing is ([§2](#2-naming))                                                           |
| No way to get at a component's element                                                                                              | `ref` on every component                                                                                |
| The palette is hard-coded in class strings (`stone-*` plus `dark:`), so a project cannot rebrand                                    | Tokens and overridable recipes ([theming](core/foundations/theming.md))                                 |

## 1. Principles

1. **One concept, one name, one behavior.** If two components share a
   concept, they share the prop name, its type, its default and what it
   does. Section 3 is the dictionary.
2. **Props first.** The common case is one tag with props and bindings.
   Plain props and option data cover normal customization. Snippets are the
   escape hatch. Named child components exist only where the consumer
   inherently authors the structure.
3. **HTML's names where HTML has the concept** (`disabled`, `readonly`,
   `required`, `name`, `value`, `checked`, `open`, `placeholder`), ARIA's
   names for states HTML lacks (`pressed`, `expanded`, `selected`), our own
   names only for what neither has.
4. **Native underneath, custom on the surface.** Components use native
   platform mechanisms (the popover attribute, `<dialog>`, anchor
   positioning, real form inputs) for the mechanics, and never show
   browser-drawn UI: no native pickers, select popups, validation bubbles or
   `title` tooltips.
5. **Everything works everywhere by default.** Keyboard, screen readers,
   touch, small screens, light and dark, server rendering. None of these is
   an option to switch on.
6. **Skin is data.** Every visual decision lives in tokens and theme recipes
   that a project can override. Mechanics (positioning, focus, measurement,
   layering) live in components and are not themeable.

## 2. Naming

**Components** are PascalCase nouns. A family shares a prefix: `Menu`,
`MenuItem`, `MenuGroup`. No dot-namespaces (`Menu.Item`).

The last word says what kind of thing it is:

| Suffix    | Meaning                                       | Examples                                |
| --------- | --------------------------------------------- | --------------------------------------- |
| `…Input`  | Typed entry in a box, no popup                | `TextInput`, `NumberInput`, `DateInput` |
| `…Picker` | A box plus a popup to choose from             | `DatePicker`, `TimePicker`              |
| `…Group`  | Several of the same control sharing one value | `CheckboxGroup`, `RadioGroup`           |
| `…Button` | Something that is pressed                     | `IconButton`, `ToggleButton`            |
| `…Dialog` | A modal surface                               | `ConfirmDialog`                         |

**Props**

- Our own props are camelCase: `labelPlacement`, `closeOnEscape`.
- A prop that is an HTML attribute keeps the HTML spelling, as
  `svelte/elements` types it: `readonly`, `maxlength`, `autocomplete`,
  `tabindex`.
- A boolean names the feature it turns on (`clearable`, `searchable`,
  `closeOnEscape`). Negative names are limited to HTML's own (`disabled`,
  `readonly`).
- Where a third state is conceivable, the prop is an enumeration, not a
  boolean: `orientation`, `size`, `presentation`.
- No prop exists for what one Tailwind utility on `class` already does
  (width, margin, alignment within the parent).

**Callbacks** are `on` plus a lowercase event name, like DOM handlers:
`onvaluechange`, `onopenchange`.

**Snippets** are named after the part they render: `icon`, `leading`,
`option`, `empty`, `footer`, `trigger`.

**Types** are exported next to their owner and prefixed with it:
`ButtonVariant`, `SelectCloseReason`. Types shared across components are
unprefixed and listed in section 3: `Size`, `Tone`, `Placement`.

**Styling hooks** use the `data-ui` attribute and `--ui-…` custom
properties ([§7](#7-styling-hooks)).

**Built-in strings** are read from config as `labels.<component>.<key>`
([§13](#13-language-and-formats)).

## 3. The shared vocabulary

This is the dictionary. A component that has one of these concepts uses
exactly this name, type and meaning. A component never uses one of these
names for something else.

### Shared types

```ts
type Size = "sm" | "md" | "lg";
type Tone = "neutral" | "accent" | "info" | "positive" | "warning" | "critical";
type Orientation = "horizontal" | "vertical";
type Density = "comfortable" | "compact";

type Side = "top" | "right" | "bottom" | "left";
type Alignment = "start" | "end";
type Placement = Side | `${Side}-${Alignment}`;

type Presentation = "auto" | "popover" | "sheet";
type LabelPlacement = "top" | "start" | "end" | "floating" | "hidden";

/** Identifies one item of a set: a tab, an accordion item, a tree node, a row. */
type Key = string | number;

/** Which heading element a component's title renders as. */
type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** Used by every control that shows a time. */
type HourCycle = 12 | 24;
type TimeGranularity = "minute" | "second";

/** Any Svelte component that renders one icon and accepts `class`. */
type IconSource = Component<{ class?: ClassValue }>;
```

A component may support a subset (a `Button` has two tones, not six) but
never different words for the same thing.

### Value and state

| Concept                                                           | Prop                  | Type                               | Notes                                                                                                                                                                                    |
| ----------------------------------------------------------------- | --------------------- | ---------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The data a control holds                                          | `value`               | per control                        | Bindable. Empty values in [§4](#4-state-and-bindings).                                                                                                                                   |
| What a form reset returns to                                      | `defaultValue`        | same as `value`                    | Form controls only.                                                                                                                                                                      |
| On/off state of a checkbox or switch                              | `checked`             | `boolean`                          | Bindable. Reset target is `defaultChecked`.                                                                                                                                              |
| Mixed state of a checkbox                                         | `indeterminate`       | `boolean`                          | Bindable.                                                                                                                                                                                |
| On/off state of a toggle button                                   | `pressed`             | `boolean`                          | Bindable.                                                                                                                                                                                |
| Whether one thing is open                                         | `open`                | `boolean`                          | Bindable. Popups, dialogs, drawers, a single collapsible.                                                                                                                                |
| Which items of a set are open                                     | `expanded`            | `Key[]`                            | Bindable. Accordion items, tree nodes, expandable rows.                                                                                                                                  |
| Which items of a data collection are selected                     | `selected`            | `Key[]`                            | Bindable. Tree, lists, rows. A form-like choice uses `value` instead.                                                                                                                    |
| What identifies one item within its set                           | `value` (on the item) | `Key`                              | `Tab`, `AccordionItem`, `MenuRadioItem`, and the nodes of a `Tree`'s data. The set's state (`value`, `expanded`, `selected`) refers to it.                                               |
| Search text                                                       | `query`               | `string`                           | Bindable.                                                                                                                                                                                |
| Whether several can be chosen or open at once                     | `multiple`            | `boolean`                          | HTML's name. `Listbox`, `FileInput`, `Accordion`. Where the value type changes with it and the rendering differs a lot, it is a separate component instead (`Select` and `MultiSelect`). |
| How a collection selects, when "not at all" is one of the answers | `selectionMode`       | `"none" \| "single" \| "multiple"` | `Tree`, and data collections such as a table. An enumeration because there are three states.                                                                                             |

### Control state

| Concept                              | Prop       | Type                | Notes                                                                                                                                            |
| ------------------------------------ | ---------- | ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Cannot be used at all                | `disabled` | `boolean`           | See the table in [§4](#disabled-readonly-and-loading).                                                                                           |
| Can be read and focused, not changed | `readonly` | `boolean \| "busy"` | Works on every form control, not only text inputs. `"busy"`: for the moment only, and drawn as without it ([field](core/engines/field.md#busy)). |
| Must have a value                    | `required` | `boolean`           |                                                                                                                                                  |
| Currently failing validation         | `invalid`  | `boolean`           | Defaults to "an `error` is present".                                                                                                             |
| Busy; activation is ignored for now  | `loading`  | `boolean`           |                                                                                                                                                  |

### Text and content

| Concept                                   | Prop                  | Type                          | Notes                                                                                                                                                                                                                                                             |
| ----------------------------------------- | --------------------- | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The name of a control                     | `label`               | `string \| Snippet`           | Always the accessible name. Visible unless placed `hidden`.                                                                                                                                                                                                       |
| Where the label sits                      | `labelPlacement`      | `LabelPlacement`              |                                                                                                                                                                                                                                                                   |
| Supporting text under a control or title  | `description`         | `string \| Snippet`           |                                                                                                                                                                                                                                                                   |
| Validation message(s)                     | `error`               | `string \| readonly string[]` |                                                                                                                                                                                                                                                                   |
| Hint shown while empty                    | `placeholder`         | `string`                      | Never a substitute for a label.                                                                                                                                                                                                                                   |
| Visible heading of a surface              | `title`               | `string \| Snippet`           | Dialog, drawer, popover, tile, alert. Names the surface.                                                                                                                                                                                                          |
| Which heading element a component renders | `headingLevel`        | `HeadingLevel`                | On components that render a heading of the document outline (`Tile`, `TileHeader`, `EmptyState`, `Accordion`). The right level depends on the page, so it is a prop with a per-component default. Headings inside a modal surface (`Dialog`, `Drawer`) are fixed. |
| Main content                              | `children`            | `Snippet`                     |                                                                                                                                                                                                                                                                   |
| Leading icon                              | `icon`                | `IconSource`                  |                                                                                                                                                                                                                                                                   |
| Trailing icon                             | `trailingIcon`        | `IconSource`                  |                                                                                                                                                                                                                                                                   |
| Free content before / after a box's value | `leading`, `trailing` | `Snippet`                     | Box controls. Not `prefix`/`suffix`: `prefix` is an HTML attribute.                                                                                                                                                                                               |
| The element that opens an overlay         | `trigger`             | `Snippet`                     | See [§5](#the-trigger-snippet).                                                                                                                                                                                                                                   |

### Appearance

| Concept                         | Prop          | Type                                | Notes                                                                                                          |
| ------------------------------- | ------------- | ----------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| Visual emphasis or style family | `variant`     | per component                       | For example `primary`, `secondary`, `ghost`, `text`.                                                           |
| Meaning carried by color        | `tone`        | subset of `Tone`                    | Independent of `variant`: a critical ghost button is `variant="ghost" tone="critical"`.                        |
| Physical size                   | `size`        | `Size`                              | Default comes from ambient density. Same `size` means same height across controls.                             |
| Axis                            | `orientation` | `Orientation`                       |                                                                                                                |
| Edge a surface is attached to   | `side`        | `Side`                              | `Drawer`. Anchored overlays use `placement` instead.                                                           |
| Classes for the root element    | `class`       | `ClassValue`                        | Merged after theme classes, so it wins.                                                                        |
| Classes for named parts         | `classes`     | `Partial<Record<Part, ClassValue>>` | Keys are the part names in the spec's Anatomy table, in camelCase (`trailingIcon` for `button.trailing-icon`). |

### Overlay

| Concept                                       | Prop                  | Type           | Default       |
| --------------------------------------------- | --------------------- | -------------- | ------------- |
| Preferred position relative to the anchor     | `placement`           | `Placement`    | per component |
| Gap between anchor and overlay, in px         | `offset`              | `number`       | from theme    |
| Flip to the opposite side when out of room    | `flip`                | `boolean`      | `true`        |
| Slide along the edge to stay on screen        | `shift`               | `boolean`      | `true`        |
| Minimum distance kept from viewport edges, px | `viewportPadding`     | `number`       | `8`           |
| Overlay is at least as wide as its anchor     | `matchAnchorWidth`    | `boolean`      | per component |
| Anchored popup or bottom sheet                | `presentation`        | `Presentation` | `"auto"`      |
| Escape closes it                              | `closeOnEscape`       | `boolean`      | `true`        |
| Pressing outside closes it                    | `closeOnOutsidePress` | `boolean`      | `true`        |
| Focus leaving closes it                       | `closeOnFocusOut`     | `boolean`      | per component |
| Choosing an item closes it                    | `closeOnSelect`       | `boolean`      | per component |
| Keep content mounted while closed             | `keepMounted`         | `boolean`      | `false`       |

### Element

| Concept                               | Prop   | Type                  | Notes                                        |
| ------------------------------------- | ------ | --------------------- | -------------------------------------------- |
| The component's main DOM element      | `ref`  | `HTMLElement \| null` | Bindable. See [§6](#6-the-element-contract). |
| Id of the element assistive tech sees | `id`   | `string`              | Generated when omitted.                      |
| Form field name                       | `name` | `string`              | Makes the control submit with a form.        |

## 4. State and bindings

### Three ways to hold state

Every piece of state a consumer might care about is a bindable prop. That
gives three modes with one API:

| Mode            | How                                                       | Who owns the state                                                                                                                                                  |
| --------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Let it be       | Do not pass the prop, or pass a plain starting value      | The component. `open={true}` without `bind:` is just the starting state. An expression instead of a constant is applied again whenever what it reads changes.       |
| Share it        | `bind:value={x}`                                          | Both sides see every change.                                                                                                                                        |
| Control it      | A function binding: `bind:value={get, set}`               | The consumer. `set` can transform or refuse a change.                                                                                                               |
| Pass and listen | `value={x}` with `onvaluechange` updating `x`, no `bind:` | The consumer keeps its own copy in step. The control shows what it is given, reports edits through the callback, and follows the prop when the consumer changes it. |

The last mode exists because a binding cannot be part of a spread of props,
and a forms layer wires controls by spreading. It cannot refuse a change;
that needs a function binding.

There are no separate `defaultOpen`-style props. The only "default" props
are `defaultValue` and `defaultChecked` on form controls, because a form
reset needs a target that can differ from the current value.

Rules for components:

- **The prop is the source of truth.** A component writes the bindable prop
  and renders from the prop. It keeps no private copy. If a consumer's
  setter refuses a write, the component shows the old value. A control
  built on a native checkbox or radio writes the element's state back after
  a refused write, since the element has already toggled.
- **State over methods.** Anything expressible as bindable state is state:
  there is no `show()`/`hide()`. Exported methods are reserved for things
  that are genuinely imperative, such as `focus()`.

### Change callbacks

Every bindable prop `x` has one matching callback `onxchange`:

| Bindable   | Callback                           |
| ---------- | ---------------------------------- |
| `value`    | `onvaluechange(value, detail)`     |
| `checked`  | `oncheckedchange(checked, detail)` |
| `pressed`  | `onpressedchange(pressed, detail)` |
| `open`     | `onopenchange(open, detail)`       |
| `expanded` | `onexpandedchange(keys, detail)`   |
| `selected` | `onselectedchange(keys, detail)`   |
| `query`    | `onquerychange(query, detail)`     |

- The new value comes first, so the simple case is `onvaluechange={save}`.
- `detail` is an object. It carries context such as `reason` (why an overlay
  closed) or `option` (the chosen option). Fields can be added later without
  breaking callers.
- A callback fires **only for changes the user caused**, immediately after
  the component writes the prop. It does not fire when the consumer changes
  the prop.
- `onvaluecommit(value, detail)` additionally fires when a value is
  _settled_: on blur or Enter for typed input, on release for a slider. For
  controls with no in-between state (a select, a checkbox) it fires together
  with the change. Every value control has both, so a forms layer can
  validate "on commit" without knowing which control it is talking to.
  A typed control commits only what its user changed: a value that differs
  from the one it had when the user began to change it. Tabbing through an
  untouched field commits nothing, and neither does leaving a field whose
  value came through the prop. A spec
  may narrow when its control commits (a `SearchInput` commits on Enter and
  on clear, not on blur).

Native DOM events are not wrapped. `onclick`, `onkeydown`, `onfocus`,
`oninput` and the rest reach the target element untouched through rest
props ([§6](#6-the-element-contract)).

### Empty values

| Kind of control                               | Empty value                  |
| --------------------------------------------- | ---------------------------- |
| Text-like (`TextInput`, `Textarea`, …)        | `""`                         |
| Any other single value (select, date, number) | `null`                       |
| Multiple values                               | `[]`                         |
| A range                                       | `{ start: null, end: null }` |
| A toggle                                      | `false`                      |

Components always _write_ the empty value from this table. On input they
also accept `undefined` as empty, so `let x = $state()` with `bind:value`
works. For that reason no bindable prop has a fallback value in its
declaration: Svelte refuses to bind `undefined` to a prop that has one, and
that applies to `ref`, `open`, `checked`, `page` and the rest as much as to
`value`. The Default column of a props table says what `undefined` is read
as.

### Disabled, readonly and loading

These three mean the same thing on every component:

|            | Focusable | Can be changed or activated | Submitted with a form | Announced as |
| ---------- | --------- | --------------------------- | --------------------- | ------------ |
| `disabled` | No        | No                          | No                    | disabled     |
| `readonly` | Yes       | No                          | Yes                   | read-only    |
| `loading`  | Yes       | No, for now                 | Yes                   | busy         |

Carried over from v0: never switch a control to `disabled` to lock it
during a submit. Disabled controls drop out of the submitted data. Use
`readonly` or `loading`. A form control that is locked only for the
moment takes `readonly="busy"`: it takes no edits and is drawn as it was
([field](core/engines/field.md#busy)).

`loading` in this table is about the control itself: a button whose action
is running, a switch whose change is being saved. On a control that shows
fetched data (the options of a `Select` or `Combobox`, the results of a
`SearchInput`), `loading` means the data is on its way: the control shows
that and stays fully usable. Each spec says which of the two it is.

## 5. Content and snippets

### Text or snippet

A content prop that is usually plain text (`label`, `description`, `title`)
accepts a string or a snippet. The string is the normal case; the snippet is
there for the day a label needs a badge next to it.

Icon props take a component (`icon={TrashIcon}`), not a snippet, so the
library can size and color every icon the same way.

### Snippet rules

- **One argument, always an object.** `option({ option, selected, active })`,
  never positional arguments. New fields can be added without breaking
  existing snippets.
- **Both ways of passing work** (D3). A spec shows both where it has a
  snippet a project is likely to define once and reuse:

  ```svelte
  <!-- inline -->
  <Select {options} bind:value>
    {#snippet option({ option })}
      <Flag code={option.value} /> {option.label}
    {/snippet}
  </Select>

  <!-- as an attribute, defined once and reused -->
  {#snippet countryOption({ option })}
    <Flag code={option.value} /> {option.label}
  {/snippet}

  <Select {options} bind:value option={countryOption} />
  ```

- **A snippet is never the only way to do something common.** If most uses
  of a component would need the same snippet, that case becomes a prop or a
  field on the option data instead (an option's `icon` and `description`,
  for example).
- A component with snippet props never has another prop called `children`
  with a different meaning; `children` is always the main content.

### The trigger snippet

Components that are opened from a consumer-provided element (`Popover`,
`Menu`, `ContextMenu`, `Dialog`, `ConfirmDialog`, `Drawer`, `Sheet`,
`Tooltip`, and `Collapsible` for a custom trigger) take a `trigger`
snippet. It always has the same shape:

```svelte
<Popover>
  {#snippet trigger({ props, open })}
    <Button {...props}>Filters</Button>
  {/snippet}
  …
</Popover>
```

- `props` is an opaque bag: ARIA attributes, event handlers and the hook
  that registers the element as the anchor. Spread all of it onto exactly
  one focusable element, or onto a component that forwards rest props to
  one.
- `open` is the current state, for styling the trigger.
- No wrapper element is added around the trigger.

Components that own their trigger (`Select`, `DatePicker`, `Combobox`) do
not take this snippet.

## 6. The element contract

Every component names one **target element** in its spec. For a simple
component it is the root. For a form control it is the native control (the
`<input>`, or the trigger `<button>` of a custom control), because that is
where `autocomplete`, `inputmode`, `aria-*` and focus events belong.

| What                       | Where it goes                                                                                                |
| -------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Unknown props (rest props) | The target element. This includes native event handlers, `aria-*`, `data-*` and attachments (`{@attach …}`). |
| `class`                    | The **root** element (for a field, the wrapper around label, control and messages). Merged last.             |
| `classes.<part>`           | The named part.                                                                                              |
| `id`                       | The target element. Other ids the component needs are derived from a generated one.                          |
| `ref`                      | Bindable; the target element.                                                                                |
| `style` and `--ui-…` props | The root element.                                                                                            |

Rest props are applied over the component's own default attributes on the
target element, so a consumer can replace a default such as `role` or
`tabindex`. The wiring a component depends on (the ids and ARIA references
it manages, its own event handling) is applied after rest props and cannot
be displaced; a consumer's handler for the same event runs as well.

The props type of a component extends the target element's attribute type
from `svelte/elements`, minus the names the component redefines. A spec
lists the redefined names (`size` on `TextInput` is our `Size`, not the HTML
character width).

Misuse (a missing label, duplicate option values, a trigger that received no
props) is reported with a console warning in development only. Components
never throw for misuse and never warn in production.

## 7. Styling hooks

Every rendered part has a stable hook, so a project can restyle with plain
CSS and tests never depend on class strings.

- **Parts**: the root carries `data-ui="<component>"`, every other part
  `data-ui="<component>.<part>"`: `data-ui="select"`,
  `data-ui="select.trigger"`. Names are kebab-case and listed in the spec's
  Anatomy table (`data-ui="date-picker.popup"`). Parts shared through a
  contract keep the contract's name (`field.label`, not `select.label`).
  A component that wraps exactly one other component (a submit button
  around `Button`, a confirm dialog around `Dialog`) carries its own name
  on the root, and the wrapped component's part names are kept for the
  parts inside.
  The same part is addressed in camelCase wherever it is an object key:
  `classes.groupLabel`, `recipes.datePicker.parts.popup`,
  `labels.datePicker.open`.
- **State**: styled from ARIA and native state first (`aria-selected`,
  `aria-expanded`, `aria-invalid`, `aria-disabled`, `:disabled`,
  `:popover-open`). A `data-…` attribute is added only where neither
  exists:

  | Attribute           | Values                                                                                                                            |
  | ------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
  | `data-variant`      | the `variant`                                                                                                                     |
  | `data-tone`         | the `tone`                                                                                                                        |
  | `data-size`         | the size in effect. Absent only on a component whose size comes from [density](core/foundations/density.md) and has no `size` set |
  | `data-orientation`  | `horizontal` / `vertical`                                                                                                         |
  | `data-state`        | `open` / `closed` on anything that opens and closes: overlay surfaces, collapsing content                                         |
  | `data-placement`    | the placement actually used, after flips                                                                                          |
  | `data-presentation` | `popover` / `sheet`                                                                                                               |
  | `data-active`       | present on the keyboard-highlighted item                                                                                          |
  | `data-loading`      | present while loading                                                                                                             |

  The table is the standard set, not a closed list. A component may add
  attributes of its own for state that neither ARIA nor a native
  pseudo-class expresses (`data-flush` on a tile, `data-dragging` on a
  sheet). It lists them under Styling hooks, and it does not add one for
  state that ARIA already carries on the same element.

- **Tokens and recipes**: see [theming](core/foundations/theming.md).
- Interaction styles (hover, active) must apply identically to every element
  a recipe can land on. Carried over from v0: gating with `:enabled` silently
  kills hover on anchors.

## 8. The field contract

Every form control is a complete field: it brings its own label,
description and error display. `<TextInput label="Email" bind:value />` is
the whole thing. The standalone `Field` component exposes the same frame for
wrapping a custom or third-party control.

### Anatomy

| Part        | `data-ui`             | Notes                                                               |
| ----------- | --------------------- | ------------------------------------------------------------------- |
| Root        | `<component>`         | Also carries `data-field`. Wraps everything below.                  |
| Label       | `field.label`         | A real `<label>`, also for a group, which it names by id.           |
| Marker      | `field.marker`        | The required or optional indicator.                                 |
| Control     | `<component>.control` | The box or control area. Contains the target element.               |
| Error       | `field.error`         | Directly under the control. A list when there are several messages. |
| Description | `field.description`   | After the error.                                                    |

### Props every form control has

| Prop                              | Type                          | Default         | Notes                                                                                               |
| --------------------------------- | ----------------------------- | --------------- | --------------------------------------------------------------------------------------------------- |
| `label`                           | `string \| Snippet`           | required        | Required unless `aria-label` or `aria-labelledby` is passed (a cell labelled by its column header). |
| `labelPlacement`                  | `LabelPlacement`              | from config     | See [Label placement](#label-placement).                                                            |
| `description`                     | `string \| Snippet`           | —               | Linked with `aria-describedby`.                                                                     |
| `error`                           | `string \| readonly string[]` | —               | Shown under the control, linked with `aria-describedby`, announced politely when it appears.        |
| `invalid`                         | `boolean`                     | `error` present | Sets `aria-invalid`. Only ever true together with a visible reason.                                 |
| `required`                        | `boolean`                     | `false`         |                                                                                                     |
| `disabled`                        | `boolean`                     | `false`         |                                                                                                     |
| `readonly`                        | `boolean`                     | `false`         |                                                                                                     |
| `name`                            | `string`                      | —               |                                                                                                     |
| `value` / `checked`               | per control                   | empty           | Bindable.                                                                                           |
| `defaultValue` / `defaultChecked` | same                          | initial value   | Reset target.                                                                                       |
| `size`                            | `Size`                        | from density    |                                                                                                     |
| `id`                              | `string`                      | generated       | Lands on the control, so an outside `<label for>` names and focuses it.                             |

Box-shaped controls (text inputs, select triggers, pickers) also take
`placeholder`, `icon`, `leading` and `trailing`.

Every form control also exports `focus()`, which moves focus to where
typing or arrowing would start: the input, the trigger, or the checked (else
first enabled) option of a group. A forms layer can then focus the first
invalid field without knowing what kind of control it is.

### Label placement

| Placement  | Where the label is                                                                                 |
| ---------- | -------------------------------------------------------------------------------------------------- |
| `top`      | Above the control.                                                                                 |
| `start`    | Inline, before the control.                                                                        |
| `end`      | Inline, after the control.                                                                         |
| `floating` | Inside the control's box: in the value's place while empty, small at the top of the box otherwise. |
| `hidden`   | Visually hidden; still the accessible name.                                                        |

How each kind of control resolves it:

| Kind of control                                                                                                         | Default                         | `floating`                |
| ----------------------------------------------------------------------------------------------------------------------- | ------------------------------- | ------------------------- |
| **Box controls**: text inputs, `Textarea`, `Select`, `MultiSelect`, `Combobox`, `TagsInput`, the date and time controls | from config (`top`)             | Supported by all of them. |
| **Group controls**: `RadioGroup`, `CheckboxGroup`, `SegmentedControl`, `Listbox`, `Calendar`, `Slider`, `FileInput`     | from config (`top`)             | Renders as `top`.         |
| **Inline controls**: `Checkbox`, `Switch`                                                                               | `end`, whatever the config says | Renders as `end`.         |

- **A placement works on every control it can apply to** (D11). `top`,
  `start`, `end` and `hidden` work on all controls. `floating` needs a box
  to sit in, so every box control supports it, and controls without a box
  fall back as in the table. That makes `floating` safe as a project-wide
  or form-wide default.
- **Inline controls keep their label beside them.** A checkbox or switch
  does not follow the configured default placement: a form that puts labels
  on top still wants "☐ Remember me". An explicit `labelPlacement` on the
  control, or `defaults.Checkbox`, changes it.
- **Floating labels.** The label _rests_ in the value's place while the
  control is empty and not focused, and is _floated_ to the top of the box
  while it is focused, open or holds a value. Controls whose box is never
  visually empty (the segmented date and time controls, `Textarea`, and a
  control whose `leading` or `trailing` content would collide with a
  resting label) keep the label floated permanently. A `placeholder` is
  shown only while the label is floated. The required or optional marker travels with the label, so a
  dense layout (a table cell, a filter row) can show both the name and the
  required state without a separate label row. The full behavior is in the
  [field engine](core/engines/field.md#floating-labels).

### Rules

- **The marker policy is ambient.** Whether required fields get an asterisk,
  optional fields get "(optional)", or nothing is marked is set once in
  config or by a surrounding group, not per control. The marker text comes
  from config.
- **A control with a `name` submits with a native form.** It renders a real
  form element that carries the value: the visible `<input>` where there is
  one, a hidden input otherwise. Each control's spec states the exact
  string it submits. An empty single-value control submits an empty string,
  not nothing. Controls that natively submit nothing when empty (an
  unchecked checkbox, a multi-value control with no values) keep that.
- **A native form reset returns the control to its reset target**:
  `defaultValue` if given, otherwise the value it had when it mounted.
- **No browser validation UI.** Validation messages arrive through `error`.
  Controls set the semantic attributes (`aria-required`, `aria-invalid`) but
  never rely on, or trigger, the browser's own bubbles.
- **A group is a field too.** `CheckboxGroup` and `RadioGroup` follow this
  contract. Their root has the group role and the label names it
  ([field engine](core/engines/field.md#groups)).
- **Same size, same height.** A `TextInput`, a `Select` and a `Button` of
  the same `size` line up in a row without adjustment. Controls with a
  floating label are taller, by the same amount on every control, so they
  line up with each other.

## 9. The option contract

Every component that offers a list of choices (`Select`, `MultiSelect`,
`Combobox`, `RadioGroup`, `CheckboxGroup`, `SegmentedControl`, `Listbox`)
takes them the same way.

```ts
type OptionValue = string | number;

interface OptionItem<V extends OptionValue = string> {
  /** What is bound and submitted. Unique within the list. */
  value: V;
  /** Visible text; also used for typeahead and search. */
  label: string;
  description?: string;
  icon?: IconSource;
  disabled?: boolean;
  /** Extra words that search should match. */
  keywords?: readonly string[];
}

interface OptionGroup<O> {
  label: string;
  options: readonly O[];
}
```

- The `options` prop takes an array whose entries are an `OptionItem`, an
  `OptionGroup`, or a bare value as shorthand for
  `{ value, label: String(value) }`.
- Option objects may carry extra fields. The component is generic over the
  type of an entry of `options`, so an `option` snippet receives the
  consumer's own shape back.
- `value` is typed from the options: a list of numeric ids gives a
  `number | null` value. Options written in the markup give `string` or
  `number`; a list declared `as const`, or one with a type of its own,
  gives its union
  ([collection engine](core/engines/collection.md#option-types)).
- `toOptions(items, { value, label, … })` builds the array from any list of
  records. It accepts `null` and `undefined` (data that has not loaded) and
  returns `[]`.
- Duplicate values are a development warning; the first wins.
- A `value` that matches no option is kept, not reset. The control shows its
  empty state until a matching option appears (options that load later).
- Disabled options stay in the accessibility tree with `aria-disabled` and
  are skipped by arrow-key navigation.

## 10. The overlay contract

Applies to everything that opens above the page: `Popover`, `Tooltip`,
`Menu`, `Dialog`, `Drawer`, `Sheet`, `Toast`, and the popup of every
`Select`, `Combobox` and picker.

**State.** `open` is bindable; `onopenchange(open, { reason })` reports why
it changed. Reasons: `trigger`, `escape`, `outside-press`, `focus-out`,
`close-button`, `select`, `swipe`, and for tooltips `hover` and `focus`.
The [layers engine](core/engines/layers.md#dismissal) defines each.

**Layering.** Overlays render in the browser's top layer. There is no
z-index scale and no portal. Open overlays form a stack: an overlay opened
from inside another is its child. Escape closes the topmost one only. A
press outside closes every overlay the press is outside of.

**Mounting.** Overlay content is mounted only while open (including its exit
animation), so closed overlays cost nothing and leave no hidden focusable
elements. `keepMounted` opts out, to preserve inner state between openings.

**Dismissal.** Controlled by the `closeOn…` props in section 3. A consumer
that needs to refuse a close (unsaved changes) does it with a function
binding on `open`.

**Focus.**

- Opening moves focus into the overlay: to the element marked `autofocus`,
  else the first focusable element, else the overlay itself. Popups that
  keep focus on their trigger or input (select, combobox, tooltip) say so in
  their spec.
- Closing returns focus to the element that opened it, unless the close was
  caused by the user moving focus somewhere else.
- Modal overlays (`Dialog`, `Drawer`, anything presented as a sheet) trap
  focus, make the rest of the page inert and lock page scroll. Non-modal
  overlays do none of these.

**Position.** Anchored overlays use the positioning props in section 3 with
the same defaults everywhere. They follow their anchor through scrolling and
resizing, and are hidden while the anchor is scrolled out of view.

**Presentation.** An anchored overlay has two presentations: `popover`
(anchored to its trigger) and `sheet` (a modal bottom sheet). `auto`, the
default, picks `sheet` on a compact viewport ([§11](#11-responsive-and-touch)).
The choice is made when the overlay opens and held until it closes.

**Motion.** Overlays enter and leave with a short transition taken from
motion tokens, originating from the side they are attached to. With reduced
motion requested, they appear and disappear without movement.

**Tooltips and `Escape`.** `Escape` closes a visible tooltip and also
reaches the layer underneath, so it never takes two presses to close a
dialog.

**Tooltips are never interactive** and never hold essential information.
Carried over from v0.

## 11. Responsive and touch

D4: the library is fully responsive and never falls back to native controls.

- **Compact viewport.** One definition, used everywhere: viewport width
  below the compact breakpoint (default `40rem`), which a project can
  change in one place, the
  [theme stylesheet](core/foundations/tokens.md#breakpoint). Styles and
  script read that same value. Components do not invent their own
  breakpoints.
- **Sheets.** On a compact viewport, anchored popups present as bottom
  sheets: full width, anchored to the bottom edge, with a backdrop, a drag
  handle, swipe-down to dismiss, content that scrolls inside, and padding
  for device safe areas. The sheet shows the overlay's `title` or the
  control's `label` as its heading.
- **Touch targets.** Interactive elements have a hit area of at least 24 by
  24 px always (`--ui-hit-target-min`), and at least 44 by 44 px on coarse
  pointers (`--ui-hit-target`). The hit area may be larger than the visible
  element. A control that cannot meet the minimum (the stacked steppers of
  a number input) is allowed only where an equivalent control that does
  meet it is next to it, and its spec says so.
- **No hover-only features.** Anything revealed on hover is also reachable
  by focus and by touch. Tooltips do not appear on touch, which is why they
  may not hold essential information.
- **On-screen keyboards.** Text controls set `inputmode` and `enterkeyhint`
  to match their purpose. Sheets stay above the keyboard and keep the
  focused field visible.
- **Own layout by container, not viewport.** A component that changes its
  internal layout when narrow does so from the width of its container.
- **Gestures always have a non-gesture equivalent**: a sheet can be closed
  with its close control, a slider moved with keys.

## 12. Accessibility baseline

The target is WCAG 2.2 level AA, and for every interactive pattern the
matching WAI-ARIA Authoring Practices pattern. A spec names the pattern it
follows and lists any deviation.

- **Keyboard.** Everything is operable by keyboard. Every spec has a full
  key table.
- **Focus is always visible** on keyboard focus, through one shared focus
  ring token. Carried over from v0: the ring is an outline, so it survives
  forced-colors mode and never shifts layout.
- **Focus placement** inside composite widgets: roving tabindex for grids,
  toolbars, tabs and radio groups; an active-descendant highlight for popups
  where focus stays on the field or trigger.
- **Names.** Every control has an accessible name; the field contract
  enforces it. Icon-only controls require a `label`.
- **Announcements.** Errors and status changes are announced politely.
  Assertive announcements are reserved for failures the user must act on.
  Every announcement goes through the
  [announcer](core/engines/announcer.md): live regions that exist before
  the message does. No component mounts a live region together with its
  text, because that is not announced reliably.
- **Reflow.** Every component is usable at a viewport 320 CSS px wide
  (400% zoom on a small laptop) without scrolling in two directions. That
  width is a compact viewport, so popups are sheets there and must be
  fully operable by keyboard.
- **Focus is never fully hidden.** Fixed and sticky parts (toasts, sheet
  footers, sticky headers) may not completely cover the element that has
  keyboard focus.
- **Input purpose.** Text controls pass `autocomplete` through, so fields
  that collect personal data can identify their purpose. Recorded
  exception for 1.0: custom controls that are not text inputs (`Select`,
  the date controls) cannot be autofilled yet. Until they can, a field
  that must support autofill (country, birth date) uses a `TextInput` with
  `autocomplete`.
- **Color is never the only signal.** Tone is always paired with text or an
  icon. Token pairs meet contrast minimums: 4.5:1 for text, 3:1 for control
  boundaries and focus indicators.
- **Motion** respects the reduced-motion preference.
- **Forced colors.** Control boundaries stay visible in forced-colors mode.
- **Disabled items in a collection** stay in the accessibility tree
  ([§9](#9-the-option-contract)).

## 13. Language and formats

- **No hard-coded strings.** Every string a component renders on its own
  (a close button's name, "No options") comes from config under
  `labels.<component>.<key>`, with English defaults. A spec lists its keys.
- **Locale** comes from config and drives month and weekday names, the first
  day of the week, and number and date display, through the platform's
  `Intl` APIs. No locale data is bundled.
- **Values are locale-independent.** Dates and times are ISO strings in and
  out, the same ones native inputs submit: `YYYY-MM-DD`, `YYYY-MM`,
  `YYYY-Www`, `HH:mm`, `YYYY-MM-DDTHH:mm`. Numbers are `number`. Only the
  display is localized. Carried over from v0.
- **Direction.** v1 is left-to-right. Styles use logical properties where
  they exist, so right-to-left is not blocked later.

## 14. Server rendering

- Every component renders on the server, and the client's first render is
  identical to it. No client-only branches in the initial markup.
- Ids come from Svelte's per-instance id, so they match across server and
  client.
- Overlays are closed at server render. Anything that depends on measuring
  the page or on the viewport (positions, the popover/sheet choice) happens
  after hydration and never changes server-rendered markup.
- Per-request state lives in context, never in module scope. The one
  exception is state that only ever exists in the browser, such as the list
  of toasts: `toast()` does nothing on the server, so nothing can leak
  between requests.

## 15. Platform and dependencies

**Browsers.** Current and previous major versions of Chrome, Edge, Firefox
and Safari, on desktop and on iOS and Android. Fully responsive (D4) makes
iOS Safari a first-class target, so WebKit joins Chromium and Firefox in the
test matrix (D18).

**Dependencies.** Svelte and Tailwind are peer dependencies. Runtime
dependencies are limited to class merging (`clsx`, `tailwind-merge`) and the
default icon set (`@lucide/svelte`, replaceable through config). There is no
dependency on a headless-UI or positioning library: behavior is built on
native platform features.

**Verify when building, never from memory.** The specs describe required
behavior. Which native feature delivers it must be checked against current
browser support at build time, with a fallback wherever support is
incomplete:

- CSS anchor positioning, including hiding an overlay while its anchor is
  out of view.
- `popover="hint"`, and passing an invoker when opening a popover from
  script (needed for correct nesting).
- Entry and exit transitions for top-layer elements.
- `<dialog>` light-dismiss control.
- Customizable `<select>` (not used by v1, but watch it).
- Auto-growing text areas through CSS.
- Week information from `Intl.Locale`.
- The Tailwind v4 directives the theme file relies on
  ([theming](core/foundations/theming.md#to-verify-when-building)).

## 16. Definition of done

A component is done when all of this is true:

1. Its spec is approved, and the implementation matches it, including every
   row of the key table and every item of the acceptance checklist.
2. It follows every rule in this document, or its spec records the
   exception.
3. All skin comes from tokens and recipes; no color, radius or spacing is
   decided inside the component.
4. Tests cover behavior, keyboard, accessibility wiring and form
   participation, in Chromium, Firefox and WebKit.
5. It is verified visually in light and dark, at both densities, on a
   compact touch viewport, and at 320 CSS px wide with a keyboard.
6. It server-renders without hydration warnings.
7. It has a playground page that shows every variant, size and state.
8. Its status in the [catalogue](core/README.md#catalogue) is updated.
