# Backend

Status: Built (2026-12-06) · Tier 1.0 · Phase 1 · v0: `ValidatableForm`, a partial
structural slice of a SvelteKit remote form

## Purpose

The boundary between this package and whatever validates and submits a
form. Everything above it (the controller, the validation model, the
wiring, the components) is written against one interface, `FormBackend`,
and is identical whichever backend is behind it.

1.0 ships two implementations:

| Backend   | Made with                                        | Specified in                   |
| --------- | ------------------------------------------------ | ------------------------------ |
| Function  | `createForm`, from `@privaty/ui-forms`           | [submission.md](submission.md) |
| SvelteKit | `remoteForm`, from `@privaty/ui-forms/sveltekit` | [sveltekit.md](sveltekit.md)   |

A project does not normally see this interface. It calls one of the two
functions and gets a [controller](controller.md).

The split of responsibilities:

| The backend                                             | The controller                               |
| ------------------------------------------------------- | -------------------------------------------- |
| Knows how the data reaches the server, and in what form | Knows which fields exist and what each holds |
| Runs validation, in the browser, on the server, or both | Decides when to ask for validation           |
| Holds the current set of issues                         | Decides which issues are visible             |
| Submits, and reports success, rejection or failure      | Runs the submit flow around it               |

## How the two backends differ

Everything not in this table is the same for both.

|                                                                                                                       | Function backend (`createForm`)                                                                                   | SvelteKit backend (`remoteForm`)                                                                                                        |
| --------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| What submits                                                                                                          | The `submit` function the project passes: a generated API client call, a `fetch`                                  | The SvelteKit remote `form` function                                                                                                    |
| How the values travel                                                                                                 | As the typed values the controller holds: numbers stay numbers, lists stay lists. One object, handed to `submit`. | As form data strings, collected by the browser from the named controls of the `<form>`                                                  |
| What is sent                                                                                                          | Every value the controller holds, whether its control is on screen or not                                         | What the named controls in the document hold; a field without a mounted control is not sent                                             |
| Instant validation in the browser                                                                                     | The `schema` option, any Standard Schema                                                                          | The `schema` option, run as the remote form's preflight                                                                                 |
| Without a schema                                                                                                      | Nothing is checked until the API answers                                                                          | Each edit is validated on the server, debounced                                                                                         |
| Where server issues come from                                                                                         | The rejected `submit`, read by `mapError`                                                                         | The remote form's own issues: the server's schema, and `invalid(…)` in the handler                                                      |
| How a server issue leaves                                                                                             | When the user changes its field; all of them when the next submission is sent                                     | When the server is asked again: a validation round-trip while the user edits, or the next submission                                    |
| The server can be asked to validate without submitting                                                                | No                                                                                                                | Yes                                                                                                                                     |
| After a success                                                                                                       | Nothing automatic. The project refreshes what it shows, in `onsuccess` or inside `submit`.                        | SvelteKit refreshes the queries the handler names in the same round-trip, and follows a redirect                                        |
| `HiddenInput`                                                                                                         | Sets a value on the controller                                                                                    | Puts a hidden input into the form data                                                                                                  |
| Before the page's script has loaded                                                                                   | Nothing can be submitted; the submit button is disabled until the form is live                                    | Whatever SvelteKit does with a native submit. Not specified or tested here.                                                             |
| Field names in the document                                                                                           | The field's path, for autofill only                                                                               | The framework's name for the field, which is what the server reads                                                                      |
| `initialValues`                                                                                                       | Required: it gives the form its fields and their types                                                            | Optional: the types come from the remote form, and a field without a starting value starts empty                                        |
| The form's default `id`                                                                                               | Generated per controller, identical on server and browser                                                         | Derived from the remote form's identity and, for a keyed instance, its key                                                              |
| Issues in server-rendered markup                                                                                      | None: nothing is validated on the server                                                                          | Any issues the remote form already holds                                                                                                |
| Wired fields before the form is live                                                                                  | Read-only, so nothing typed before the script has loaded can be lost                                              | Editable; the document is what is sent                                                                                                  |
| What `valid` reflects without a schema                                                                                | Nothing: it is `true`                                                                                             | The server's validation of the latest edit                                                                                              |
| A list of numbers                                                                                                     | Sent as numbers                                                                                                   | Sent as strings and read back as numbers by the framework's field, which is why the [wiring](wiring.md#options) states the element type |
| The `<form>`'s `action`                                                                                               | None                                                                                                              | The remote form's own                                                                                                                   |
| The result given to `onsuccess`                                                                                       | What `submit` resolved to                                                                                         | The remote function's result                                                                                                            |
| What `onfailure` receives for a rejection that [outlived its form](validation.md#a-submission-that-outlives-its-form) | The value `submit` rejected with                                                                                  | An error whose `cause` is the list of issues                                                                                            |

## API

### `FormBackend`

```ts
/** What a field holds, as far as a backend needs to know. Named so that it
 *  cannot be confused with the query package's `FieldKind`. */
type FormValueKind =
  | "string"
  | "number"
  | "boolean"
  /** A list, with the type of its elements. */
  | "string-list"
  | "number-list";

/** One problem with the data. */
interface FormIssue {
  /** The field it belongs to, as a dotted path (`"address.street"`,
   *  `"months.0.value"`). `null`: it belongs to the form as a whole. */
  path: string | null;
  message: string;
}

type FormValidationScope =
  /** Only what can be judged in the browser. */
  | "client"
  /** Browser rules first; if they pass, the server's rules too. */
  | "full";

type FormSubmitOutcome<Result> =
  | { status: "success"; result: Result | undefined }
  /** The server judged the data invalid; its issues are now in the issue
   *  set. `cause` is what a page is told through `onfailure` when the form
   *  that sent the data is gone by then. */
  | { status: "rejected"; cause: unknown };

interface FormBackend<Values, Result = unknown> {
  /** True when "client" validation is available: a schema was given. */
  readonly clientValidation: boolean;

  /** True when the server can be asked to validate without submitting.
   *  False: "full" validation is the same as "client". */
  readonly serverValidation: boolean;

  /** True when server-produced issues can still be in the issue set after
   *  a "client" validation. See "Server issues" below. */
  readonly keepsServerIssues: boolean;

  /** True when the browser alone can submit the `<form>` (it has an action
   *  a server handles). False: only script can submit. */
  readonly submitsNatively: boolean;

  /** Attributes for the `<form>` element. They cancel the native submit,
   *  or leave it to a framework that does, and call `onsubmit` for an
   *  attempt that is to be sent. */
  formAttributes(hooks: { onsubmit: () => void | Promise<void> }): HTMLFormAttributes;

  /** The `name` a field's control carries, for the given path and kind. */
  fieldName(path: string, kind: FormValueKind): string;

  /** Tells the backend a field's value changed, for backends that keep
   *  their own copy. Never triggers validation. */
  setValue(path: string, kind: FormValueKind, value: unknown): void;

  /** Runs validation and resolves when the issue set and `clientValid`
   *  are up to date. `values` is what the controller holds; a backend that
   *  sends the document judges the document. */
  validate(scope: FormValidationScope, values: Values): Promise<void>;

  /** Every current issue, the browser's and the server's together.
   *  Reactive. */
  issues(): readonly FormIssue[];

  /** True when the rules that run in the browser found nothing wrong at
   *  the last validation. Always true without client validation. Issues
   *  the server produced never make it false. Reactive. */
  readonly clientValid: boolean;

  /** Removes the server-produced issues at this path and at every path
   *  under it (`tags` also removes `tags.2`). Called when the user changes
   *  that field, on backends without server validation. */
  dismissServerIssues(path: string): void;

  /** Sends the form. `values` is the controller's current values; a
   *  backend that sends the document's form data ignores it. Throws when
   *  the submission failed for a reason that is not about the data. */
  submit(values: Values): Promise<FormSubmitOutcome<Result>>;

  /** Clears the backend's own issue set, and lets go of a submission that
   *  is still on its way: its answer is returned to whoever waits for it
   *  and changes nothing here. */
  reset(): void;

  /** Called when a `Form` renders the controller, with the `form` settings
   *  of the config in effect there. */
  connect?(settings: FormSettings): void;

  /** For a backend that sends the document: the values the document holds
   *  for the wired fields right now, by path, in their own types. Read once
   *  when the form goes live, from the form's element, so the controller
   *  can adopt what was typed before the script had loaded. A backend that
   *  locks its fields until then does not implement it. */
  readInput?(form: HTMLFormElement): Record<string, unknown>;
}
```

`FormSettings` is the `form` key of the shared config
([controller](controller.md#configuration)) with its defaults filled in:
`resolveMessage` and `mapError`.

A custom backend is used by constructing the controller directly:
`new FormController(backend, options)`
([controller](controller.md#creating-a-controller)).

### What the four flags decide

The controller never asks which backend it holds. It reads these four
flags, the issue set and `clientValid`, and that is the whole reason one
[validation model](validation.md) fits both.

| Flag                | Function backend       | SvelteKit backend      | What the controller does with it                                                                                                                                  |
| ------------------- | ---------------------- | ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `clientValidation`  | `true` with a `schema` | `true` with a `schema` | Validates in the browser on every edit, at once.                                                                                                                  |
| `serverValidation`  | `false`                | `true`                 | Without client validation, validates on the server while the user edits, debounced. With server issues present, asks the server again instead of dismissing them. |
| `keepsServerIssues` | `true`                 | `true`                 | Tracks whether server issues are present, and never lets them block a resubmit.                                                                                   |
| `submitsNatively`   | `false`                | `true`                 | When false, [`SubmitButton`](components/submit-button.md#before-the-form-is-live) stays disabled until the form is live.                                          |

## Behavior

### What every backend must do

- **Names.** `fieldName` is stable for a path and kind, and is the only
  way a name reaches a control. Controls and hidden inputs carry exactly
  this string.
- **Index segments.** A path may contain index segments
  (`months.0.value`, [wiring](wiring.md#methods)). A backend that sends
  form data spells them the way its format addresses an entry of a list.
  Issue paths that point into a list resolve back to the same dotted path.
- **Issue paths** are the same dotted strings the controller uses for
  wiring. A backend whose source uses another shape (path segments, a
  location string) converts.
- **Validation judges the same data that a submit would send.**
- **`validate` settles in order.** A later call never resolves before an
  earlier one, and the issue set after a call reflects that call.
- **`validate("full")` without server validation** is `validate("client")`.
  Without client validation either, it resolves at once and changes
  nothing.
- **`clientValid` separates the browser's verdict from the server's.** The
  issue set mixes both kinds and a `FormIssue` does not say where it came
  from, so the backend answers the one question the controller needs
  answered: did the rules in the browser pass? It is current whenever a
  `validate` call has settled. A backend that cannot tell its own issues
  apart by looking at them (the SvelteKit one) works it out another way
  ([sveltekit](sveltekit.md#how-it-maps-onto-formbackend)). The controller
  builds [`valid`](controller.md#valid) and the
  [submit gate](validation.md#submit-attempt) on it.
- **The gate of a submit attempt is the controller's.** It hears the
  native `submit` event before anything else on the form does, validates,
  and lets the attempt through to the backend's attributes only when the
  browser's rules pass ([validation](validation.md#submit-attempt)). A
  backend whose framework has a gate of its own (the SvelteKit one drops a
  submit that fails its preflight) may keep it: by then the attempt has
  passed the same rules. It never blocks on server issues it has kept:
  those are what the submission is about to re-judge.
- **The form element never navigates on its own account.** `formAttributes`
  always includes `method="post"`, so that even a submit the backend did
  not intercept sends the values in a request body and never puts them in
  the address bar.
- **`submit` is judged by the server.** No browser-side gate is a
  substitute; a `success` outcome means the server accepted the data.
- **After `success`** the issue set holds no server issues. **After
  `rejected`** it holds the server's.
- **Nothing throws for invalid data.** Throwing is reserved for a
  submission that failed for another reason: the network, a server error,
  an answer the backend could not read.
- **A form is either locked or readable before it is live.** A backend
  whose form cannot be submitted without script (`submitsNatively` false)
  has its fields read-only until then, through the wiring. A backend whose
  form can be submitted natively leaves them editable and implements
  `readInput`, so the controller's copy catches up with the document when
  the form goes live. Either way nothing typed is lost and `dirty` is
  right.
- **`dismissServerIssues`** removes the server issues at that path and at
  every path under it, and leaves everything else. An issue inside a
  field's value (`tags.2`) belongs to the field wired to `tags`
  ([validation](validation.md#what-is-visible)), so changing that field
  removes it. On a backend with server validation the method does
  nothing.

### Server issues

Issues the server produced cannot be refreshed by a browser-side pass: the
browser does not know the rule (a uniqueness check, a limit computed from
other records). Both shipped backends therefore keep them in the issue set
until something says they no longer apply, and declare it with
`keepsServerIssues`.

What "no longer apply" means depends on whether the server can be asked
again without submitting:

| `serverValidation` | A server issue on a field leaves when                                                                                                   | A server issue on the form leaves when   |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| `true`             | A "full" validation re-judges it. The controller escalates to "full" while any are present ([validation](validation.md#server-issues)). | The same.                                |
| `false`            | The user changes that field; the controller calls `dismissServerIssues`.                                                                | The next submission is sent, or a reset. |

In both cases all of them are cleared at the moment the backend sends the
next submission, before the server answers, and by a reset. A submit
attempt that the browser's rules block sends nothing and so clears
nothing.

### Custom backends

The interface is public so that a third way of submitting can be added
without a change to this package: another framework's form actions, an
offline queue. A custom backend must pass the contract tests the two
shipped ones pass, which the [testing entry](testing.md) makes runnable.

## To verify when building

- That the two shipped backends and the in-memory one in the testing
  entry pass one shared set of contract tests.
- That `submitsNatively: false` plus `method="post"` leaves no way for an
  early press to put values into the address bar, in every supported
  browser.

## Decisions

- **A full interface instead of a slice.** v0's `ValidatableForm` covered
  what `FormState` read; the `Form` component talked to the remote form
  directly for everything else. Nothing but a backend touches the remote
  form, or calls the project's `submit`, in v1.
- **Two implementations in 1.0.** An interface with one implementation is
  shaped around that implementation. The function backend is the default
  and the simpler one; the SvelteKit backend is the one with history.
  Each keeps the other honest.
- **Flags, not branches.** The controller never asks which backend it has.
  It reads four booleans, the issue set and `clientValid`, so a third
  backend is a new combination and not a new code path.
- **`submit` receives the controller's values.** The function backend
  needs them; the SvelteKit backend sends the document's form data and
  ignores them. One signature serves both.
- **Each backend sends what its transport is good at.** Typed values for a
  JSON API; form data for a remote form, which is what the framework
  reads. Forcing either onto the other would mean coercing strings where
  none are needed or bypassing the framework's own handling.
- **`FormIssue` has a dotted string path and `null` for the form.** It is
  the shape the controller and the wiring already use for field paths. v0
  and the first draft used Standard Schema's segment lists.
- **`keepsServerIssues` is a declared property**, not something the
  controller detects. v0 had to infer it from behavior.
- **`clientValid` instead of a source on every issue.** The controller
  needs one fact (do the browser's rules pass?) for `valid`, for the
  submit button's gate and for deciding whether an attempt was blocked.
  Marking each issue with where it came from would put a field on
  `FormIssue` that every `mapError` author has to think about, and the
  SvelteKit backend could not fill it in honestly.
- **A list kind names its element type.** Form data is strings; a list of
  numeric ids has to come back as numbers, and only the kind can say so.
- **`FormValueKind` is the only thing a backend learns about a control.**
  It never sees which component is wired. The type is not called
  `FieldKind`: the query package exports that name for something else.
- **`method="post"` always.** It is the backstop for the one failure that
  would be a privacy problem: values in a URL.

Found while building, on 2026-12-06:

- **`validate` is handed the controller's values.** The function backend
  keeps no copy of them, and a schema needs something to judge. The
  SvelteKit backend ignores the argument and judges the document, as it
  does when it submits.
- **No `submitting` on a backend.** The controller knows of an attempt
  from the moment it passes the gate until `onsuccess` has run; a backend
  only knows of the request in between. The one flag a page reads is the
  controller's.
- **`rejected` carries a `cause`.** A rejection that arrives after its
  form was reset or left the page is reported through `onfailure`
  ([validation](validation.md#a-submission-that-outlives-its-form)), and
  only the backend knows what to hand over: the value `submit` rejected
  with, or an error whose `cause` is the issues.
- **`reset()` also lets go of a submission on its way.** Its answer is
  still returned, and installs no issues.
- **`readInput` takes the form's element.** A backend holds no element of
  its own, and a form's controls may stand outside it
  ([wiring](wiring.md#controls-outside-the-forms-element)): the element is
  what finds them.
- **The gate of an attempt moved to the controller.** The first draft
  left it to each backend. One listener on the form's element opens the
  error gates for a blocked attempt on every backend, and keeps an
  attempt that is ignored (a second one while submitting, one while the
  button's gate is closed) from reaching a framework at all.

Found while building the contract tests, on 2026-12-06:

- **The contract is fifteen tests.** They are
  [`testFormBackend`](testing.md), written from "What every backend must
  do" and "Server issues". Each reads the backend's flags and holds it
  to what a backend with those flags does.
- **Cleared at send is the backend's to keep, whatever its framework
  does.** SvelteKit keeps what a remote form was refused until the answer
  to the next submission is in. The tests found the SvelteKit backend
  showing it for that long, and it hides it now
  ([sveltekit](sveltekit.md#decisions)).

## Acceptance checklist

- [x] No file outside the SvelteKit backend imports from SvelteKit, and
      the main entry's import graph does not reach it.
- [x] The function backend, the SvelteKit backend and the in-memory
      backend pass the same contract tests.
      _`testFormBackend`, in Chromium, Firefox and WebKit: the function backend, the SvelteKit backend over the stand-in for a remote form, and the in-memory backend in both of its settings._
- [x] Every row of [the difference table](#how-the-two-backends-differ)
      has a test for each of the two backends.
      _The rows a controller alone can show since phase 1, a list of
      numbers through a control since phase 2, `HiddenInput` since phase 3,
      and what follows a success in SvelteKit (a refresh, a redirect) in
      the kept check against the playground._
- [x] The controller's code has no branch on which backend it holds; it
      reads the four flags, the issue set and `clientValid`, and calls
      `readInput` where a backend has it.
- [x] `validate` calls settle in call order under artificial delay.
- [x] `rejected` leaves the server's issues in the issue set; `success`
      leaves none.
- [x] A failed submission throws and leaves values and issues untouched.
- [x] `dismissServerIssues` removes the server issues at one path and
      under it (`tags` and `tags.2`) and nothing else, and does nothing on
      a backend with server validation.
- [x] `clientValid` is false exactly when the browser's rules report an
      issue, stays true while only server issues are present, and is true
      on a backend without client validation.
- [x] A list of numbers round-trips as numbers through both backends.
- [x] The `<form>` element always has `method="post"`.
- [x] A path with an index segment round-trips: the name a control gets,
      and the path an issue for that entry comes back with.

## Open questions

| #   | Question                                                                                                   | Leaning                                                                                                                                                                       |
| --- | ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FO6 | Should `FormIssue` carry a machine-readable `code` next to `message`, for projects that translate by code? | No new field. v0's pattern (the code is the message; `resolveMessage` translates it) keeps working, and an API that sends codes can put them in `message` through `mapError`. |
