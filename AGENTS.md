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
  installed; do not lower `minimumReleaseAge` to get a newer one.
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

## Layering

- `@privaty/ui` imports no other package of the family.
- `@privaty/ui-forms` imports core.
- `@privaty/ui-tables` imports core and the main entry of forms, never
  `@privaty/ui-forms/sveltekit`, and knows nothing about query.
- `@privaty/ui-layouts` imports core only.
- `@privaty/ui-query` imports core and the query engine. It may import tables
  in tests, to check that what it hands a table still fits one.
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
  rest warn. Fix a finding in the code first. A rule goes to `off` in
  `oxlint.config.ts` only when a library's types leave no way to satisfy it,
  with a comment saying which. The gate is no warnings, not only no errors.
- A package's public surface is its entry points in `package.json`. Folders
  under `src/lib` are internal and free to move. Exports are named, and
  relative imports end in `.js`.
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
- A control tells the engine whether its target can take a label's `for`
  (`labelable`). A group says no: its target is a `<div>`, and the label
  names it by id.
- A state HTML has no attribute for (a checkbox's `indeterminate`) is set
  as a property in an effect and marked with a data attribute, which a
  server can render and the styles go by. It is never written as an
  attribute.
- Each radio of a `RadioGroup` has a name of its own and `form=""`. Radios
  that share a name are one group to the browser, and in WebKit so are all
  radios without one; the browser then decides the tab stop and moves the
  choice itself. The radio group's spec has what each browser does.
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
  direction mark, U+2212) is written as `\uXXXX` with upper-case hex, never
  as the character. A script that writes a source file can decode the
  escape on the way; grep the file for the escape afterwards.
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
- An option of `Overlay` that reads the overlay it is given to needs the
  annotation `const overlay: Overlay = new Overlay(…)`. Without it the type
  refers to itself.
- What comes and goes with a transition is rendered while `Presence` says
  `present`, with `data-state` from it. Presence is false on a server, so what
  a server may render open is rendered by its own condition as well: `{#if
  open || presence.present}`.
- A height collapses from a length, never from `auto`. The measured height is
  written as a custom property in an `$effect.pre`, a layout value is read to
  make it the starting point, and the recipe takes it to zero. `Alert` does.
- Whether the viewport is compact or the pointer coarse is asked of
  `presentation/viewport.svelte.ts`. Markup that has to be right at first
  paint uses the `max-ui-compact:` variant instead.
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

## Styling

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
- A popover scrolls by the browser's own styles (`overflow: auto`), so a
  surface's recipe says what its overflow is. One that goes on below its edge
  (`overhang` in `theme/recipes/modals.ts`) is `overflow-visible`: WebKit
  clips both ways at a rounded corner when `overflow-x-clip` asks for one.

## Tests

- The file name routes a test: `*.svelte.test.ts` runs in Chromium, Firefox
  and WebKit, any other `*.test.ts` runs in Node. Every test must assert.
- A browser test that measures or reads computed styles imports
  `testing/tailwind.css`; without it no utility has any effect.
- Helpers shared by tests are `*.fixture.ts` files, and components that
  exist for a test are `*.fixture.svelte`. Tests, fixtures and `testing/` are
  kept out of the published package by `files` in `package.json`.
- A prop of a fixture is never named `props`. `render` takes that name for
  an option of its own and throws.
- A test that renders on the server is a Node test, named `*.ssr.test.ts`.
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
- The whole suite runs in under a minute. A test that waits does so
  on a condition (`expect.poll`), and shortens a delay through its token or
  with fake timers.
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
- A script for a check against the playground lives under
  `apps/playground/test-results/`, which git ignores. Three things bite
  there:
  - Playwright's Firefox loses its page when a locator scoped to an
    element with `role="group"` that is named by `aria-labelledby` is
    queried by role and read with `evaluate`. Query by `data-ui`.
  - WebKit runs no animation frames while a page is still loading, and a
    locator's `click` waits for them. A press before hydration is made
    with `page.mouse`.
  - The shell sets `BROWSER`, for the editor. A script that takes its
    browser from the environment uses another name.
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
  notice waits for that report first.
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

## Commits

- The message is a single subject line, `<scope>: <what changed>`, where the
  scope is `project` or a package name. No body, no trailers, no co-author
  lines.
- Do not commit or push unless asked. The maintainer commits and releases.
  Say "ready to push" when an increment has passed every gate, and not
  before.
