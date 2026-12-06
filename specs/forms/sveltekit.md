# Submitting through SvelteKit: `remoteForm`

Status: Built (2026-12-06) · Tier 1.0 · Phase 1 · v0: the only way; built into the
`Form` component

## Purpose

The second way to make a form: a [controller](controller.md) on top of a
SvelteKit remote `form` function. It is for pure SvelteKit applications,
where the server that renders the page is also the one that stores the
data.

A form made this way gives up nothing compared with one made with
[`createForm`](submission.md), and keeps everything remote forms offer:
field issues raised by the server's schema or by the handler, a preflight
schema for instant checks, queries refreshed in the same round-trip, and
redirects.

It lives in its own entry point, `@privaty/ui-forms/sveltekit`, so that
the main entry imports nothing from SvelteKit. The differences from the
function backend are in
[one table](backend.md#how-the-two-backends-differ).

## API

### `remoteForm`

```ts
// @privaty/ui-forms/sveltekit
function remoteForm<Input extends RemoteFormInput, Output>(
  form: RemoteForm<Input, Output> | Omit<RemoteForm<Input, Output>, "for">,
  options?: {
    /** Standard Schema for instant checks in the browser (the preflight). */
    schema?: StandardSchemaV1<Input, unknown>;
    /** Starting values by field path. A field without one starts empty. */
    initialValues?: Partial<Input>;
    /** The id of the form's element. Default: derived from the remote form. */
    id?: string;
  },
): FormController<Input, Output>;
```

- `form` is a SvelteKit remote form, or one of its keyed instances
  (`form.for(key)`), which is how several copies of one form coexist: one
  per table row.
- The controller's value type is the remote form's input type, so field
  paths in the [wiring](wiring.md) are checked against it.
- Everything else about the returned controller is in
  [controller](controller.md).

## Behavior

### What is sent

- The browser collects the form data from the named controls that are
  inside the `<form>` or associated with it through the `form` attribute
  ([wiring](wiring.md#controls-outside-the-forms-element)), and the
  framework sends it. The controller's own copy of the values is not what
  is sent.
- Values therefore travel as strings, in the formats core documents for
  each control ([conventions §13](../conventions.md#13-language-and-formats),
  [field engine](../core/engines/field.md#form-participation)): a number
  as a plain decimal string, a date as an ISO string, a checked box as its
  value, a list as one entry per item.
- A field whose control is not in the document is not sent. A value the
  user never sees is put there with
  [`HiddenInput`](components/hidden-input.md).
- The name each control carries is the framework's own name for that
  field and kind. It comes from the backend through the wiring; a
  hand-written `name` would get it wrong.

### Validation

- With a `schema`, the preflighted instance of the remote form is used for
  everything, so checks run in the browser on every edit with no request.
- Without one, each edit is validated by a request to the server,
  debounced.
- The server always judges a submission, by the remote function's own
  schema and then by its handler, which can raise issues for a field or
  for the form with `invalid(…)`.
- The [validation model](validation.md) decides when any of this is asked
  for and shown; it is the same model as for the function backend, driven
  by different [flags](backend.md#what-the-four-flags-decide).

### Server issues

- They are the remote form's issues. Their paths are turned into dotted
  strings.
- They cannot be refreshed by the browser's own checks, so while any are
  present the controller asks the server again as the user edits
  ([validation](validation.md#server-issues)). A rule the server's schema
  judges then updates live.
- Issues the handler raised itself cannot be re-judged by a validation
  request, because that runs the schema and not the handler. A passing
  request clears them, and the next submit judges them again.

### After a success

- The result of the remote function is handed to `onsuccess`.
- The form resets, unless `resetOnSuccess` is off.
- Refreshing data is SvelteKit's: queries the handler refreshes come back
  in the same response, and a redirect from the handler is followed. The
  package does not interfere with either and adds nothing to them.

### How it maps onto `FormBackend`

The remote-form API is experimental. Every row is re-verified against the
installed SvelteKit when this is built, and never taken from memory.

| `FormBackend`           | SvelteKit remote form                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| With a `schema`         | The preflighted instance is used for everything.                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `clientValidation`      | `true` when a `schema` was given.                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `serverValidation`      | `true`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `keepsServerIssues`     | `true`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `submitsNatively`       | `true`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `formAttributes`        | The attributes from enhancing the form, copied with their getters, so `action` stays the framework's. The enhance callback hands the attempt to `onsubmit`, and the `submit()` the framework gave that callback is what sends it.                                                                                                                                                                                                                                                        |
| `fieldName(path, kind)` | The `name` the matching field reports for that kind of input: `as("text")`, `as("number")`, `as("checkbox")`, `as("select multiple")`. An index segment addresses the matching entry of the framework's list field, and the name is the framework's own spelling for it. A list of numbers has no input type of its own: its name is that of a multiple select with the framework's mark for a number, `n:`, before it, which is what makes the server read each entry back as a number. |
| The default form `id`   | A hash of the remote form's action, read after it is decoded: a server and a browser spell the same action differently. A keyed instance has its key in its action, so it has an id of its own.                                                                                                                                                                                                                                                                                          |
| `setValue`              | Sets the matching field, so the framework's own field state stays in step with controls that fire no DOM events (hidden inputs).                                                                                                                                                                                                                                                                                                                                                         |
| `validate("client")`    | `validate({ all: true, preflightOnly: true })`.                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `validate("full")`      | `validate({ all: true })`: the preflight schema, and then the server if that passes. Resolves at once on a server.                                                                                                                                                                                                                                                                                                                                                                       |
| `issues()`              | All issues of the form, with dotted paths.                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `clientValid`           | The framework does not say which of its issues came from the server, so the backend cannot read this off the issue set. The `schema` it hands the framework as its preflight is wrapped, and the wrapper notes the verdict each time the framework runs it: the backend and the framework's own gate cannot disagree, and the schema runs once. `true` without a schema.                                                                                                                 |
| `dismissServerIssues`   | Nothing. The server is asked again instead.                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `submit(values)`        | The `submit()` of the enhance callback: `success` with the form's result, or `rejected` with an error whose `cause` is the issues. `values` is ignored. Outside a submit event it throws.                                                                                                                                                                                                                                                                                                |
| `readInput()`           | `readInput(form)`: the form data of the element, read back by the names the backend handed out and by their kinds. A checkbox is read from the control, since form data has no entry for one that is not checked.                                                                                                                                                                                                                                                                        |
| `reset()`               | The issues are hidden at once. The framework is told of a `reset` event that is cancelled, which it takes for a reset all the same: it clears its issue set a tick later and the document is left alone. An answer of the server that arrives after that is let go of the same way.                                                                                                                                                                                                      |

Facts about the framework that shaped this design, established against
its source during v0 and to be re-verified:

- Validation and submission read the live form data, not tracked field
  state. That is why the document is what is sent, and why core's hidden
  inputs make custom controls work with no special handling.
- Issues carry an internal marker for "came from the server" that is not
  readable from outside. Preflight-only validation keeps server issues
  unless a preflight issue lands on the same field; full validation
  replaces the whole set.
- With a preflight schema, the framework checks it before the enhance
  callback runs and silently drops a submit that fails it. The `Form`
  component therefore listens to the native submit event itself, so a
  blocked attempt still opens the error gates
  ([validation](validation.md#submit-attempt)).
- That gate blocks on preflight issues only. Lingering server issues pass
  through to the submit, which is what re-judges them.
- A server validation request runs the server's schema, not the handler.
- A remote `command` that fails validation answers with a bare error and
  no issues. Only remote `form` functions bring field issues back, which
  is why this backend exists next to `createForm`.

### Before the form is live

- A remote form is [ready](controller.md#ready) from the first paint: the
  browser can submit it without script, so its submit button is not held
  back and its fields are not locked. (A form made with `createForm` locks
  both until it is live;
  [submission](submission.md#before-the-form-is-live).)
- Text typed before the script has loaded is in the document, and the
  document is what is sent, so it is not lost.
- The controller's own copy (for `dirty` and for instant checks) catches
  up when the form goes live: the controller asks the backend for the
  document's current values
  ([`readInput`](backend.md#formbackend)) and adopts every one that
  differs from the initial value, as an edit
  ([validation](validation.md#at-mount)).

### Without JavaScript

Not a goal, and not tested ([README](README.md#scope)). SvelteKit gives a
remote form a real action, so a native submit before or without script may
well work, and issues the server then renders back are picked up as
server issues when the form goes live. The package makes no promise about
any of it: core's custom controls and popups need script, and no part of
this spec is written to keep a script-less path working.

### Server rendering

- `remoteForm` runs during server rendering. The first render carries each
  field's name and initial value, and any issues the remote form already
  holds.
- Nothing is validated on the server by the controller.

## To verify when building

- Every row of the mapping table, and every fact in the list under it,
  against the installed SvelteKit, with a test per row.
- How the framework spells the name of a list entry and of a nested field,
  and that issue paths for them come back as the same dotted path
  (see FO7).
- That a keyed instance has its own issue set, pending state and default
  form id.
- That single-flight refreshes and redirects behave as in a form the
  package does not manage.
- That the verdict the backend notes for `clientValid` is the one the
  framework's own preflight reached, so the two never disagree.
- That hydration keeps text typed into a server-rendered input, and that
  the backend can read it from the document on mount.
- That a list of numbers is named and read back as numbers by the
  framework's field for the `"number-list"` kind.

## Decisions

Dated entries were settled on 2026-12-01 and are recorded in
the [tracker](../README.md#decisions-so-far) as D26 and D27.

- **SvelteKit stays first-class** (D26, 2026-12-01). The API-first model is the
  default, but a pure SvelteKit application must not get a worse
  experience for being one. This backend gives it field issues from the
  server, preflight, refreshes and redirects, with the same controller,
  wiring and components as every other form.
- **Built on remote `form` functions, not commands.** Commands do not
  return field issues. A command can still be used with
  [`createForm`](submission.md#with-sveltekit) where that does not matter.
- **The document stays the source of what is sent.** It is how the
  framework works, it keeps native form semantics, and core's controls
  already put the right strings there. Sending the controller's typed
  values instead would mean bypassing the framework's own handling.
- **A separate entry point.** The main entry stays free of framework
  imports.
- **The package adds nothing to data refreshing.** SvelteKit's own
  mechanisms are complete; wrapping them would only create a second way.
- **No promise about script-less use** (D27, 2026-12-01).
- **`clientValid` is computed, not read.** The framework keeps server and
  preflight issues in one set with a marker that is not public. Running
  the schema a second time is cheap and is the only honest way to know
  whether the browser's rules pass.

Found while building, against SvelteKit 3.4.0, on 2026-12-06:

- **Every fact under the mapping holds in 3.4.0.** They were read again
  in the framework's source, a stand-in for a remote form was written
  from it for the package's tests, and a form on a real remote form was
  taken through them in the playground, in Chromium, Firefox and WebKit:
  the names for each kind and for an entry of a list, what the server
  reads back, the id after hydration (a key with a space and a slash
  included), the preflight, an issue raised with `invalid(…)`, an issue of
  the form as a whole, a reset, a success, and a second form on a remote
  form that was refused. That look was a one-off. The check that is kept came with
  phase 3: `apps/checks/src/forms.ts` goes through the playground's
  `/form` and `/remote-form`, and CI runs it against a dev server, which
  is the one place Svelte says when markup differs as a page hydrates.
- **The types of a remote form are the framework's.** They are declared
  with `$app/server`, not exported by `@sveltejs/kit`, and the entry
  refers to them there. `remoteForm` takes the two types the framework
  gives a remote form and a keyed instance, so the input and the output
  are inferred from either.
- **Every named control of the form carries the framework's name.** The
  server refuses a form with a field it does not know by name
  (`form_field_unbound`), so nothing in a remote form is named by hand.
- **A remote form keeps its issues for the life of the page.** It is one
  object for every component that imports it. A controller made on a
  remote form that an earlier form on this page rendered therefore lets
  go of what it holds, where a first one shows it: after a submit without
  script, what the server rendered is the reason the page is there.
- **`clientValid` by a wrapped schema, not by a second run.** The draft
  ran the `schema` against the framework's input itself. The framework's
  own run is the one that decides, and it can be listened to. One limit:
  an instance without a key shares its preflight with the keyed instances
  that were given none of their own.
- **A throw out of the submit is the form's, not the page's.** The enhance
  callback catches what the controller's part throws and reports it with
  `reportError`. Left alone it becomes the framework's error page.

Found by the contract tests, on 2026-12-06:

- **What the server refused is hidden while the next submission is on its
  way.** The framework replaces a remote form's issues when the answer
  arrives, not when the request leaves (`form.svelte.js` of 3.4.0). The
  [backend contract](backend.md#server-issues) has them gone at send, so
  the backend hands out none from the moment it sends until the answer is
  in. Before, a form kept the message of the last refusal beside a button
  that was busy sending again. The kept check holds a submission of the
  playground's `/remote-form` on its way and looks: with the hiding taken
  out, the message stayed in Chromium, Firefox and WebKit.

## Acceptance checklist

- [x] Nothing outside this entry point imports from SvelteKit.
- [x] Every row of the mapping is verified against the installed version,
      with a test per row.
      _Each row has a test against the stand-in. What a page can show of them holds on the framework itself, in the kept check: the names by kind, what the server reads back, the id, the preflight, both kinds of validation, the issues, a reset and a success._
- [x] A form of core controls of every kind (text, number, checkbox,
      select, date, multi-select) submits the values the user sees, as the
      strings core documents.
      _Every control of core against the stand-in, in its [journey](wiring.md#decisions); one of each kind against the framework, in the kept check._
- [x] The name on a control's native or hidden input is what the server
      receives the value under.
      _The kept check (`pnpm --filter checks forms`), on the playground's `/remote-form`, in Chromium, Firefox and WebKit. The server answers with what it received under each name._
- [x] A field issue from the server's schema, and one raised with
      `invalid(…)` in the handler, each appear at their field; a form
      issue appears in `FormError`.
      _The kept check (`pnpm --filter checks forms`), on the playground's `/remote-form`, in Chromium, Firefox and WebKit._
- [x] With a `schema`, edits are checked without a request; without one,
      with a debounced request.
- [x] While server issues are present, edits ask the server again; a
      clean answer returns to browser-only checks.
- [x] A keyed instance (`form.for(key)`) gives an independent controller
      with its own form `id`, identical on server and browser.
      _The kept check (`pnpm --filter checks forms`), on the playground's `/remote-form`, in Chromium, Firefox and WebKit. Two instances side by side, one key with a space and a slash._
- [x] A path with an index segment gets the name the server reads the list
      entry from, and an issue for that entry appears at its control.
- [x] A control associated with the form through the `form` attribute is
      part of what is validated and submitted.
- [x] Queries refreshed by the handler update the page, and a redirect is
      followed, exactly as without this package.
      _The kept check (`pnpm --filter checks forms`), on the playground's `/remote-form`, in Chromium, Firefox and WebKit. The refreshed query arrives with the form's answer, on no request of its own._
- [x] `clientValid` (and so `form.valid`) is false exactly when the
      preflight schema fails, and stays true while only server issues are
      present.
- [x] Text typed before the form is live is sent with a submit, and is in
      `form.values` once the form is live.
      _The kept check (`pnpm --filter checks forms`), on the playground's `/remote-form`, in Chromium, Firefox and WebKit. The page's scripts are held back while the text is typed._
- [x] A `MultiSelect` of numeric ids wired with `form.list` sends and
      reads back numbers.
      _Against the stand-in, with the control. The name and what the server reads back were seen on a real remote form with hidden inputs._
- [x] This backend passes the shared [backend](backend.md) contract tests.
      _Over the stand-in for a remote form, in the three browsers. The one rule it had broken is held on the framework's own remote form as well, by the kept check._

## Open questions

| #   | Question                                                                  | Leaning                                                                                                                                               |
| --- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| FO7 | How are list values named in the form data (`tags`, `tags[]`, `tags[0]`)? | Whatever the framework's field reports for a list; core renders one hidden input per value under that one name. Verify against the installed version. |
