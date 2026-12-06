# Submitting through a function: `createForm`

Status: Built (2026-12-06) · Tier 1.0 · Phase 1 · v0: new

## Purpose

The default way to make a form. `createForm` returns a
[controller](controller.md) that holds the form's values as typed values
and submits them by calling a function the project supplies: a generated
API client call, a plain `fetch`, anything that returns a promise.

It is built for an application with its own API. The browser calls the API
directly. The API is the authority on what is valid: it is used by
integrations as well as by this form, so it validates everything it
receives, and the form shows what it answers. Nothing validates on a
server in between.

This document is one of the two [backends](backend.md). The other, for
pure SvelteKit applications, is [`remoteForm`](sveltekit.md). The
differences between them are in
[one table](backend.md#how-the-two-backends-differ).

## API

### `createForm`

```ts
// @privaty/ui-forms
function createForm<Values extends object, Result = unknown>(
  options: FormOptions<Values, Result>,
): FormController<Values, Result>;

interface FormOptions<Values, Result> {
  /** The starting value of every field. */
  initialValues: Values;

  /** Sends the values. Resolve on success; reject on anything else. */
  submit: (values: Values) => Result | Promise<Result>;

  /** Rules checked in the browser, for instant feedback only. */
  schema?: StandardSchemaV1<Values, unknown>;

  /** Reads a rejected submit as issues. Default: `form.mapError` from config. */
  mapError?: FormErrorMapper;

  /** The id of the form's element. Default: generated. */
  id?: string;
}

/** Returns the issues an error describes, or `null` when the error is not
 *  about the data that was sent. */
type FormErrorMapper = (error: unknown) => readonly FormIssue[] | null;
```

`FormIssue` is `{ path: string | null; message: string }`
([backend](backend.md#formbackend)).

- **`initialValues`** gives the form its fields and their types. Field
  paths in the [wiring](wiring.md) are checked against it. Where a
  starting value does not say enough about the type (`price: null`), give
  the type explicitly, `createForm<ItemInput>(…)`, or let it follow from
  the parameter of `submit`.
- **`submit`** receives one object with the current values and returns
  whatever the application wants back (the created record, nothing).
  It is called in the browser only.
- **`schema`** is optional. Without it nothing is checked until the API
  answers.
- **`mapError`** is normally not passed: an application has one API and
  one error format, so the mapper is set once in config.
- **`id`** is normally not passed. The default is unique among the forms
  of a page, on a server and in a browser, and is not the same string on
  both: hydration writes the browser's onto the form and onto every wired
  control at once. Where something outside the form goes by the id (a
  stylesheet, a test), pass one built from the component's own generated
  id (`$props.id()`), which is the same on both.

Where and when to call it, and what the returned controller offers, is in
[controller](controller.md#creating-a-controller).

### `mapProblemDetails`

```ts
// @privaty/ui-forms
const mapProblemDetails: FormErrorMapper;
```

The built-in mapper, and the default value of `form.mapError`. Exported so
a project can wrap it; see [The built-in mapper](#the-built-in-mapper).

## Behavior

### The values

- The controller holds the values in their own types: a number is a
  number, a list is a list, a date is the ISO string core's date controls
  produce, a checkbox is a boolean. Nothing is read from the document.
- `submit` receives a plain object, a snapshot taken when the submit
  starts: the initial values with every edit and every `setValue` applied.
  It is not reactive and may be changed or passed on freely.
- **Everything the controller holds is sent**, whether or not a control
  for it is on screen. A value the user never sees (the id of the record
  being edited, a parent id) is simply an entry in `initialValues`, or is
  set with `form.setValue`. [`HiddenInput`](components/hidden-input.md)
  does the same from markup.
- A section of a form that is hidden conditionally keeps its values. If
  they must not be sent while hidden, the project removes them in
  `submit`, or clears them when the section hides.
- Shaping the request is the project's job, in `submit`: renaming keys,
  nesting, leaving out empty strings, turning `""` into `null`.

### Instant checks

- With a `schema`, the values are checked in the browser. When that
  happens (once when the form's `Form` mounts, on every edit, after a
  reset) and whether the results are _shown_ is the
  [validation model](validation.md)'s business and is the same for both
  backends.
- The schema only checks. `submit` receives the values the controller
  holds, not the schema's output, so a schema that transforms does not
  change what is sent.
- A schema issue's path is turned into a dotted string; an issue with no
  path belongs to the form.
- A schema may be asynchronous. Results are applied in the order they were
  requested.
- The schema is a convenience for the user. It can be weaker than the
  API's rules, never the reason something is accepted.

### Submitting

When a [submit attempt](validation.md#submit-attempt) has passed the
browser-side gate, `submit(values)` is called once. While its promise is
pending the form is submitting.

| The promise                                         | Outcome  | What happens                                                                                                 |
| --------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------ |
| Resolves                                            | Success  | The resolved value is the result handed to `onsuccess`.                                                      |
| Rejects, and `mapError` returns one or more issues  | Rejected | The issues become the form's server issues.                                                                  |
| Rejects, and `mapError` returns `null` or no issues | Failure  | The rejection is the form's submit error; [`FormError`](components/form-error.md) shows the general message. |
| `mapError` itself throws                            | Failure  | As above, with the mapper's error.                                                                           |

What each outcome does to the form (reset, focus, callbacks) is in the
[validation model](validation.md#submit-attempt).

A client that returns errors as values instead of throwing does not fit
this directly. Either configure it to throw, or throw in `submit`:

```ts
submit: async (values) => {
  const { data, error } = await createItem({ body: values });
  if (error) throw error;
  return data;
},
```

### Server issues

- An issue with a path is shown at the field with that path. An issue
  whose path matches no mounted field, and an issue with `path: null`, is
  shown by [`FormError`](components/form-error.md). So a rejection is
  never invisible.
- A path that points inside a field's value belongs to that field: an
  issue at `tags.2` is shown at the control wired to `tags`.
- A server issue on a field is removed as soon as the user changes that
  field, together with any at a path under it (`tags.2` when `tags`
  changes). The form cannot know whether the new value is acceptable, only
  that the complaint was about the old one.
- All server issues are removed when the next submission is sent, and by a
  reset. A submit attempt that the schema blocks sends nothing, so it
  leaves them.
- Server issues never block a resubmit and do not count against
  `form.valid`; only the schema's issues do.

### The built-in mapper

`mapProblemDetails` understands an error response in the problem-details
format (RFC 9457) that carries a list of validation errors, which is what
Huma produces:

```json
{
  "title": "Unprocessable Entity",
  "status": 422,
  "detail": "validation failed",
  "errors": [
    { "message": "expected length >= 3", "location": "body.name", "value": "ab" },
    { "message": "expected number >= 0", "location": "body.price", "value": -1 }
  ]
}
```

**Finding the document.** A client may throw the parsed document itself,
or an error object that carries it. The mapper looks in these places, in
this order, and uses the first that qualifies:

1. the thrown value itself
2. its `body` property
3. its `data` property
4. its `error` property
5. its `cause` property
6. `response.data` on the thrown value

A candidate qualifies when it is an object whose `errors` member is a list
with at least one entry that has a non-empty string `message`. Strings are
not parsed: a client that throws the raw response text needs a mapper of
its own. Nothing else about the thrown value is read. In particular the
HTTP status plays no part, neither the response's nor the document's
`status` member: a 400 and a 422 with the same `errors` list map the same
way.

**From entry to issue.** Each entry of `errors` with a non-empty string
`message` becomes one issue, in order; other entries are skipped. The
entry's `message` is the issue's message. Its `value` member is ignored.
Its `location` gives the path:

| `location`                                                                            | `path`                                                        |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| `body.name`, `body.address.street`                                                    | The rest after `body.`: `name`, `address.street`.             |
| With bracketed indexes: `body.items[0].name`                                          | Each `[n]` becomes a segment: `items.0.name`.                 |
| No known prefix: `name`, `items[0].name`                                              | Taken as a path into the body, as is: `name`, `items.0.name`. |
| `body` alone                                                                          | `null`: the issue belongs to the form.                        |
| Starts with `query.`, `path.`, `header.` or `cookie.`, or is one of those words alone | `null`: the value was not a field of this form.               |
| Missing, empty or not a string                                                        | `null`.                                                       |

**When it returns `null`.** When no candidate qualifies, and when a thrown
value is not an object at all. It never throws: a property that cannot be
read counts as absent. The top-level `detail` and `title` are never used
as a message: a server error has them too, and their text is not safe to
show (FO17).

A project with another format sets its own mapper once:

```ts
setUiConfig({
  form: {
    mapError: (error) => myApiIssues(error) ?? mapProblemDetails(error),
  },
});
```

### Messages

Every issue's `message`, from the schema or from the API, goes through
`form.resolveMessage` before it is shown
([controller](controller.md#configuration)). That is the place to
translate, or to replace an API's technical wording.

### Before the form is live

The form is _live_ once its [`Form`](components/form.md) has mounted in
the browser. Until then no script is listening, and this backend has no
other way to submit.

- [`SubmitButton`](components/submit-button.md#before-the-form-is-live) is
  disabled until the form is live, and looks disabled. A form whose
  default button is disabled is also not submitted by `Enter`.
- Wired controls take no edits until the form is live: the
  [wiring](wiring.md#what-the-wiring-supplies) supplies `readonly="busy"`
  while `form.ready` is false. They are drawn as they will be once it is:
  nothing in the form changes its look at hydration but the submit button. The controller holds the values, and it only
  hears of an edit through a callback that does not exist before
  hydration, so text typed into a server-rendered field in that window
  would be shown and then silently not sent. Locking the fields for that
  moment means nothing a user types can be lost. Server markup and the
  browser's first render agree (both locked); the lock lifts when the
  `Form` has mounted.
- The `<form>` has `method="post"` and no `action`. If a native submit
  happens anyway (a hand-written submit button), the browser posts the
  named values to the page's own address in a request body. Nothing there
  accepts them, and they never appear in the address bar.
- `novalidate` is always set; the form never triggers the browser's own
  validation.
- Working without JavaScript is not a goal
  ([README](README.md#scope)). The page renders with its initial values;
  the form works after hydration.

### Server rendering

- `createForm` runs during server rendering, in the component's script,
  with the same `initialValues` as in the browser, so the markup matches.
- It never calls `submit` on the server and never runs the schema there.
  `form.valid` is `true` until the browser has checked; the submit button
  is disabled until then in any case.
- There are no issues in server-rendered markup.

### How it maps onto `FormBackend`

| `FormBackend`           | Function backend                                                                                                                                                  |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `clientValidation`      | `true` when a `schema` was given.                                                                                                                                 |
| `serverValidation`      | `false`.                                                                                                                                                          |
| `keepsServerIssues`     | `true`.                                                                                                                                                           |
| `submitsNatively`       | `false`.                                                                                                                                                          |
| `formAttributes`        | `method="post"`, `novalidate`, and a submit handler that cancels the native submit, checks the schema, and calls `onsubmit` if it passes.                         |
| `fieldName(path, kind)` | The path itself. The name is there for autofill and password managers; nothing reads it back.                                                                     |
| `setValue`              | Nothing. The controller's copy is the only one.                                                                                                                   |
| `validate("client")`    | Runs the schema against the controller's values.                                                                                                                  |
| `validate("full")`      | The same.                                                                                                                                                         |
| `issues()`              | The schema's issues, then the server issues.                                                                                                                      |
| `clientValid`           | Whether the last run of the schema found no issue. `true` without a schema. The backend keeps the two kinds of issue in separate lists, so this is a direct read. |
| `dismissServerIssues`   | Removes the server issues at that path and at every path under it.                                                                                                |
| `submit(values)`        | Calls the project's `submit`; see [Submitting](#submitting).                                                                                                      |
| `reset()`               | Removes the server issues.                                                                                                                                        |
| `connect(settings)`     | Takes `form.mapError` from config, unless the `mapError` option was given.                                                                                        |
| `readInput`             | Not implemented. The fields are read-only until the form is live, so the document cannot hold anything the controller does not.                                   |

### With SvelteKit

`createForm` needs nothing from SvelteKit and works in a SvelteKit
application whose data comes from an API: the page is rendered on the
server with data the server loaded, and the form talks to the API from the
browser.

A SvelteKit remote `command` can be passed as `submit`. It then behaves
like any other function, with one limit: a command that fails its schema
answers with a bare error and no field issues, so the user gets the
general message. A form that needs the server's field issues in a pure
SvelteKit application uses [`remoteForm`](sveltekit.md).

## To verify when building

- The API framework's real output, against
  [the built-in mapper](#the-built-in-mapper): member names, the spelling
  of `location` for nested fields and list entries, and what it sends for
  a body that could not be parsed at all.
- What the generated client throws when it is configured to throw: the
  parsed error document, or an error object that wraps it.
- That a read-only field before hydration behaves the same in every
  supported browser and for every core control (a custom trigger as well
  as a native input), and that the lock lifts without a visible jump.
- That a disabled default button stops `Enter` from submitting before
  hydration in every supported browser.

## Decisions

Dated entries were settled on 2026-12-01 and are recorded in
the [tracker](../README.md#decisions-so-far) as D26 and D27.

- **The browser calls the API directly, and the API is the authority**
  (D26, 2026-12-01). The API serves integrations too, so it has to
  validate whatever a form does. A second validating layer in between
  would only repeat it.
- **A function, not an adapter per API style.** REST with a generated
  client, a hand-written `fetch`, a remote command and a future RPC client
  are all "an async function that takes the values". The package needs to
  know nothing more.
- **Typed values, held by the controller.** A JSON API wants numbers,
  booleans and lists. Reading strings back from the document and coercing
  them, as form data requires, would be work done only to undo it.
- **Rejecting means failure or rejection; the mapper tells them apart.**
  A client already rejects for every error response. Asking `submit` to
  return a special value for "invalid" would make every project write the
  same wrapper.
- **One mapper per application, in config.** The error format is a
  property of the API, not of a form.
- **The built-in mapper reads problem details with an `errors` list.** It
  is a published standard, and it is what the API framework of the
  projects this is built for produces.
- **A server issue leaves when its field changes.** There is no way to ask
  the API about one field, so the alternatives are to keep a complaint
  about a value that is gone, or to drop it. The next submit is the real
  answer either way.
- **No validation endpoint, no checks against the server while typing.**
  Not in 1.0. Rules only the server knows are judged on submit. See
  "Asynchronous field checks" in the [README](README.md#later).
- **The schema checks; it does not transform.** One source for what is
  sent (the controller's values) is easier to reason about than two. See
  FO16.
- **Everything the controller holds is sent.** The values object is the
  form's data; what happens to be on screen does not decide what the API
  receives.
- **Not usable before hydration, and visibly so** (D27). A button that
  looks ready and does nothing is worse than one that looks disabled for a
  moment. The same goes for a field: one that accepts typing and then
  drops it is worse than one that is read-only for a moment.
- **The mapper probes a fixed, short list of places and ignores the
  status.** Clients differ in what they throw; six named places cover the
  common ones without guessing. What makes an answer a rejection is that
  it lists errors, not which status code it came with.
- **A location with no known prefix is a body path.** Some APIs report
  `name` instead of `body.name`. Treating it as a field is the reading
  that shows the message where the user can act on it.

Found while building, on 2026-12-06:

- **`Values extends object`.** `Record<string, unknown>` refuses an
  interface, and the type of a form's values is most often one, generated
  from the API's document.
- **The default `id` is not the same on a server and in a browser.** The
  draft said it was. A function has no way to Svelte's per-component id,
  and a counter in a module counts every request on a server. The two
  counters are told apart (`ui-form-s3`, `ui-form-1`) so that no two
  forms of one page share an id during hydration, and Svelte writes an
  attribute that differs. A remote form's id is made of its action and is
  the same on both.

## Acceptance checklist

- [x] `submit` is called once per accepted attempt, with a plain snapshot
      of the values in their own types.
- [x] Values that have no control on screen are in the snapshot.
- [x] A resolved promise is a success and its value reaches `onsuccess`.
- [x] A rejection that the mapper turns into issues is a rejection: field
      issues at their fields, the rest in `FormError`, values kept.
- [x] A rejection the mapper returns `null` for is a failure: the general
      message, `onfailure` called, values kept.
- [x] An issue for a path with no mounted field, and an issue inside a
      list field's value, are both visible somewhere.
- [x] Changing a field removes that field's server issues, including ones
      at a path under it, and no others; the next submission that is sent
      and a reset remove all; a blocked attempt removes none.
- [x] Server issues do not block a resubmit and do not affect `valid`.
- [x] `mapProblemDetails` finds the document in each of the six places
      and in that order; maps every row of the location table; ignores the
      status; skips entries without a message; returns `null` when nothing
      qualifies and for a thrown value that is not an object; never
      throws; never shows `detail` or `title`.
- [x] `form.mapError` from config is used unless the option is given.
- [x] The schema runs when the `Form` mounts, on every edit and after a
      reset, and never on the server; `submit` is never called on the
      server.
- [x] The submit button is disabled and every wired control is read-only
      until the form is live; the form has `method="post"`, no `action`,
      and `novalidate`.
      _Locked, and not drawn read-only: `readonly="busy"` (wiring, Decisions)._
- [x] Server and browser markup match for the same `initialValues`.
      _Apart from the default `id`, which the browser writes over the server's (Decisions). The kept check holds the playground's forms to it on a dev server: no warning as they hydrate, every control naming a form that is there._
- [x] The main entry imports nothing from SvelteKit.

## Open questions

| #    | Question                                                                                         | Leaning                                                                                                                                                                              |
| ---- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| FO16 | Should `submit` receive the schema's output (trimmed, coerced) instead of the values as held?    | No. Shape the request in `submit`. Revisit if every project ends up running the schema again there.                                                                                  |
| FO17 | Should the built-in mapper show the top-level `detail` when a 4xx response has no `errors` list? | No. It cannot tell a client error from a server error by the document alone, and a server error's text must not be shown. A project that knows its API can add it in its own mapper. |
