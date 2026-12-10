# Working on Privaty UI

Conventions for anyone, human or agent, changing this repository. The specs
in `specs/` say what is being built and why; this file is about how to
change things.

## Flow

- The specs come first. `specs/README.md` is the tracker: the decisions, the
  build order, and what is built so far. Read a piece's spec before building
  it, and build what it says.
- Where building shows a spec to be wrong or unclear, correct the spec in the
  same change as the code and note the correction in that spec's Decisions.
  When a piece passes every gate, set its status in the tracker and in its
  package's catalogue.
- pnpm only. Versions used by more than one manifest live in the catalog in
  `pnpm-workspace.yaml`. A release has to be seven days old before it can be
  installed; do not lower `minimumReleaseAge` to get a newer one. The
  family's own packages (`@privaty/*`) are exempt from it
  (`minimumReleaseAgeExclude`).
- TypeScript stays on 6 until SvelteKit, svelte-check and `@sveltejs/package`
  accept 7.
- `pnpm dev` runs the playground. Every piece of the library gets a page
  there, and that page is where visual work is looked at, in light and in
  dark, before it is handed over.
- Before calling anything done run `pnpm fmt`, `pnpm lint`, `pnpm check`,
  `pnpm test` and `pnpm build`. The build ends with publint for each
  package.
- The browser tests need Playwright's browsers. After Playwright changes
  version, run `pnpm exec playwright install chromium firefox webkit`.
- Every package has a README, and so has the repository. It says what a
  project needs to use the package, and the spec stays the reference. An
  example there is type-checked before it is written down: as a file under
  the playground's `src/lib`, with `pnpm --filter playground check`, and
  taken out again. A change to a public name or a prop changes the README
  in the same change.
- A script of the repository's own is in `scripts/`: TypeScript that Node
  runs as it stands, type-checked by `pnpm check` and linted by
  `pnpm lint` from the root.

## Layering

- `@privaty/ui` imports no other package of the family.
- `@privaty/ui-forms` imports core.
- `@privaty/ui-tables` imports core and the main entry of forms, never
  `@privaty/ui-forms/sveltekit`, and knows nothing about query.
- `@privaty/ui-layouts` imports core only.
- `@privaty/ui-query` imports core and the query engine. It may import tables
  in tests, to check that what it hands a table still fits one. Its entry
  `sveltekit.ts` is the one file that imports SvelteKit's.
- `@privaty/query`, the engine, imports no package of the family: it is no
  UI, and is to leave for a project of its own with `specs/query`. It has
  no Svelte in it and is built by `tsc` alone.
- Packages and apps import each other by name, never by path.

`oxlint.config.ts` enforces all of this. A new package gets its own row there
and is added to the rows of the packages below it.

## Code

- Comments explain how to use or extend something, or warn about something
  that will bite. They do not describe what the code visibly does. When in
  doubt, leave the comment out.
- Formatting is oxfmt at its defaults, for code and for the specs. Do not
  add style options.
- Linting is type-aware oxlint; correctness findings fail `pnpm lint` and the
  rest warn. A run with warnings still exits with 0: read the `Found` line
  of every package. Fix a finding in the code first. A rule goes to `off` in
  `oxlint.config.ts` only when a library's types leave no way to satisfy it,
  with a comment saying which. The gate is no warnings, not only no errors.
- A package's public surface is its entry points in `package.json`. Folders
  under `src/lib` are internal and free to move. Exports are named, and
  relative imports end in `.js`.
- The main entry of core, `index.ts`, lists nothing itself. A component's
  exports go into the file of its group in `entry/`. The config types are
  split the same way for the lint's 300 lines: a component's labels go into
  `config/labels.ts` and its default props into `config/default-props.ts`.
- Library code runs in browsers and on a server. It does not use Node's APIs;
  the Node types in a package's `tsconfig.json` are there for its tests.
- What runs while a component initializes runs on a server too. A browser
  global there (`document`, `instanceof HTMLInputElement`) goes behind
  `BROWSER` from `esm-env`. The `*.ssr.test.ts` files are what catch it.
- A form control is built on the field engine in `field/`: it creates a
  `FieldState` from its props and renders inside `FieldFrame`. It shows its
  value with `value={…}` and writes the prop from the `input` event.
  `bind:value` and a `defaultValue` in the markup both work against the
  engine's reset handling. A control whose target is a text input says so
  (`text: true`) and hands the engine its `placeholder`; the placeholder a
  floating label needs comes back in `controlProps`, and the control writes
  none of its own.
- A control that is typed into takes its text, limit, callbacks and reset
  from `TextEntry` in `field/text-entry.svelte.ts`, and the look of its
  input from the `input` part of `controlRecipe`. A button inside a box is
  `ControlButton`. A control that shows something else than it submits hands
  `FieldFrame` its `submit` and renders no hidden input of its own.
- A control built on one native checkbox takes its state, its binding, a
  press that is refused, a press before hydration and reset from
  `CheckedEntry` in `field/checked-entry.svelte.ts`. A group whose options
  are all visible draws them with `collection/choice-list.svelte` and
  resets through `handleChoiceReset`.
- A control takes `form`, the id of a form it does not stand in, and
  hands it to its named input (`submit` of `FieldFrame`), to what listens
  for the form's reset and to what `Enter` submits (`owningForm` in
  `field/form-reset.svelte.ts`). The element with the field's id takes
  focus from a script, and passes it on where it is no tab stop itself, as
  the root of a `Calendar` does: a form knows a control by that element
  alone.
- A control tells the engine whether its target can take a label's `for`
  (`labelable`). A group says no: its target is a `<div>`, and the label
  names it by id.
- A state HTML has no attribute for (a checkbox's `indeterminate`) is set
  as a property in an effect and marked with a data attribute, which a
  server can render and the styles go by. It is never written as an
  attribute.
- Each radio of a `RadioGroup` has a name of its own and `form=""` once the
  component has mounted. Radios that share a name are one group to the
  browser, and in WebKit so are all radios without one; the browser then
  decides the tab stop and moves the choice itself. The server's markup
  asks for exactly that, with one name for the group and no tab index:
  until a script runs, the browser's group is the only one there is. The
  radio group's spec has what each browser does.
- The row of an option (`collection/choice-list.svelte`) is no `<label>`
  around its input. Firefox gives a label that holds a control a click
  action, and NVDA then says "clickable" before the option. The label is
  the text beside the input, with `for`.
- A component that takes options is generic over one type, the entry of
  `options`, with no constraint, and gets its value and option types from
  it with `OptionValueOf` and `OptionOf`. A constraint that names `string`
  keeps the literal type of options written in the markup, which then
  cannot be bound to a `string`.
- Text a server wrote into an input is never read back as the user's.
  `textTypedEarly` in `field/target.ts` asks the browser whether the text
  was changed. Comparing it with what the client would write fails as soon
  as the client formats: a server without a locale writes a number another
  way than the browser does.
- A formatting function reads the config locale only where a component is
  initializing or rendering. A component passes `config.locale` on to
  anything it calls later, from an event handler or an effect.
- An invisible or look-alike character in source (a no-break space, a
  direction mark, U+2212, an en dash) is written as `\uXXXX` with upper-case hex, never
  as the character. A script that writes a source file can decode the
  escape on the way; grep the file for the escape afterwards.
- `characters.test.ts` of core reads the source of every package and app
  for such a character, and fails on one.
- A component's props type lives in a `types.ts` next to the component, not
  in the component's module script. The type-aware lint sees a `.svelte`
  import as a default export only, so a type exported from a component file
  cannot be re-exported from the package entry.
- State that lives in a module is shared by every request on a server. Config
  is in component context for that reason. The theme preference is module
  state and is only ever written in the browser.
- A component that uses its own element holds it in state of its own, and
  sets `ref` beside it in a function `bind:this`. A `ref` the consumer did
  not bind is reset whenever props spread onto the component change.
- No bindable prop has a fallback in its declaration: `open = $bindable()`,
  never `$bindable(false)`, and `ref` the same. Svelte throws when a
  variable that is still `undefined` is bound to a prop that has one. The
  component reads `undefined` as the default itself (`open: openProp =
  $bindable()` and `const open = $derived(openProp ?? false)`), and writes
  to the prop. `bindings.test.ts` fails on a fallback.
- In a component's markup, what a consumer may replace (`data-ui`, a default
  `target`) is written before `{...rest}`, and the component's own role and
  state attributes after it.
- A layer (a popover, a dialog, the bubble of a tooltip) is an element with
  `popover="manual"` that `Overlay` in `layers/overlay.svelte.ts` opens,
  stacks, dismisses and gives focus. A modal is drawn by `ModalFrame`, with
  the header all modals share; a new one is a recipe, a props type and a few
  lines around the frame, as `Sheet` is. Its surface is a `<div
  role="dialog">`, never a `<dialog>`: a browser focuses a `<dialog>` by rules
  of its own, after the library's.
- The body of a modal is a tab stop while it overflows and nothing in it
  takes focus (`scrollEdges` with a `stop`): Safari makes no tab stop of a
  scroller, and the keyboard could not scroll it. A modal does not start
  there (`focusInto` passes over `data-scroll-stop`). A scroller whose
  content takes no focus by design, the list in the sheet of a chooser,
  does not ask for it.
- An option of `Overlay` that reads the overlay it is given to needs the
  annotation `const overlay: Overlay = new Overlay(…)`. Without it the type
  refers to itself.
- A chooser with a list in a popup creates one `Chooser`
  (`collection/chooser.svelte.ts`), puts its handlers on its trigger and
  renders `ChooserPopup`, which draws both presentations, the search field,
  the list, the loading and empty rows and the footer. The popup is handed
  to `FieldFrame` as its `aside`, so it is written inside the field's root
  and takes the field's size and tokens.
- Focus is never on a row of such a list. The keyboard stays on the trigger
  or in the search field, the active row is named by
  `aria-activedescendant`, and a press in the list is kept from taking
  focus. The list says with `data-keyboard` that a key put the active row
  where it is, and only then does the row show a ring.
- A `Menu` is the other kind of list: focus is on its rows. They are
  components the consumer writes, so nothing registers them. A level
  (`menu/menu-level.svelte.ts`) finds the elements with an item role whose
  nearest list it is, in document order, when a key needs them, and
  `rovingIndex` in `collection/roving.ts` says where the key leads. `Tabs`
  and `SegmentedControl` step with the same function.
- What a list does for every row (a key, the pointer, a press that is
  refused) is listened for on the list. A handler written on a row after
  `{...rest}` replaces the consumer's.
- A press focuses an element that has a tab index, a `<div>` with `-1`
  included. A row that is disabled refuses the press on `mousedown`.
- A layer that opens under the pointer is told of a move in WebKit, though
  nothing moved. What follows the pointer takes the first place it is seen
  at as no move.
- Whether a key made a click is read from the click: its `detail` is 0.
- A chooser whose trigger is typed into creates no `Chooser`. It hands
  `ChooserPopup` a `PopupSource` of its own, as `Combo` in `combobox/` does:
  its text is settled when the control is left (`settleText`), which no
  other chooser has.
- A layer whose trigger stands in a box beside other buttons names that box
  (`box` of `Overlay`). A press on a button there is an outside press
  otherwise, and the list closes under the button that opens it.
- Whether a control was left is asked of `watchLeaving` in
  `field/leaving.svelte.ts`. A `focusout` with nowhere to go is not
  leaving by itself: Safari focuses nothing for a press on a button, and a
  window that loses focus takes it from the field.
- A control whose box may change size as it is left (a draft becomes a tag,
  and wraps) says so to `watchLeaving` (`resizes`). It settles when the
  press that left it ends: a button that moved from under a pointer that is
  down is never clicked. A playground page puts no log above its buttons
  for the same reason.
- A finger is lifted before its tap moves focus: the mouse events a
  browser makes of the tap come after `pointerup`. What waits for a press
  to end listens for `mouseup` as well.
- A control that moves focus by itself for a key calls `watchModality()`
  while it initializes. `focusQuietly` shows a ring only when the last
  thing the user did was a key, and nobody notes that before a layer has
  opened.
- What a key handler writes for a form to read on that same key (`Enter` in
  a field) is flushed there, with `flushSync`. Firefox submits before the
  page has caught up.
- The gap of an anchored layer that comes from a token is handed to
  `anchorTo` as a function. `lengthAt` measures a length where an element
  stands, and a popover that is closed is not rendered: the token measures
  as zero there.
- What measures the size an element would like gives it all the room for
  a moment. Firefox and WebKit pull back the scroll position of a list
  inside it that stood at its end. `anchorTo` reads the positions before
  it measures and writes them back (`scrolledIn`); anything else that
  measures that way does the same.
- A `ResizeObserver` whose callback changes the size of something it
  observes stops observing that first, and observes it again a frame later.
  A browser calls the other way a loop, and WebKit reports it as an error
  on the page. A `MutationObserver` reports between two reports of a
  `ResizeObserver`, so observing from one is left to the next frame as
  well, as `watchScrolling` does.
- What takes the focus behind something sticky (the header of a table) is
  scrolled clear of it by the scroller's scroll padding in Chromium and
  Firefox. WebKit scrolls for a focus without it: `keepFocusClear` in
  `table/reveal.ts` of tables moves what took the focus by hand.
- The lint allows one class to a file. State that is more than one thing
  is a file for each: the menu has its root, a level and a submenu.
- A mark that slides to the chosen item of a row (the indicator of a
  `SegmentedControl`, the line under a tab) is placed by `placeIndicator`
  in `collection/indicator.ts`, from what it measures. Until it has
  measured, on a server too, the chosen item draws the mark itself.
- Whether the items of a row fit their box is asked of the items
  (`overflowsAlong`), not of `scrollWidth`: a hit area that reaches out of
  a low box counts as content there. A row that keeps an item in view
  scrolls itself (`revealAlong`). `scrollIntoView` moves the page as well.
- An effect that acts on what a child component has yet to write into the
  page (the attribute that makes a box a scroller) waits for `tick()`.
- A control whose box has state of its own hands it to `FieldFrame` as
  `controlAttributes`. An attachment goes in under a key from
  `createAttachmentKey()`.
- A computed length becomes a number by cutting off its `px`. The lint
  refuses `parseFloat` and offers `Number("12px")`, which is no number.
- A component that is two things in two places (a `Tab`: its button in the
  list, its panel after it) is rendered by its parent once for each, and
  once before to learn which there are, each time inside a small component
  that says by context which run it is (`tabs/tabs-pass.svelte`).
  Registration alone gives a server nothing: the parent has rendered
  before its children register. The component is created once per run, so
  nothing in it depends on being created once, and its ids come from its
  `value`.
- A server works a `$derived` out once, when it is first read. What
  depends on children that are still to render (which tab shows) is a
  getter that works it out each time.
- Children a parent collects are met in the order they are created: one
  that is added later is met last, wherever it is written. Their order in
  the page is read from the page.
- A child that draws nothing where it is written (a `Column` of a table)
  says what it is as it is created, on a server too, and leaves a hidden
  marker. Its parent renders its children first, in a hidden box, and
  arranges what it collected by the order of the markers.
- While focus is in a list with one tab stop, the stop is the item focus
  is on, not the chosen one. `Tab` goes on from where focus is to the next
  stop in the page, and a chosen item that stands later would be it.
- A box that is a tab stop only while nothing in it is one (the panel of a
  tab) watches its content with `hasTabStop` from `internal/focusable.ts`.
  A server writes it as a stop.
- `hasTabStop` counts what stands in a part of the page that takes no
  input for the moment, and leaves out only what is inert inside the box.
  Under a modal nothing is reachable: a box asked the other way takes
  itself for a tab stop while the modal is open, and drops the tab index,
  and the focus it was given, as the modal leaves.
- An attribute written from outside onto the element of a component that
  spreads its props (`ScrollArea`) is gone when one of those props
  changes. What a parent wants there is a prop, from state: the tab index
  a table's scroller has while it holds the focus is `TableFocus` in
  `table/focus.svelte.ts` of tables.
- An index that may be missing is read with `.at()`, whose type says so.
  `list[index]` claims the element is there.
- What works out what fits a box (the tags of a `MultiSelect`) measures
  through `watchClipping` in `truncate/clipping.ts`: when the box changes
  size, when its content changes, and when a font arrives, which changes
  what fits and no box. It asks an element that may be squeezed for the
  width it would like, with its `flex-shrink` off for the reading.
- A control that renders tags in its box calls `tagsInControl()` from
  `tag/in-control.ts` while it initializes. Their remove buttons are then
  no tab stops: the control has a key for removing.
- What comes and goes with a transition is rendered while `Presence` says
  `present`, with `data-state` from it. Presence is false on a server, so what
  a server may render open is rendered by its own condition as well: `{#if
  open || presence.present}`.
- A height collapses from a length, never from `auto`. The measured height is
  written as a custom property in an `$effect.pre`, a layout value is read to
  make it the starting point, and the recipe takes it to zero. `Alert` does.
- A height that opens as well goes through `collapsible/height.ts`: `grow`
  after the open state is written, `holdHeight` before the closed one. The
  property is taken away once the way in has arrived, so that content that
  grows later is not held to an old height, and the content is clipped
  only while the property is there.
- What waits for a transition that may be turned back waits with
  `Promise.allSettled`: the `finished` of an animation that is cancelled
  rejects.
- Whether the viewport is compact or the pointer coarse is asked of
  `presentation/viewport.svelte.ts`. Markup that has to be right at first
  paint uses the `max-ui-compact:` variant instead.
- A listener for `click` on something that is no control makes NVDA say
  "clickable" before it. One that only a finger needs is added with
  `whileCoarse`, and a tooltip on text that nothing presses is told so
  (`pressable` of `TooltipHint`).
- Svelte listens for `click` on whatever `mount` is given as its target, and
  that counts as such a listener. What the library mounts by itself (the
  bubble of the `tooltip` attachment) is mounted into an element of its own,
  never into a parent of the page's content.
- A spinbutton says its value in `aria-valuetext`, a plain number too.
  VoiceOver reads one that has only `aria-valuenow` and a range as a
  percentage of the range.
- What repeats for the eye a text that is in the page already (the bubble
  of a `Truncate`) is `aria-hidden`. Inside an element that is named by
  its content, the copy is read as part of the name.
- A grid cell that says more than it shows (a day of a calendar) is named
  by its content: the full text visually hidden, and what is seen
  `aria-hidden`. VoiceOver reads what a cell holds after an `aria-label`,
  and "blank" where that is hidden.
- An element with the combobox role is no `<button>`. VoiceOver reads the
  value of a `<button role="combobox">` cut short, after a comma. The
  trigger of a `Select` is a `<div>` with a tab index, which the label
  names by id (`labelable: false`) and which says `aria-disabled`.
- Focus never waits on the body. A modal says when it starts to leave
  (`modalLeaves` in `layers/modality.ts`): the page takes input again and
  the trigger has the focus back at once, while the scroll lock and the
  backdrop stay until it has left. NVDA says "blank" of focus on the body.
- A part of the page that stops taking input is held with `holdRegion` from
  `layers/modality.ts`, not with `inert` alone. A modal the library opened
  from inside it would be inert with it.
- A listener a component adds beside one the consumer may pass (`onclick`) is
  added in an attachment, with `on` from `svelte/events`. An `onclick` written
  after `{...rest}` replaces the consumer's.
- An effect or an attachment that only sometimes returns a cleanup says so in
  its type: `(): (() => void) | undefined`. A variable named `props` in a
  component's script shadows `$props`.
- What can be seen of the page is asked of `visibleFrame` in
  `presentation/visible-frame.ts`, never of `visualViewport.offsetTop`
  directly. WebKit counts `getBoundingClientRect` from the visual viewport
  once the page is panned or pinched, and the `left` and `top` of a fixed
  element from the layout viewport; the others count both from the layout
  viewport.
- A modal that starts with a text field says whether that field takes focus
  on opening (`focusText` of `Overlay`). A sheet never lets it, a drawer not
  where the pointer is a finger, a dialog always: a keyboard that comes up
  with the modal takes half of one that fills a phone.
- A listener on `document.fonts` is kept only while something refers to the
  font set. WebKit collects the set as garbage otherwise, and the listener
  with it; `truncate/clipping.ts` holds it in a variable. The visual viewport
  and a media query list keep theirs.
- A value that is typed in parts (a date, a time, a month, a week) is built
  on the segment engine in `segments/`: an adapter for its kind of value,
  one `SegmentedEntry`, and `SegmentGroup` inside `SegmentedBox`. A segment
  is a spinbutton that becomes an editable element once the component has
  mounted. Every insertion is refused in `beforeinput` and the segment
  writes its own text; the listeners are on the group.
- Two values in one box (a range) are two entries behind one state class,
  which holds back their reports and reports once, as `RangeEntry` in
  `date-range-picker/` does.
- What a calendar shows is kept by `CalendarState` in `calendar/`: one for
  a `Calendar`, one for each picker with a calendar in its popup. It counts
  in dates whatever the unit is, and its cells are keyed by their place, so
  the cell under the keyboard stays when the month changes. After a key it
  moves focus whatever became of the old cell.
- A field with a button and a popup creates one `Picker`
  (`picker/picker.svelte.ts`) and renders `PickerPopup`, which draws the
  popup, the sheet and the footer. One with a calendar in it is a `setup`
  around `CalendarPicker`, as `DatePicker` is.
- What an option of `Picker` reads as the popup opens (`onopen`, `into`) is
  created before the `Picker`. Its `$effect.pre` runs at once, for a popup
  that starts open.
- A layer that is opened from somewhere else than focus returns to (a key
  in a field, where the trigger is a button beside it) says where focus
  goes back with `origin` of `Overlay`.
- A list with focus on its rows that is no `Menu` (the times of a
  `TimePicker`) follows the pointer as a menu does, and marks with
  `data-keyboard` that a key put the focus where it is.
- What scrolls in a sheet is the sheet's body, not the list inside it.
  `closest()` with two selectors finds the nearer of them, which is the
  list: ask which presentation it is.
- State that a module creates when it is first asked for (the store of
  the toasts) holds no `$derived`. A derived belongs to the component in
  which it was created, and gives its last value for ever once that
  component is gone. It is a getter.
- An effect that counts itself into state it also reads (`regions += 1`)
  runs again for it, without end. The read goes inside `untrack`.
- What has to stand over every modal (the `Toaster`, the regions of the
  announcer) is marked `data-layer-exempt`, `exemptAttribute` in
  `layers/modality.ts`. The layers engine leaves it out of the inert page,
  and shows a popover that has it again over each modal that opens.
- What is shown again is in the page all along, and a way in written as a
  starting style would run again each time. It goes by an attribute the
  component takes off once it is in the page (`data-fresh` on a toast).
- A component whose form follows the room it has (`Pagination`) measures
  it: it tries its forms on, widest first, by a data attribute on its
  root, and keeps the first whose row fits (`fitLayout` in
  `pagination/layout.ts`). A container query compares with a fixed length,
  and the width a row needs follows its content. Until it has measured, a
  server's markup included, it has a form that overflows nothing: its row
  wraps.
- A row whose items change places as its value changes (the numbers of a
  `Pagination`) keys them by their place, not by what they show. An
  element that moves while a color of its fades is seen at its new place
  in its old color: the mark of the current page jumped a slot that way.
- An anchor has no disabled state. A link that goes nowhere for the moment
  has no `href`, and `role="link"`, `aria-disabled="true"` and
  `tabindex="0"` in its place.
- What a sibling package or a project needs of the recipe mechanism
  (`defineRecipe`, `useRecipe`) is the entry `@privaty/ui/recipes`. The
  main entry does not hold it.
- The playground imports its own modules by `#lib/…`.
- A form's controller (`@privaty/ui-forms`) never asks which backend it
  holds. It reads the four flags, the issue set and `clientValid`.
  `boundaries.test.ts` holds the folders of the package apart: the main
  entry reaches nothing of SvelteKit's.
- What a controller knows is in its `FormCore`, reached with
  `coreOf(controller)`. Nothing typed by `Result` is a member of
  `FormController`: a page hands a `FormController<Values, Saved>` to a
  prop that says `FormController<Values>`.
- `formAttributes` writes state, the form's connection. It is called in a
  component's script; called in markup, Svelte refuses the write.
- What a state hands out to be spread (`table()` of a query state) is
  asked for again for each prop the spread reads. What has to be the same
  from one read to the next (a callback, the list of sort terms) is made
  once and kept: a table takes a new list for a new order.
- A workspace package with no Svelte in it (`@privaty/query`) is compiled
  for the server only where the app says so: `ssr.noExternal` in the
  playground's Vite config. Vite leaves it to Node otherwise, and Node
  cannot load TypeScript source whose imports end in `.js`. Vitest
  compiles it either way, so only the app shows it.
- What a package does with SvelteKit's run time (`$app/state`,
  `$app/navigation`) is a function that is handed it (`paramBinding` in
  `sveltekit/param.ts` of `@privaty/ui-query`), and the entry is the lines
  that hand it over. Vitest here cannot load a `$app` module: the function
  is tested in Node, and the entry by a check of the playground.
- SvelteKit's `page.url` has search parameters that cannot be written. A
  function that takes it says what it reads of it (`Place`), and makes a
  `URL` of its `href`.
- `goto` rejects when a newer navigation overtakes it, and what navigates
  for a state catches that. `reset: false` keeps the scroll position and
  the focus; SvelteKit 3 has no other option for either.
- `page.url` says the old address until a navigation has ended. Two things
  that write the address in one moment build on where the page is going
  (`underway` in `sveltekit/param.ts`), or the second takes the first's
  parameter out again.
- What follows something outside itself (a state, the address) takes a
  change of it as news once: it remembers what it last read, and what it
  sent that has yet to arrive (`Address` in `state/address.svelte.ts` of
  `@privaty/ui-query`). Compared with its own value on every look, it
  takes back what it has just written.
- What the wiring hands a control is made once for a path and a kind, with
  getters for members. A spread reads every prop on every render.
- A snapshot of state is no copy on a server. Values that have to be
  apart (a form's own, those a reset returns to, those a page passed in)
  are copied with `copyOf` from `controller/values.ts`.
- SvelteKit declares the types of a remote form with `$app/server`. The
  input of a remote form is a `type`, as a schema infers one: an
  interface has no index signature and is refused.
- The stand-in for a remote form (`sveltekit/remote.fixture.ts`) is written
  from the framework's source. When SvelteKit changes version it is read
  against the source again, and the check against the playground says
  whether it still tells the truth.
- A lock that lasts a moment (a form being sent, a dialog confirming) is
  `readonly="busy"`, never `true`: the field takes no edits and is drawn
  as it was. A control draws what it has for editing (a clear button,
  steppers, the remove of a tag) by `field.tools`, and what those do asks
  `field.readonly`. A style goes by `data-readonly`, which a busy field
  does not have.
- A piece of a form that takes `form` (a button, the error) finds its
  controller with `formOf` from `form/context.ts`: the prop, else the
  `Form` around it.
- A sibling package adds its labels, default props and recipes to core's
  `UiLabels`, `UiDefaults` and `UiRecipes` by declaration merging
  (`config.ts` of forms). Core's defaults hold none of those labels: the
  key is optional, and the component reads it with a fallback. Default
  props are read with `useDefaults` from `@privaty/ui/recipes`.
- A group of labels a sibling package adds may be set in part by a project,
  and core's merge fills in nothing for a group it has no defaults of. The
  package spreads its own under the config's (`tableLabels` in `config.ts`
  of tables). An icon it adds is optional in `UiIcons` and read the same
  way (`tableIcons`).
- What implicit submission does (`Enter` in a control that is no native
  input) is `submitImplicitly` in `field/form-reset.svelte.ts`: through
  the form's first submit button, and not at all while that is disabled.
  `requestSubmit()` on the form asks no button.
- `@privaty/ui-forms/testing` is published, and imports `vitest`. No
  library code and no app imports it, and nothing an entry reaches is a
  test or a fixture, which are not published (`boundaries.test.ts`).
- A backend lets go of what the server refused as it sends, whatever its
  framework keeps. SvelteKit holds a remote form's issues until the answer
  to the next submission is in, and `RemoteBackend` hides them meanwhile.
- What a form's document holds is read back by kind with `readDocument`
  in `backend/read-document.ts`. A backend whose form a browser could send
  alone reads with it, as the SvelteKit backend and the fake do.
- A field of a class that is a `$derived` of what the constructor sets is
  written `$derived.by(() => …)`. TypeScript refuses the read where the
  field is declared, and takes it in a function.
- State that a prop and a controller may both hold is read prop first, and
  written to the one it was read from (`TableOrder` in
  `table/order.svelte.ts` of tables). A prop counts as given when it is
  not `undefined`.
- A component takes hold of what only one may hold (a table, its
  controller) in an effect, and lets go in its cleanup. Where one
  component takes another's place, the new one is created before the old
  one is destroyed, and its effects run after.
- A table's component file is near the lint's 300 lines. What it works
  out goes into the class beside it (`TableOrder`, `TableView`) or a part
  of its own (`table-pages.svelte`), and the component passes it on.

- The open editor of a table is one session of `TableEditor` in
  `editor/editor.svelte.ts` of tables. What `editing` asks for is opened
  as the table is created (`first`), on a server too, and kept in line
  with the rows in an `$effect.pre` (`sync`). The form of a session is
  made from the columns there are as it opens.
- An editor that a press opened takes the focus (`enter` in
  `editor/enter.ts`). One the page opened takes none: the page did not
  ask for the focus to move.
- A control that has the focus is left (`blur()`) before the snippet it
  was written in is taken out of the page, as `after` of `TableFocus`
  does. Chromium tells a control that it lost the focus as it is removed,
  and what it reads then is gone: Svelte warns of `derived_inert`.
- A class that is handed something which reads it back (the editor of a
  table, in the tools its rows are drawn with) is created into a variable
  with its type: `const editor: TableEditor<Row> = new TableEditor<Row>(…)`.
- What a table warns of (`editorProblems`) is said in an effect, so in a
  browser only. A server renders what it is given.
- A component for what a sibling package draws as a field does, and is
  no field (the marker of a required column), is core's: `RequiredMarker`
  in `field/`. A copy of the field's markup in the sibling is not held to
  the field by any test.
- A prop passed as `undefined` takes away what is written before
  `{...rest}`. What has to stay where nothing else is said (the role of a
  landmark, the id of the main area) is written after the spread and read
  from it: `role={rest.role ?? "banner"}`, as the bars and the scaffolds of
  layouts do.
- A landmark of layouts is a role on a tile, never an element around it.
  A surface there that scrolls and is no `ScrollArea` (a `Page`) takes
  core's `scrollEdges` with a stop: it is a tab stop while it overflows
  and holds none, and keeps a role the attachment did not give it.
- A row of layouts whose form follows its room (`Header`, `PageHeader`)
  wraps, and asks whether it is one line: `watchRow` and `onOneLine` in
  `internal/row.ts`. Until it has measured, a container query at the
  compact width is its form.
- Parts that the keyboard is to go through in another order than they
  are written in are written in that order, by a keyed `{#each}` over
  their names (`order` in `header/header.svelte` of layouts). The element
  is moved and none is made again, so what was typed in it is kept.
- The axes of a recipe are core's. A state that is none of them (how a
  `Page` scrolls) is a data attribute that classes of `base` go by. Such
  a class beats a plain class of the project's: what a project arranges
  with `class` (a `Page` that is `bare`) gets no arrangement from one.
- A list whose items depend on each other (which `NavItem` is current)
  goes through its children twice, as `Tabs` does: once in a hidden list,
  where an item says what it is and draws nothing (the `survey` run of
  `nav/pass.ts` of layouts), and once where they are seen. A server's
  markup is right then. What the list works out of the first run is a
  getter (`best` of `NavRoster`).
- A part that is styled by what its list is (the variant, the direction)
  is told so on its own root: a `NavItem` writes `data-variant` and
  `data-orientation` on its `<li>`, and its parts go by a child selector.
  A selector from a part up to the list reaches through whatever stands
  between them.
- Whether a box holds anything is asked of the page, with `:has()` (an
  empty `NavGroup`). On a server a component has written its start before
  its children render.
- A first character that stands in for a text is the text itself, styled
  with `first-letter`: the text has no size and its first letter has one
  (`data-initial` of a `NavItem`). Nothing cuts a character out of a
  snippet, and the whole text stays the name.
- A text a component needs as a string and is given as a snippet (the
  label of a `NavItem`, for its tooltip) is read from the page, by an
  attachment with a `MutationObserver`.
- What a sibling's pressable component and its `sizes` axis need of core
  are `pressableRecipe` and `sizeScope` from `@privaty/ui/recipes`. A
  sibling's row that keeps an item in view scrolls with core's
  `revealAlong`.
- A row or a column that scrolls clips what stands out of its items. The
  focus ring of an item there is drawn inside it
  (`outline-offset` at minus the ring's width, as on a `NavItem`).
- A scaffold whose arrangement follows the viewport renders both until
  its first effect has run, and a style shows the one that fits. From
  then on `getUiViewport` decides, and what the other arrangement holds
  is out of the page (`live` in `sidebar-page/sidebar-page.svelte` of
  layouts).
- A snippet that is rendered in two places with a different context in
  each is rendered inside a small component that sets the context
  (`sidebar-page/sidebar-scope.svelte`). Context is set as a component
  initializes, and a snippet is no component.
- What a viewport takes out of sight may hold the focus. Whoever takes it
  out hands the focus on, in an `$effect.pre` that reads
  `document.activeElement` before the page changes (`followSidebar` in
  `sidebar-page/follow.svelte.ts`). Chromium takes the focus from what a
  style hides a frame before the viewport is known to have changed:
  `fallenFrom` in `internal/fallen.svelte.ts` says whether it fell that
  way.
- A sibling package that moves the focus by itself (to a pane that comes
  into view) gives it with core's `focusQuietly`, and its component
  calls `watchModality()` in an effect. Safari focuses nothing for a tap
  and shows a ring on what a script focuses next: the pane of a
  `ListDetailPage` had one around it on the phone.
- An `IconButton` takes one icon. A button with a picture for each
  viewport hands it a component that draws both and passes on what it
  is handed (`sidebar-toggle/toggle-icon.svelte`).
- A warning that counts landmarks leaves out what stands in an `inert`
  part of the page. A layer that is leaving still holds what the page
  shows again beside it.
- SvelteKit takes the focus from what had it as it goes to a page, and
  puts it on the body. Where a component moves the focus for a route
  (a `ListDetailPage` by routes), its links say
  `data-sveltekit-reset="false"`, written once on the component.
  `data-sveltekit-keepfocus` is gone since SvelteKit 3.
- An effect in a `.svelte.ts` file that has a cleanup only sometimes
  returns one that may have nothing to do (`return () => stop?.()`).
  The lint asks every path of a function in a `.ts` file to return.
- What a sibling does with `Enter` in a control it did not write (the
  value of a filter bar's editor) is a listener on a box around the
  control, added in an attachment. It runs after the control's own
  handler: a key the control used has its default prevented by then
  (the draft of a `TagsInput` that became a tag). `commitsWithEnter` of
  core says whether the key is an `Enter` that commits.
- The segments of a date submit their form by script, and no listener
  further out comes before that. A picker that stands in what is no
  form's (the editor of a filter bar) is given `form=""`.
- Which presentation a layer opened in is asked of the page
  (`data-presentation` of its surface). The viewport's state follows the
  media query's event, and is a moment behind what the layer read as it
  opened: in Chromium a sheet took itself for a popover that way.
- The lint offers `querySelector` for `getElementById`. An element is
  found by an id with `[id="…"]` and `CSS.escape`, whatever the id holds.
- A `switch` over a union names every member and has no `default`, and
  what the last members share is returned after it. The lint refuses a
  `default` there, and a path of the function that returns nothing.
- A plain copy that keeps its type is `structuredClone`. `JSON.parse`
  gives `any`, and the lint refuses the assertion that would follow.

## Styling

- An `$effect.pre` in a component's script runs at once, before the
  component's children have registered. It reads what decides (the order,
  the page) and not what is worked out from the children (the sorted
  rows): a table warned of every sort term that way.
- A column a table adds itself (the toggles, the actions) is marked
  `data-side`, never `data-pin`: the classes that release pins in a narrow
  container go by `data-pin`. What a row is drawn with beyond its cells is
  one object of getters (`RowTools` in `table/tools.ts`).
- Focus is never left on a row that is gone. A table hands it to its
  scroller, which takes it with a tab index it has for that moment only.
- A browser scrolls for a focus on something that sticks as if it did
  not, and for a box under the scroll padding (Chromium, WebKit), before
  or after it reports the focus. `keepFocusClear` in `table/reveal.ts`
  takes that scroll back with the frame that reports it, by where the
  table was last seen.
- A control that opens a modal by state focuses itself as it is pressed
  (`press` of `TableRemoval`). Safari focuses nothing for a press on a
  button, and the modal gives the focus back to what had it.
- A button that closes what it stands in takes the focus as it is
  pressed, where the browser gave it to nothing (`takeFocus` in
  `table/focus.svelte.ts` of tables): Safari takes the focus from the
  field that had it, and what hands the focus on as the editor goes finds
  it on the page. A submit button is known by the `submitter` of the
  form's `submit`.
- A component's classes come from its recipe, through `useRecipe`, which
  adds the project's overrides and the instance's `class`. A component file
  holds no class strings of its own except layout that is mechanics.
- Recipes are in `theme/recipes/`, one file per family, exported together
  from `theme/recipes.ts`. A family that outgrows the lint's 300 lines is
  split, as the form controls are into `forms.ts` and `choices.ts`. A
  class is written out in full, never assembled:
  Tailwind finds classes by reading those files as text, and
  `theme/recipes.test.ts` fails on one it turns into no rule.
- A component token is read with its default as the fallback. Where a tone
  or a variant decides the token, the axis entry declares it on the root.
- Hover and pressed styles are gated with `not-disabled:not-aria-disabled:`,
  never `enabled:`, because a recipe can land on an anchor.
- A field's state is on its root, and its parts are styled from there with a
  child selector, never with `group` or `in-`. A field can stand inside
  another field's control, and those would reach into it.
- A hit area that reaches out of a box with things in it to press lies
  behind them: the box says `relative isolate` and the pseudo-element
  `-z-1`, as `hitBand` in `theme/recipes/foundations.ts` does for the box
  of a control under a finger. In front it would take the presses on the
  text. What stands over the band and is no part of what is pressed (an
  icon, a description) says `pointer-events-none`.
- A box that clips cuts off its own hit area. Rounding that a scrollbar
  needs goes on the scroller, as on the textarea.
- Forced colors keeps borders and does not paint fills. A box that marks a
  boundary has a border, transparent where the look has none, and a fill
  that has to be seen names a system color under `forced-colors:`.
- A class that names a system color for a fill selects as narrowly as the
  class that sets the fill. A broader one loses to it, and the browser
  then paints the author's fill as the page's background, with whatever
  is drawn on it invisible.
- Forced colors dims what is natively disabled and nothing else. A part
  that only says so with `aria-disabled` names `GrayText` under
  `forced-colors:`.
- A custom property named inside a class has no underscore in its name.
  Tailwind turns an underscore in an arbitrary value into a space.
- Everything a project can restyle is a `--ui-*` token in
  `packages/ui/src/lib/theme.css`. Components read tokens through the
  `*-ui-*` utilities, never through literal values.
- A recipe names no color, radius or duration of its own, and has no `dark:`
  variant: `rounded-full` is `rounded-ui-pill`, and a radius that is a part
  of another is worked out from its token. `theme/recipes.test.ts` fails on
  one.
- Every part in a spec's Anatomy has an entry in the `parts` of its recipe
  and a key in `classes`, or the spec says that it is not styled. A button
  that a shared component draws (`ControlButton`) is handed the class of
  its part by the control.
- A token is never declared as `var(--another-token)`: an override of the
  second on a subtree would not reach the first. The current-size tokens are
  the one exception, and they are re-declared in every density scope.
- A name registered with Tailwind in `theme.css` is also listed in
  `theme/utility-names.ts`, which is what `cn` merges by. The tests fail when
  the two differ.
- Color tokens that carry text or a boundary are opaque `oklch()` values, so
  `theme/contrast.test.ts` can check them. Change a value there and the test
  says whether it still reads.
- The dark values are written twice, once for `[data-theme="dark"]` and once
  for the system setting. The tests fail when the copies differ.
- A text that clips itself needs every box between it and the width limit to
  be allowed to shrink: `min-w-0` on an item of a flex box or a grid. A
  button's label has it.
- An ancestor's `:hover` and `:focus-within` match while a layer written
  inside it has the pointer or the focus, wherever the layer is drawn.
- A trigger that fills its box does so with `after:absolute after:inset-0`.
  What is positioned and written after it stands over it: a built-in button
  takes its own presses that way. A positioned part that should not (the
  row of tags) has `pointer-events-none`, with the buttons inside it set
  back to `auto`.
- A row of a list is as tall as `--ui-item-height` when it holds one
  line: the padding of the `item` recipe leaves the line its room. A size
  that comes from a token is checked against the token, measured with a
  probe element, and not against a number.
- A field whose root is as wide as its control (`SegmentedControl`) says
  `w-fit max-w-full` on the root and gives its description and its error
  `w-0 min-w-full`: they wrap in the control's width and add nothing to it.
- A calendar in a sheet has days as tall as the hit target whatever the
  pointer says (`data-fill`). A sheet is what a phone gets, and a phone can
  report a fine pointer.
- An item of a grid or a flex box is as wide as its content at the least.
  A root that follows the room of its box says `min-w-0 max-w-full`:
  without it, what asks whether its row fits is never short of room.
- A row that may be squeezed says which of its parts gives: `min-w-0` on
  that one and `shrink-0` on the one that has to stay whole, as the month
  and the year in a calendar's header.
- A tag in a box under a floating label is lower, and stands under the
  label's line (`tagsUnderLabel` in `theme/recipes/lists.ts`). At its
  usual height it reaches into the label.
- While it is dragged a surface has `data-dragging`, and its recipe moves it
  by `--ui-drag-offset` with its transition off. A backdrop fades by `--ui-
  drag-progress` the same way.
- A modal rides an on-screen keyboard: the page stays where it is and the
  modal moves, by the visual viewport that the layers engine publishes on the
  root, its top and its height (`--ui-visual-viewport-top`, `--ui-visual-
  viewport-height`), never by the height alone. A sheet or a drawer is placed
  and sized by them. A dialog is never made smaller: its backdrop takes them
  as padding, and scrolls the dialog as a whole.
- A finger on a modal never moves the page, and no style sees to that on a
  phone: not the scroll lock, not `overscroll-behavior` on a scroller with
  nothing to scroll, and not `touch-action`, which stops at the nearest
  scroller. `keepPageStill` in `layers/page-still.ts` refuses the drag at its
  first move unless something under the finger scrolls for it. A scroller
  inside a modal needs nothing for this; a part that takes a drag of its
  own (a slider that is no `<input type="range">`) calls `preventDefault`
  itself.
- The body of a modal fades at an edge with more beyond it. `ModalFrame`
  draws it with `scrollEdges` from `scroll-area/edges.ts` and `edgeFades` in
  the recipes, and whatever draws a modal's body itself (the popover's sheet)
  attaches the same. It is no `ScrollArea`, which becomes a tab stop and
  wants a name. The header and the footer own the gap to it
  (`--ui-modal-gap`), and the body's padding is less by that much where one
  of them is its neighbor.
- A scroller whose edges fade has the size of the fade as scroll padding
  (`scroll-py-…`). `revealIn` in `layers/keyboard.ts` shows a field inside
  the scroll padding of what it scrolls, so the field is never half faded.
- A dialog's surface is written inside its backdrop (`scrollsWhole` on
  `ModalFrame`), which is its one popover. Whether a dialog is open is asked
  of the backdrop, or with `closest(":popover-open")` from the surface.
- Room that is to be scrolled is not left to the end padding of a flex box.
  Safari on iOS scrolls none of it, and Playwright's WebKit does: a dialog
  could not be scrolled out from behind the keyboard on a phone alone. A
  pseudo-element stands in the padding, as tall as it and with a negative
  margin of the same size, as on the dialog's backdrop.
- A popover scrolls by the browser's own styles (`overflow: auto`), so a
  surface's recipe says what its overflow is. One that goes on below its edge
  (`overhang` in `theme/recipes/modals.ts`) is `overflow-visible`: WebKit
  clips both ways at a rounded corner when `overflow-x-clip` asks for one.
- A container unit (`100cqw`) counts a classic scrollbar in, in Chromium.
  What has to be as wide as a scroller shows takes the measured
  `clientWidth` as a custom property, and the unit only until that is
  there (`--ui-table-view-width`).
- A table that is taller than its rows gives the rest to the rows whose
  cells have no height. One empty row without one takes all of it when the
  cells of the others have theirs; a spacer with a percentage height
  makes the scroller overflow.
- A `max-width` on a table cell holds while another column can take what
  is left. In a table as wide as its box, with a width on every column,
  the browser shares the rest among them.
- A control that fills a table cell takes the cell's room as its own
  padding, and the cell gives it up (`sort` in the table's recipe, and
  `data-sort:p-0` on the header). A hit area laid over the cell needs the
  cell to be positioned, and a pinned cell that a narrow container
  releases is not: the area would be as large as the header.

- WebKit works out a query container while elements that have just come
  are not laid out yet, when something else in the page changed in the
  same moment (an announcement is enough). A scroller inside the
  container holds nothing for that moment, and stands at its top ever
  after. What replaces what a scroller holds keeps something in it as
  tall as the content was: the scroller of a table has a pseudo-element
  for it, of the height in `--ui-table-held-height`. A height on the
  table itself does not hold, and a container further out has the same
  effect.
- What holds a height that way is never taller than what it stands for
  (`Math.floor` of the measured height). Half a pixel more is something
  to scroll, and brings a scrollbar.
- A table is a query container, and has no width of its own. In a box
  that is as wide as its content (`w-fit`) it collapses.
- A cell with a control is aligned at the top, so that a message under
  one control moves none of the others. A control without a box (a
  checkbox) is given the height of a box to be centered in
  (`data-editor` in the table's recipe).
- A scaffold scrolls inside a frame that has a height. The `Frame` is as
  tall as the screen (`h-svh`), and at least that (`h-auto min-h-svh`)
  only around a page that scrolls as a whole, which the stylesheet finds
  with `:has()`.
- A flex item with a height of its own is held to it: its least height
  is never more than that height. What is to grow past a space that has
  a height says `h-auto min-h-full shrink-0`, as a `Page` with
  `scroll="page"` does.
- A pane that keeps its place while it is out of sight (the list of a
  `ListDetailPage` behind its detail) is `invisible`, in the one cell of
  a grid with what covers it. `hidden` would lose its scroll position.
  Its visibility is in the transition on the way out alone: on the way
  in it is seen at once, or what gives it the focus as the view changes
  finds it hidden still.
- Every export of `theme/recipes.ts` of layouts is a recipe: its test
  goes through them by name. A class that several recipes share is a
  constant in `theme/shared.ts`.
- What scrolls clips, a focus ring too. The body of a popover reaches
  into the panel's padding by the room a ring takes (`--ui-focus-width`
  and `--ui-focus-offset`) and pads it back, so a control that fills the
  body keeps its ring and stands where it stood.
- What has a width of its own beside an anchor (the editor of a filter
  bar) is as wide as its sheet on a compact viewport:
  `max-ui-compact:w-full`.

## Tests

- The file name routes a test: `*.svelte.test.ts` runs in Chromium, Firefox
  and WebKit, any other `*.test.ts` runs in Node. Every test must assert.
- A browser test that measures or reads computed styles imports
  `testing/tailwind.css`; without it no utility has any effect.
- A sibling package that measures has a stylesheet of its own for it, with
  core's theme and its own (`testing/tailwind.fixture.css` of tables), and
  `src/ambient.d.ts` to declare the import. In a folder that is published,
  what is for tests has `.fixture.` in its name.
- Helpers shared by tests are `*.fixture.ts` files, and components that
  exist for a test are `*.fixture.svelte`. Tests, fixtures and `testing/` are
  kept out of the published package by `files` in `package.json`.
- A prop of a fixture is never named `props`. `render` takes that name for
  an option of its own and throws.
- Two entries of a keyed `{#each}` with one key throw in development. A
  fixture that has to render two of a kind keys them by something else,
  as `key` of a column in `table/table.fixture.ts` does.
- A test that renders on the server is a Node test, named `*.ssr.test.ts`.
- A Node test imports no fixture that imports `vitest/browser`, and
  `testing/stage.fixture.ts` does. It casts the component itself.
- `nameOf` in the stage reads a name that comes by `aria-labelledby`. An
  `aria-label` is read from the attribute.
- `not.toBeNull()` passes for `undefined`, which is what
  `closest(…)?.querySelector(…)` gives when `closest` found nothing.
  Assert what the thing is: `toBeInstanceOf(SVGElement)`.
- A new rule is tried with the rule taken out: its test has to fail then.
  Where a modal first puts focus is tested on `focusInto` with a surface
  staged by hand (`focus-scope/focus.svelte.test.ts`): through a
  component, what an attachment marks is marked after the modal has taken
  focus, and the test passes without the rule.
- `hidden` of an element is `boolean | "until-found"`, and the lint
  refuses `!element.hidden`. Compare it with `false`.
- `testing/stage.fixture.ts` renders any component inside config and density
  of the test's choosing, and has the helpers for parts, announcements and
  computed lengths. A file that reads `announced()` waits for
  `announcerReady()` in a `beforeAll`.
- The lint limits hold for tests: 50 lines to a function, which every
  `describe` callback is, and 300 to a file. Split by behavior.
- A browser test cannot switch on forced colors, reduced motion or a coarse
  pointer. It asserts that the class is there; the rendering is checked by
  emulating the setting with Playwright against the playground and reading
  computed styles. A headless screenshot does not paint forced colors.
- A test page cannot hydrate, and no test browser autofills. What depends on
  either is checked the same way, against the playground. So is what
  depends on the server and the browser disagreeing: a Playwright context
  takes a `locale` of its own.
- Playwright's headless Firefox hides every scrollbar. Compare with a probe
  element instead of expecting a value.
- The whole suite runs in about two minutes on twelve cores (127 s with tier
  1.0 of core and of forms), and stays under three. It is run once an
  increment is finished; while working, run the folders that were touched.
  A test that waits does so on a condition (`expect.poll`), and shortens a
  delay through its token or with fake timers.
- The suite's time is its volume: a single render, key or press costs 5 to
  50 ms, three browsers over. What several components share is tested once,
  on the first of them, and the others test what differs: the choosers
  after `Select` do not repeat its keys, its popup or its sheet.
- Vitest is run from the workspace root, with a path:
  `pnpm exec vitest run packages/ui/src/lib/select`. From a package's
  folder a browser test lands in the Node project and fails on its first
  import. `--reporter=json --outputFile=…` gives the time of each test.
- A fixture that opens a layer takes the motion out of it, with `still()`
  from `testing/stage.fixture.ts` or the three `--ui-duration-*` tokens at
  `0s` on its root, unless the motion is what is tested. A sheet measured
  right after it opened is still on its way otherwise.
- A test does not `await` in a loop. Cases go through `it.for`, and several
  fields are filled with `fillEach` from `field/hosts.fixture.ts`. That file
  also has a bound host and a form host for any control, and
  `testing/html.fixture.ts` reads tags and attributes out of server markup.
- A behavior with two implementations runs the same tests on both, with
  `describe.for` over the paths and the path forced in a `beforeEach`. The
  textarea's growing does, through `growBy`.
- A type is tested in a Node test, with `expectTypeOf`. `toEqualTypeOf`
  fails on a union behind `NoInfer`; assert such a type with `toExtend`
  in both directions.
- Spreading a partial of a generic component's props onto it can fail
  with "union type too complex". A fixture uses the component cast to its
  props with the default type parameter, as `Group` in
  `checkbox-group/checkbox-group.fixture.ts` is.
- A click on an element that is `aria-disabled` needs `{ force: true }`.
  Playwright waits for it to become enabled otherwise.
- `fill` in Chromium and WebKit asks `beforeinput` about the whole text at
  once. A control that refuses characters refuses the whole fill when one
  of them is not allowed.
- A test that sets module state back in `afterEach` (the theme) unmounts
  first, with `cleanup()`. A component that is still in the page reacts to
  the reset.
- A browser page that dies mid-run ("page crashed", "connection was closed")
  is a finding, not noise. Vitest names the file; `console.log` in the test
  shows up in the browser's own output under `DEBUG=pw:browser*`, which
  still works when the page has stopped answering.
- `console.log` in a browser test is not printed by Vitest. Put what you
  want to see into the message of an assertion, or write it to a file
  from a Node test.
- A test file that does not parse leaves a run of several files without
  an end. `[PARSE_ERROR]` at the top of the output is the sign. Run with
  a time limit after a script has edited test files.
- A script for a one-off look at the playground lives under
  `apps/playground/test-results/`, which git ignores. A check that is kept
  is in `apps/checks` (see Checks). These bite in either:
  - Playwright's Firefox loses its page when a locator scoped to an
    element with `role="group"` that is named by `aria-labelledby` is
    queried by role and read with `evaluate`. Query by `data-ui`.
  - WebKit runs no animation frames while a page is still loading, and a
    locator's `click` waits for them. A press before hydration is made
    with `page.mouse`.
  - The shell sets `BROWSER`, for the editor. A script that takes its
    browser from the environment uses another name.
  - The playground's `Toaster` is a popover that is always open. A script
    that asks whether a layer is open leaves `[data-layer-exempt]` out.
  - A touch pointer is emulated in Chromium with `hasTouch` and `isMobile`
    on the context: `(pointer: coarse)` matches then.
  - Firefox says "scroll-linked positioning effect" in the console of every
    anchored layer that follows a scroll. A check leaves that message out.
- The dev server has to be restarted after dependencies change. It answers
  every page with an error until then.
- A module that is missing for a moment, as when a file is renamed before
  its imports are, leaves the dev server answering every page with an error
  as well. Saving a file that imports the module brings it back.
- The test browsers are 1000 by 700, wider than the compact breakpoint. A test
  of the compact case narrows the viewport with `page.viewport` from
  `vitest/browser` and sets it back in `afterEach`.
- A test file whose tests can end with a modal open calls `cleanup()` before
  `pointerAway()` in `afterEach`.
- A fixture's exported functions are reached with `screen.component as unknown
  as { … }`. A fixture writes its default `children` before the spread, and
  `markup()` takes one root.
- A warning that is expected is caught with `vi.spyOn(console,
  "warn").mockImplementation(silence)`, and the assertion is on the spy that
  returns. A data attribute is read as `"loading" in element.dataset`; the
  lint refuses `hasAttribute("data-…")`.
- A tooltip shows after 300 ms. A test of that timing waits 320 ms, and every
  other test sets `openDelay: 0`. A page that measures where a bubble stands
  gives it room on every side, or it flips and shifts.
- `tag()` from `testing/html.fixture.ts` gives a tag without its classes. A
  class is looked for in the whole markup.
- A class that goes by a data attribute names it, so server markup is asked
  for `data-hidden=""` and never for the bare name.
- Whether a drag would move the page is asserted on the event: `swipeBy`
  resolves to whether the browser was told not to scroll. The desktop
  browsers do not move a locked page for a finger, so the page staying where
  it is proves nothing there.
- No test browser has a finger, and a pointer event a test made cannot be
  captured. `gestures/swipe.fixture.ts` drags with events of its own: a mouse
  through pointer events on the window, a finger through touch events with a
  `touches` list. A real mouse is Playwright's against the playground, and a
  real finger is Chromium's alone, through `Input.dispatchTouchEvent` of a CDP
  session.
- A `ResizeObserver` reports once when it starts to observe, a frame after the
  component has mounted. A test that changes a style and expects nothing to
  notice waits for that report first, and by a condition: on a machine under
  load the report, and that of an `IntersectionObserver`, comes more than two
  frames later. `settled` in `positioning/anchor-to.svelte.test.ts` waits
  until nothing was written for a few frames in a row.
- A pointer a test makes up has an id no real pointer has (`madeUp` in
  `gestures/swipe.fixture.ts`). Firefox numbers the mouse of each page as the
  pages come, so under the whole suite a low number is the real mouse's now
  and then. A move of the real mouse is then a move of the pressed pointer,
  and what the test pressed is dragged away.
- A time the library counts by the machine's clock (the moment after a
  tooltip has closed in which the next opens at once) is tested with that
  clock held and moved by the test: `vi.spyOn(performance, "now")`. A hover
  takes a browser under the whole suite more than a second.
- A coarse pointer is given to a test by answering the media query, as
  `coarsePointer()` in `truncate/truncate.fixture.ts` does.
- A script that edits a file the formatter has been over matches short strings
  or slices by index. A long exact string no longer matches once its line has
  been wrapped, and an assertion that stops such a script halfway leaves the
  edits before it applied.
- No test browser has an on-screen keyboard. `layers/keyboard.fixture.ts` puts
  a fake visual viewport in the window's place, to be made smaller and panned,
  can make the page say it is on iOS, and can make every element report its
  place as WebKit does on a panned page (`countFromVisual`, whose second
  argument is how far iOS has panned past the end of the page without
  saying so). What reads the
  visual viewport is tested both ways. What iOS itself does (it draws
  nothing fixed below the end of the layout viewport, and the page shows
  through around its keyboard) is looked at on a phone, on `/keyboard` in the
  playground, whose numbers are read off a screenshot.
- The props of a fixture's page are written out as an interface in the
  `.fixture.ts` and imported into the `.fixture.svelte`. The type-aware lint
  reads `ComponentProps` of a `.svelte` file as `any`, and everything built
  on it warns.
- A mock that is passed as a callback is typed as the callback:
  `vi.fn<Changed>()`, with `Changed` exported by the fixture.
- A press needs something that can be pressed. An element with
  `pointer-events: none` (a chevron) and one that stands under an open
  layer time out: press the box at a `position`, or `document.body` at a
  point that is free. Where focus is what is tested, give it with `focus()`.
- An anchored layer is placed a frame after it is shown. A test that
  measures where it stands waits for `data-placement` first; WebKit is the
  one that shows the difference.
- An open popover that is moved in the document closes. A test that wants a
  control inside a form renders it there (`formOf`), and does not move it.
- A paste is a `ClipboardEvent` with a `DataTransfer`. Firefox fills the
  clipboard of an event a script made from `dataType` and `data` in the
  init, and ignores `clipboardData` there: pass both, as `paste` in
  `tags-input/tags-input.fixture.ts` does.
- Whether a press survives the page moving under it is checked with the
  mouse held down: `page.mouse.down()`, a look at where the button is, and
  `up()`. A locator's `click` finds the button again first.
- A test that hovers a row of a menu to give it focus hovers another
  first: the first place the pointer is seen at is no move.
- Playwright's `:text-is()` matches the smallest element that holds the
  text. The label of a `Button` is in a `<span>`, so
  `button:text-is("Save")` finds nothing: `getByRole("button", { name,
  exact: true })` does.
- `ariaSnapshot()` is worked out from the page by Playwright, the same way
  in every browser. It shows that roles and names are wired as meant, and
  is no browser's accessibility tree.
- Whether a ring shows is read from `outlineWidth`. `outlineStyle` says
  `solid` at a width of nothing. Where a recipe sets the outline under
  `focus-visible:` alone it is the other way round: with no style the
  width is computed as 3px. A test there asks both (`ringed` in
  `testing/page.fixture.ts` of layouts).
- A way out that a test looks at is held: the test pauses the animations
  of what leaves, looks, and finishes them
  (`presence/presence.svelte.test.ts`). A key the driver presses takes a
  browser under the whole suite longer than the way out does, so the key
  is an event the test makes, and `flushSync()` follows it.
- What `Intl` writes is kept as a table in a `.fixture.ts` and checked in
  Node and in the browsers, as `formatting/date.fixture.ts` is. A server and
  a browser that disagree change the page as it hydrates.
- A copy and a paste by the keys of the browser (`ControlOrMeta+c`,
  `ControlOrMeta+v`) go from one field into another in Playwright's three
  browsers. A script fills and reads the machine's clipboard in Chromium
  only, with the permissions for it. What a copy took is read in a `copy`
  listener on the document, which runs after the control's own.
- A press beside a dialog closes every layer it is outside of: a popup that
  was opened from the dialog, and the dialog.
- A button that has the focus back after a dialog shows its tooltip, and
  that can lie over the button of the next row: a click there times out.
  Two walks through a dialog are two tests.
- What the table hears of with a `scroll` event (where it was last seen)
  is there a frame after the scroll. A test that scrolls and then gives
  the focus waits for the event (`scrolled` in `table/sides.svelte.test.ts`
  of tables).
- Tailwind's `rotate-…`, `translate-…` and `scale-…` write the `rotate`,
  `translate` and `scale` properties. A check reads those: `transform`
  says `none`.
- Whether motion is smooth is asked of the frames: a check reads the size
  on every animation frame and compares the largest step of a run that was
  turned back with that of a plain one.
- Node has no `KeyboardEvent`. A function that only reads a key event is
  given a plain object, cast.

- A control that is typed into commits only what its user changed: a value
  that differs from the one it had when they began. A test that wants a
  commit types; a blur alone commits nothing, and neither does a value
  set through the prop.
- Two edits a test types are apart by what the machine has to do. A test
  of a debounce sets its values in one go (`form.setValue` twice).
- What a type says of an error (`Type 'boolean' is not assignable…`) is
  the widened type: a literal `true` reads as `boolean` there. A probe of
  what was inferred compares types (`expectTypeOf`, or an equality of two
  conditional types), and reads no message.
- A function whose call is written where a type is expected (`field`
  inside `defineQuery({…})`) has the type parameters no argument sets
  inferred from that expected type. A type test declares such a value
  both ways, apart and in place.
- A specific generic type is rarely assignable to the same type of its
  constraint (`ValidatedQuery<F>` to `ValidatedQuery<Fields>`): what
  takes any of them takes the `any` erasure, which has a name of its own
  (`AnyValidatedQuery`) and one lint exemption where it is declared.
- A function with a typed signature and one for any type (`createQueryState`
  of `@privaty/ui-query`, from a definition or from metadata) makes the
  second refuse what the first is for (`schema?: never`). A mistake in the
  typed call falls through to the loose one otherwise, and compiles.
- A state that is made by a function which reads context and registers
  an effect (`createQueryState`) is made in a component alone. A Node
  test constructs the class behind it (`made` in
  `state/products.fixture.ts` of `@privaty/ui-query`), and the function
  is tested in a fixture, in the browsers and on a server.
- `toExtend<Partial<Props>>()` breaks down on the props of a component,
  which hold every attribute of its element. What a package hands a
  component is compared with `Pick<Props, keyof Handed>`: that also
  refuses a key the component does not have.
- `@ts-expect-error` covers the line after it. The formatter wraps a long
  call, and the error then stands two lines down: the call that is to
  fail is kept short enough for one line.
- The conformance fixtures of the engine are JSON that another language
  runs. Their expectations are written by hand from the wire format, never
  taken from what the TypeScript side answers.
- A script that takes a rule out to see its test fail reads both streams
  of Vitest. The failures are on the second.
- By code unit every lower-case letter comes after the upper-case ones:
  `brioche` is the last name of an ascending order and the first of a
  descending one. An expected order is worked out from that, not from the
  alphabet.
- A fixture that has to be reactive and is no `.svelte.ts` uses
  `createSubscriber` from `svelte/reactivity`.
- A table that a browser test and a server test both read keeps the
  browser out of its imports: `hands()` in `wiring/gestures.fixture.ts`
  of `@privaty/ui-forms` imports `vitest/browser` when a gesture is made.
- A tag is read out of server markup with its quotes in mind. A class may
  hold a `>`, and a pattern that stops at the first one cuts the tag
  short.

- With fake timers on, an awaited `userEvent` call and `expect.poll` move
  the fake clock on by themselves, 50 ms a retry. A test that counts
  milliseconds awaits nothing between starting a time and checking it, and
  flushes with `flushSync()`. `performance` is faked by name:
  `vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout",
  "performance"] })`.
- The test files of a folder run side by side. A failure that shows only
  when they run together is traced by throwing an `Error` that holds the
  state: the message of a failed assertion is cut short.
- A file whose tests raise toasts ends each test with `cleanup()` and then
  `toast.dismiss()`. The store is module state and outlives the page.
- A component whose form follows its width is tested as an item of a
  grid, as the page of `pagination/pagination.fixture.svelte` is. A block
  hands it the width for nothing.
- Playwright's `hasText` with a regular expression matches the text as it
  is written, the spaces around it included. An option is found by its
  label with `getByRole("option", { name, exact: true })`.
- The playground's layout holds its one `Toaster`. A check of a toast
  reads the region there, on whichever page it is.
- A new control that is a box joins the list of
  `theme/sizes.svelte.test.ts`, which holds them all to the control height
  of their size and their density. A new form control joins the table in
  `testing/form-controls.fixture.ts`, which `fields.ssr.test.ts` holds to
  one frame and `fields-busy.ssr.test.ts` to the look of a field that is
  busy; a tool it draws joins `field/busy.svelte.test.ts`, which presses
  each. It is a row of `wiring/controls.fixture.ts` and a line of
  `wiring/every.fixture.svelte` in `@privaty/ui-forms`: the first takes it
  through a form of either backend, the second checks its types against
  the wiring. A component that has nothing to do in a browser (a `Badge`)
  is rendered on a server in `components.ssr.test.ts`.
- Layers that are opened in the same moment close each other. A test that
  wants the lists of several controls opens them one after the other.
- Every test page of `@privaty/ui-forms` renders `Form`: a controller
  without one is not live. `form/pieces.fixture.ts` stages a form of
  either backend and is what a Node test reads; `form/page.fixture.ts`
  renders it and reads the page, and imports `vitest/browser`.
- A package's `exports` point at its source inside the workspace, and its
  `publishConfig` at `dist`. A check of the published types maps the name
  to `dist/index.d.ts` with `paths`, after a build.
- Playwright evaluates in a page whose scripting is off
  (`javaScriptEnabled: false`). That is how the markup a server sent is
  measured as it stands.
- A check that measures contrast walks up to the nearest fill that is
  opaque. A tint (`bg-current/10`) is not what the text stands on.
- A browser sets a native input back by itself when its form is reset, and
  the control writes its bound prop a moment later. A test that waits for
  the input waits for the bound value as well (`expect.poll(bound)`):
  read at once, it is the old one under load.
- A backend is held to the contract with `testFormBackend`
  (`testing/contract.ts` of `@privaty/ui-forms`), made over the world's
  rules and server as `testing/contract.fixture.ts` makes the shipped
  ones. A rule reads the backend's flags and never asks which backend it
  has. A new rule gets a flaw in `testing/flawed-backend.fixture.ts`:
  `contract-flaws.svelte.test.ts` fails on a rule that no flaw fails.
- A validation that has to answer late is held: `fakeForm({
  holdValidation: true })` and `releaseValidation()`, or rules whose
  promise the test resolves (`controller/gating.svelte.test.ts`). The
  validation a form runs as it goes live is held as well, and is the
  first to be let go.
- A fake form like `sveltekit` judges and sends what the page holds, and
  one like `function` what it was handed. A value without a control is in
  the submissions of the second alone.
- Core's `Pagination` says its page through the announcer whenever its
  status changes, and a change of how many pages there are is one. A test
  of what a table says by itself expects that beside it, in no order.
- The pagination names its controls "Page 2", "Next page". A button of a
  playground page or a fixture has another name, or a test presses the
  wrong one.

- A fixture whose component writes a prop of it (`editing` of a table)
  holds that in `$state` of its own, starting from the prop, and takes a
  new value when the test sets one (`editor/editor.fixture.svelte` of
  tables). A prop the component wrote is set back whenever the test
  changes another.
- An editor of a table that the test's page opened has no focus. A test
  focuses a control before it presses `Enter` there.
- A test that presses an action with a tooltip moves the pointer away
  after `cleanup()` (`pointerAway()`). The pointer is left where the
  action was, the next test's table has one in that place, and its
  tooltip opens over the action of the row above.
- A press by Playwright scrolls what it is aimed at into view. A test of
  where a scroller stands presses with `element.click()`.
- Playwright's WebKit focuses a button that is pressed, and Safari does
  not. A test of what a press does to the focus there leaves the field
  (`blur()`) and presses by script, which focuses nothing in any browser;
  the simulator is what shows the real thing.
- NVDA says "blank" of a text field that is empty. A journey holds the
  word against a key only where the focus cannot be on such a field.
- A test that scrolls a table and then changes its rows is run in WebKit
  before it is believed: `table/position.svelte.test.ts` of tables found
  what the other two browsers do not do.
- A fixture takes a config of the test's own as a prop and sets it while
  it initializes (`config` of `editor/editor.fixture.svelte`). That is
  how a label or an icon of a sibling package is shown to come from
  config.
- A test written after its rule is run both ways before it is believed:
  with the rule, and with the rule taken out. One that fails either way
  shows nothing.
- A browser goes on from where the focus last was when `Tab` is pressed,
  after that element has lost the focus too. A test that walks the tab
  stops of something it rendered again starts from an element it puts in
  front and focuses (`tabStops` in `testing/page.fixture.ts` of layouts).
- `render` of `svelte/server` takes a fixture cast to a component of its
  page (`Fixture as unknown as Component<Page>`). An interface is no
  `Record<string, unknown>`, so a helper that is generic over the props
  does not take one.
- Vitest runs what does not type-check. A test that hands a config a key
  it does not have (`defaultProps` for `defaults`) fails as if the
  component were wrong: `pnpm check` comes before a failure is believed.
- A test that counts warnings counts the ones it means, by their text. A
  fixture renders more than the test is about, and another component's
  warning is in the spy beside them.
- A fixture that says what a parent of a later phase will say (the
  collapsed sidebar and the drawer of a `SidebarPage`, to a `NavItem`)
  sets the context itself while it initializes, with the package's own
  function (`extendNavScope`).
- A viewport a test has just set (`page.viewport`, `phone()` in
  `testing/page.fixture.ts` of layouts) is known to `getUiViewport` a
  frame later. A test waits for what the script does with it, by a
  condition, before it reads anything else (`show` in
  `sidebar-page/compact.svelte.test.ts`).
- State of a fixture that follows a prop starts from the prop
  (`$state(untrack(() => given))`). A server runs no effect, and would
  render the fixture without it.
- A class that a server's markup has to hold on one element is asked of
  that element (`classesOf` in `testing/html.fixture.ts` of layouts).
  The whole markup holds it on another element soon enough.
- Whether the style and the script agree on a width is tested at the
  pixel on either side of it, with something a style shows and something
  the script renders (`reach.svelte.test.ts` of the sidebar).
- A `where` a test declares apart from its call is typed
  (`WhereInput<ProductFields>`). Alone, its literals widen, and the call
  refuses it.
- The search of a query state is an `or` group in the filter. A plain
  `contains` condition on a search field is a chip. A condition that is
  what a preset stands for is read back as the preset, and no chip
  comes: a test or a check enters a value no preset has.
- A test that reads `announced()` asks for the announcements it means,
  by how they start. A chooser says how many rows match half a second
  after the typing stopped, and under the whole suite a test is that
  slow now and then (`combobox-leave.svelte.test.ts`).

## Checks

- What the test browsers do not have (a phone's on-screen keyboard, a
  screen reader, a content security policy) is checked against the built
  playground by `apps/checks`. Its scripts are TypeScript that Node runs as
  it stands (`node src/csp.ts`): nothing that has to be compiled away, and
  a relative import ends in `.ts`.
- A check has no DOM types. What runs in the page is a string handed to
  `evaluate`, with the type of its answer:
  `page.evaluate<string[]>("window.refused")`.
- A check is a row of steps on one browser or one phone. It goes through
  them with `inTurn` from `src/in-turn.ts`, not with `await` in a loop.
- What a check reads out of JSON it did not write (a phone's answer, a
  tool's listing) is read with `at`, `numberAt` and `textAt` from
  `src/json.ts`. The lint refuses an assertion there.
- npm refuses to run inside this workspace (`devEngines`), and so does
  whatever calls it: `npx`, and Appium when it installs a driver
  (`EBADDEVENGINES`). A tool a check needs is a dependency of `apps/checks`,
  which pnpm installs and holds to the release age. Appium finds a driver
  that is one.
- pnpm fails an install on a build script it was not told about. One that
  is not wanted is `false` in `allowBuilds`, with the reason.
- `PLAYGROUND_CSP=strict pnpm --filter playground build` builds the
  playground under a content security policy, and `pnpm --filter checks csp`
  goes through every page of it. The library adds no inline script and no
  `<style>` element: rules made in script are a constructed sheet
  (`adoptedStyleSheets`), as in `theming/switch-theme.ts`.
- The workflows are in `.github/workflows`. `ci.yml` runs the gates and the
  policy check, `devices.yml` Safari in the iOS Simulator through Appium,
  and `spoken.yml` a real screen reader through Guidepup: VoiceOver with
  WebKit on macOS, NVDA with Chromium and with Firefox on Windows. Orca on
  Linux said the key and nothing else, and is left out.
- A check that is being written is tried on the branch `ci-proof`, which
  the three workflows run on beside `main` and `v1-rewrite`. Its commits
  are tries; what they come to goes onto the working branch as one commit.
- A try is linted at the root before it is pushed (`pnpm lint`): `ci.yml`
  fails on a warning, and a run that fails there has checked nothing else.
- A check says what it found as a notice (`notice` in `src/report.ts`). A
  notice stands on the run's page, which is public, so a run can be read
  without its files. The page shows about 1800 characters of one.
- GitHub answers 60 calls an hour without a token. A loop that asks it
  uses them up in minutes; the run's page (`/actions/runs/<id>`) costs
  none.
- A screen reader's tooling finds the browser by the title of its window.
  Every page of the playground has one.
- A key a screen reader check presses is the machine's own. On macOS that
  `Tab` passes over links, as Safari does unless it is told otherwise, where
  a key Playwright makes stops at them. A check finds what was said by the
  control that has the focus, not by counting keys.
- `@guidepup/guidepup` is held to 0.39.0, the newest that
  `@guidepup/playwright` 0.21 was made for. 0.40 files Orca's commands under
  their service, and the other package reads them by name alone.
- Guidepup is patched (`patches/`): its client for NVDA parsed whatever
  arrived on the socket as one message, and now reads it line by line. No
  run has shown the patch to be needed. It is kept because everything a
  reader says is asked for, which brings several messages at once.
- What the phone has on screen is said as text, `listing` in
  `src/ios/listing.ts`: a line for each thing with a name, from the tree
  assistive technology is given. It is what shows that something lies over
  the page, where no screenshot can be looked at.
- Appium shuts a simulator that was booted without its window down and
  boots it again with one. On a runner under load that second boot has
  failed to end, twice. `src/ios/simulator.ts` opens the window itself, and
  nothing is attached to the phone before Safari is open: the film of the
  screen (`src/ios/film.ts`) starts after that.
- Appium now and then finds no page in a Safari it has only just started,
  and the session fails ("none of them had pages"). Or the session is made
  and Safari stands on its start page, where a script waits two minutes
  for no answer. The check asks the page where it is once Safari is open
  (`#arrived` in `src/ios/safari.ts`), opens Safari a second time
  otherwise, and says so in a notice.
- Safari greets a new simulator with a tip that lies over the whole page
  and takes every press. It comes a few seconds after the page, so a check
  looks for it before each press, and closes it.
- What the phone calls visible is asked of the phone (`visible == 1`). A
  field it has pushed off its screen still has a place, with a `y` below
  nothing.
- The phone moves a touch to what is near it, by rules of its own. A
  simulator check of a hit area holds to what the press did, and writes
  down what it landed on.
- A color is read off the phone's screenshot (`src/ios/pixels.ts`), by the
  points of the screen. Whether a strip is a sheet's or the page's is asked
  there, and no measure of the page answers it.
- The phone finds things by kind and name. A button that opens something
  (`aria-haspopup`) is no `Button` to it but an `Other`, and a link of the
  playground's navigation has the name of the button on its page: a name
  alone finds the link.
- A text that stands in the page more than once has as many frames on the
  phone, those out of sight included. The one meant is the nearest to
  where the page has it. A finger goes by the screen's count and the page
  by its own: a text both know says how far the two are apart (`middleOf`
  in `src/ios/table.ts`).
- The phone's keyboard may have a button named like one of the page's
  (`Done`). The page's own is the one of the size the page says it has.
- The page scripts of a simulator check are exported (`detailOf` in
  `src/ios/table-rows.ts`), and are run in Playwright's WebKit with
  `hasTouch` at the phone's width against the playground before they are
  pushed. That run found the focus on the body after a delete, which no
  test at the width of a desk showed.
- While a question is asked the page behind it is inert, and the phone
  has none of its buttons: the one `Delete` it finds is the dialog's.
- A step leaves ten notices at most. What the run saw and what a tool
  logged are said by steps of their own, each `if: always()`.
- A step's summary cannot be read without a login, and neither can a log
  or an artifact. A notice can.
- With `gh` logged in, `gh run download <id>` brings a run's files: what
  each screen reader said (`journeys.txt`), and the phone's screenshots,
  its journal and the film of its screen (`ios/`). A run that was
  cancelled keeps none of them.
- What a screen reader is taken through is a journey in
  `src/spoken/journeys.ts`: a page, the control it starts at, and keys.
  What was said after each key is written down, and `heard` holds a key to
  what every reader says there (`says`) and to what none may (`never`),
  and with `on` only where the focus is on what it names: the `Tab` of
  macOS stops at no link.
  The readers word the same thing differently, so `says` asks for the
  word that matters and no sentence.
- A journey is gone through without a reader first, with
  `pnpm --filter checks silent`, which prints what has the focus after
  each key. `Tab` leaves a control that is one tab stop (the segments of a
  date), and a key that leads elsewhere than was meant costs a run.
- What a script makes a tab stop (a text that is clipped) is one a moment
  after the page has loaded. A journey that starts at such a thing has the
  tab index in its selector, and the silent run waits before its first key
  as `walk` does.
- Guidepup keeps the first phrase after a key and no more, unless it is
  asked for all of them (`screenReaderStartOptions: { capture: true }`).
  NVDA says an arrival in parts, the landmark first and the control after
  it, and the first part alone is "main landmark". The log holds one entry
  for a key, and nothing is added to it afterwards: waiting on it brings
  nothing.
- On its way into a page the tooling presses the middle of it, for NVDA,
  and whatever stands there is pressed: a checkbox was checked that way,
  and NVDA said so. `walk` in `src/spoken/journey.ts` lays something over
  the page for that moment.
- What NVDA says is not always what the page holds. A trigger that has
  just closed its list is "expanded" still, with its old value, though the
  page is right. The likely reason: NVDA reads a button or a checkbox from
  a copy of the page, which it brings up to date a moment after a change,
  and a combobox, a radio, a tab and a menu item as they are. Before such
  a finding is taken for a bug, the page is asked what it held when the
  focus came (`focusin` in a one-off script).
- The same copy is behind NVDA when the focus is given to something that
  was only just written (the Edit action of a row that was saved, the
  action a dialog returns to): it reads what stands at the old place, a
  piece of another button's name or a row cut in the middle of a word. A
  journey asks there for what places the listener, and holds the name at
  the next key that arrives by `Tab`.
- NVDA takes the first `Escape` for itself where it has gone into its
  focus mode, in a list or a text field, and the page gets the second. A
  journey that closes something there presses the key twice.
- VoiceOver is listened to until it has said how to use a control ("You
  are currently on a button…"), which is half of its run. The lines of
  `journeys.txt` leave that out, and `journeys.json` has it. Its
  preferences on a runner hold no key for those hints to be switched off
  by.
- Now and then VoiceOver's log holds those hints for a key, or the end of
  what was said of the control before, and nothing of what it arrived
  at, at the second go as at the first. A reader that
  arrives says the role at the least, so such a log shows nothing of the
  control. `walk` asks what VoiceOver has under its cursor then
  (`itemText`), the journey is held to that, and the line says "not
  caught".
- What a reader says of a date or a time follows the clock of its machine.
  A `says` there asks for a digit, not for a month.
- A server a check started is stopped by the id that listens on its port
  (`ss -ltnp`). `pkill -f` with a pattern that stands in its own command
  line stops the shell that runs it.
- `pnpm --filter checks forms` takes the playground's `/form` and
  `/remote-form` through the framework's own remote form. It runs against
  a dev server (`PLAYGROUND=http://localhost:5173`): Svelte says that
  markup differs as a page hydrates in development only. The first load
  of a page there compiles it, so the check loads both once before it
  counts anything.
- A field that is required has its marker in its label. A check finds a
  text field by role and name (`getByRole("textbox", { name, exact: true
  })`); `getByLabel` with `exact` finds none.
- A remote form validates and submits with a post to the same address,
  and a browser hands a check no body of either. Which of them a request
  was is asked of the page (`attempted`).
- A check that looks at a submission on its way holds its post with
  `page.route`, on a form with rules in the browser: an attempt there
  posts once. Without them the validation is a post as well, and comes
  first.
- `pnpm --filter checks query` takes the playground's `/query` through
  what only a browser has: a reload, a link, a step back and a step
  forward on a view that is kept in the address. It runs against a dev
  server, as the forms check does, and waits for the page to say that it
  is live (`data-live`).
- A load function reads a search parameter by name
  (`url.searchParams.get`), and SvelteKit runs it again for that parameter
  alone. A check counts the requests for `__data.json` to hold that.
- A load function that takes its time for show does so behind
  `isDataRequest`. The first paint of the page, and every check that
  opens it, would wait otherwise.
- `Tally.end()` says every failure again before the sum. A run of three
  browsers is read from its last lines.
- `pnpm --filter checks packed` packs the packages as a publish does,
  installs the tarballs into `apps/checks/consumer`, copied out of the
  repository, and type-checks, builds and opens that application. Inside
  the workspace a package is its source: nothing else shows a file the
  tarball lacks or styles that are not found from `node_modules`. A new
  package or a new entry point is imported there. The application is no
  part of the workspace and is kept out of the lint.

- A line of the playground that writes state out (`…-state`) wraps
  anywhere (`break-all`). One long word makes the page wider than a
  phone, and a finger then lands beside what it was aimed at. A check at
  the width of a phone asserts that the page is no wider than the screen
  and not panned.
- The playground's remote functions keep what they were sent for as long
  as the server runs. A check of them starts the list over first
  (`startOver`), and reads a value before it types one: a control set to
  the value its row has is not dirty, and Save stays off.
- What only WebKit does to a page is asked of Safari itself as well as of
  the test browser: the simulator sorts a table that stands down its rows
  (`src/ios/table-stand.ts`). A step that needs a scroller to overflow
  makes its box low by script, and aims the finger by a text that is in
  view where the scroller then stands.
- The check has none of the phone's keys. Text goes into the control
  that has the focus with the event a key makes (`typed` in
  `src/ios/table-edits.ts`).
- The journeys of one page are a file of their own once they are many
  (`src/spoken/table-journeys.ts`), for the lint's 300 lines.
- A journey whose keys lead over links says so (`links`), and is not gone
  through with VoiceOver. The `Tab` of macOS passes over links, and the
  keys after it would be pressed outside the page.
- VoiceOver is taken into a list of links at an entry that is a button,
  which the `Tab` of macOS stops at (`navigation-button`). What it says
  there is the list around the entry: its name and its count.
- The pages of the layouts stand outside the playground's own frame
  (`framed` in the root layout): their `Frame` is the screen. A check
  that looks for the playground's navigation or its `<main>` goes by
  `[role="main"]` there.
- What "as tall as the screen" is on a phone is asked of Safari
  (`src/ios/layouts.ts`): the frame's height beside the visual
  viewport's, and whether the phone calls the footer visible.
- NVDA reads everything a container holds when the focus is given to it
  (the main area after a skip link). A journey asks there for the name,
  and holds nothing against what follows it.
- The playground names a page that is not listed (an order of a list)
  after the nearest listed page above it. A reader's tooling finds the
  window by that title.
- What a browser does to the focus as a viewport changes is watched
  event by event in a one-off script (`focusout`, `resize`, the media
  query's `change`, each frame), with Playwright's `setViewportSize`.
  The three do it in three orders.
- `go` of the simulator's Safari waits until the page says it stands
  where it was sent, and sends it a second time otherwise. Once the call
  came back with the page before still there: `laidOut` holds for that
  page as well, and the next step's scripts ran in it.
- The step of a simulator check for a page with a floating label finds
  the field by the label it shows: the value of a filter bar's editor is
  named after its field. The silent run of a journey prints the name.
- On a public repository the runners cost nothing, and the billing page
  counts them at list price all the same, with a discount of the same
  amount. The macOS jobs are the long ones: about half an hour for the
  simulator and three quarters for VoiceOver.
- What something else says in the moment of an arrival (the page of a
  table whose rows a filter changed) is the last phrase VoiceOver has
  when the tooling asks, and the arrival is in no log. A journey names
  that announcement at the key (`beside`), and where the log holds it
  alone the journey is held to VoiceOver's cursor: that the reader is
  there, not that it said so.
- A journey that is being written is gone through alone, under the three
  readers: `gh workflow run spoken.yml --ref ci-proof -f journeys="…"`,
  with a space between the names. A run that is started by hand takes
  the place of the one a push started, and no other workflow runs.
- A macOS job that no runner takes is cancelled after a quarter of an
  hour ("The job was not acquired by Runner of type hosted"), with none
  of its steps run. It says nothing of the tree. `gh run rerun <id>
  --failed` starts the jobs that did not end well again, and those
  alone.

## Commits

- The message is a single subject line, `<scope>: <what changed>`, where the
  scope is `project` or a package name. No body, no trailers, no co-author
  lines.
- Do not commit or push unless asked. The maintainer commits and releases.
  Say "ready to push" when an increment has passed every gate, and not
  before.

## Releases

- All packages are released together, at one version. `pnpm release
  <version>` on `main` runs the gates, writes the version into every
  manifest, commits and tags `v<version>`. Pushing the tag is what
  publishes: `publish.yml` runs the gates again and publishes to npm by
  trusted publishing, with no token.
- A version with a suffix (`1.0.0-alpha.1`) goes under npm's `next` tag,
  and any other becomes `latest`.
- A package that has never been on npm cannot come through the workflow:
  trusted publishing is set up for a package that exists. Its first
  version is published by hand from the tagged commit, before the tag is
  pushed, and its trusted publisher is set at npmjs.com then.
- A script that writes a manifest replaces the line it means. A manifest
  that is parsed and written again is no longer formatted as `pnpm
  fmt:check` wants it.
