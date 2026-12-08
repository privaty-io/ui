# Form controller

Status: Built (2026-12-06) · Tier 1.0 · Phase 1 · v0: `FormState`, plus the logic
inside the `Form` component

## Purpose

One object per form. It holds the values, knows what is dirty, touched and
valid, runs the [validation model](validation.md), and hands
[wiring props](wiring.md) to controls. The page creates it in its script,
passes it to [`Form`](components/form.md), and reads from it wherever the
form's state matters.

A controller is the same object with the same behavior whichever
[backend](backend.md) is behind it. Anything that takes a `FormController`
(a component of this package, a table's row editor, a project's own
helper) works with one made by either of the two functions below.

## API

### Creating a controller

```ts
// For an application with its own API
const form = createForm({ initialValues, schema, submit });

// For a pure SvelteKit application
const form = remoteForm(createItem, { schema, initialValues });
```

[`createForm`](submission.md) and [`remoteForm`](sveltekit.md) each have
their own document for their options. With a custom
[backend](backend.md#custom-backends):

```ts
const form = new FormController(backend, { initialValues, id });
```

Common to all three:

- Create it in a component's script, never at module level: it holds
  per-form state, and module state is shared between requests on the
  server.
- It can also be created later, in an event handler (a table opening a row
  editor creates one per editing session).
- `initialValues` is read once. To start over from other values, call
  `reset(values)`.
- `id` becomes the `id` of the `<form>` element and the `form` attribute
  the [wiring](wiring.md#controls-outside-the-forms-element) hands to
  controls. The controller owns it, not the `Form` component, so that it
  is known wherever a control is wired, including before the `Form`
  renders and on the server. A remote form's default is the same on a
  server and in a browser. The default of `createForm` is not
  ([submission](submission.md#createform)): hydration writes the
  browser's everywhere at once. A custom one is built from the
  component's own generated id.
- Behavior that a project might want to default (reset on success, the
  marker policy, focus after a failed submit) is set on
  [`Form`](components/form.md), so it goes through config `defaults` like
  every other prop.

### Wiring

`field`, `number`, `checked`, `list`, `range`. See [wiring](wiring.md).

### State

All reactive, all read-only.

| Property          | Type                | Meaning                                                                                                                          |
| ----------------- | ------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `id`              | `string`            | The id of the form's element. Not reactive.                                                                                      |
| `values`          | `Readonly<Values>`  | The current value of every field, by path, in its own type.                                                                      |
| `dirty`           | `boolean`           | Some mounted field's value differs from its initial value. Editing a value back makes the form pristine again.                   |
| `valid`           | `boolean`           | The rules the form can re-check without submitting report no issue, visible or not. See [Valid](#valid).                         |
| `ready`           | `boolean`           | A submit would be handled now. See [Ready](#ready).                                                                              |
| `submitting`      | `boolean`           | A submission is in flight.                                                                                                       |
| `submitAttempted` | `boolean`           | A submit was attempted since the last reset, including attempts that validation blocked.                                         |
| `submitError`     | `unknown`           | What the last failed submission threw, or `undefined`.                                                                           |
| `formErrors`      | `readonly string[]` | Resolved messages of the issues that are shown by no field, once they are visible ([validation](validation.md#what-is-visible)). |

| Method          | Returns             | Meaning                                                                       |
| --------------- | ------------------- | ----------------------------------------------------------------------------- |
| `errors(name)`  | `readonly string[]` | The messages currently visible for one field. Empty while its gate is closed. |
| `touched(name)` | `boolean`           | Whether the field's gate has been opened by a commit.                         |
| `value(name)`   | the field's value   | One field's current value.                                                    |

### Actions

| Method                  | What it does                                                                                                                                                                                                                                       |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `setValue(name, value)` | Sets one value, as an edit would: validation runs, the gate does not open. The path need not have a control.                                                                                                                                       |
| `setValues(values)`     | Sets several at once, with one validation.                                                                                                                                                                                                         |
| `validate()`            | Validates now and resolves to `valid`. The scope is `"client"` when rules run in the browser, otherwise `"full"` (which asks the server on a backend that can, and does nothing on one that cannot). Opens no gates.                               |
| `submit()`              | Requests a submit of the mounted form, as pressing its submit button would: it is ignored while the form is not ready, while a submission is in flight, and while the submit button's gate is closed ([validation](validation.md#submit-attempt)). |
| `reset(values?)`        | Returns every field to its initial value. Given `values`, they are merged over the initial values first: a path that is given gets a new initial value, a path that is not keeps the one it had.                                                   |

`Values` types the field paths everywhere: `form.field("nmae")` is a
compile error.

### Configuration

This package adds one key to the shared
[config](../core/foundations/config.md), and its own labels, recipes and
default props, all by declaration merging.

```ts
setUiConfig({
  form: {
    resolveMessage: (issue) => t(issue.message),
    mapError: (error) => myApiIssues(error),
  },
  labels: { submitButton: { label: "Save" } },
  defaults: { Form: { marker: "optional" }, SubmitButton: { enabledWhen: "always" } },
});
```

| Key                                                                                    | Default                                                  | Notes                                                                                                                                                  |
| -------------------------------------------------------------------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `form.resolveMessage`                                                                  | Returns `issue.message` unchanged                        | `(issue: FormIssue) => string`. The one place to translate or rewrite messages, whether they come from a schema or from the server.                    |
| `form.mapError`                                                                        | [`mapProblemDetails`](submission.md#the-built-in-mapper) | `FormErrorMapper`. How a rejected `submit` is read as issues. Used by forms made with [`createForm`](submission.md); a remote form has its own issues. |
| `labels.submitButton.label`                                                            | `"Submit"`                                               | `SubmitButton`'s label.                                                                                                                                |
| `labels.resetButton.label`                                                             | `"Reset"`                                                | `ResetButton`'s label.                                                                                                                                 |
| `labels.formError.general`                                                             | `"Something went wrong. Please try again."`              | Shown by `FormError` when a submission failed.                                                                                                         |
| `recipes.form`, `recipes.formError`                                                    | —                                                        | See [`Form`](components/form.md#styling-hooks) and [`FormError`](components/form-error.md#styling-hooks).                                              |
| `defaults.Form`, `defaults.SubmitButton`, `defaults.ResetButton`, `defaults.FormError` | —                                                        | Default props.                                                                                                                                         |

Label keys are named after the component that renders the string, as
everywhere in the family; there is no shared `labels.form` group. The
`form` key at the top level holds settings, not labels.

The controller uses the config in effect where its `Form` is rendered.
Before a `Form` mounts it, messages pass through unchanged and the
built-in mapper applies.

## Behavior

### Fields

- A field exists for the controller from the moment one of the wiring
  methods is called with its path. It is _mounted_ while a control
  carrying those props is in the document.
- A path is wired to one control at a time. Wiring the same path to two
  mounted controls is a development warning; the first keeps working.
- Each path has one kind (a string, a number, a boolean, a list of strings
  or a list of numbers). Wiring a path with two different methods is a
  development warning.
- A path may contain index segments (`months.0.value`); each such path is
  a field of its own ([wiring](wiring.md#methods)).
- When a control unmounts, its field stops counting toward `dirty`, its
  touched state is dropped, and its value stays in `values` until the next
  reset, so a field hidden and shown again keeps what was typed.

### Values

- The controller keeps the values the controls report, in their own types:
  a string, a number or `null`, a boolean, a list, a date range. v0 had to
  compare raw DOM strings with typed seeds; that is gone.
- Empty is whatever the control reports as empty
  ([conventions §4](../conventions.md#empty-values)). `undefined`, `null`
  and `""` are the same value for the purpose of `dirty`.
- A field with no initial value starts as `undefined`, which every control
  accepts as empty.
- `values` also holds paths that have no control: entries of
  `initialValues` that nothing is wired to, and anything set with
  `setValue`. Whether those are sent is the backend's:
  [a function receives them](submission.md#the-values), a remote form
  sends what is in the document
  ([backends](backend.md#how-the-two-backends-differ)).
- Every change is passed on to the [backend](backend.md), for backends
  that keep their own copy.

### Dirty

- Compared per mounted field, current value against initial value. Lists
  compare element by element, in order. Ranges compare both ends.
- `reset(values)` moves the baseline for the paths it names and leaves
  the others where they were; a successful submit with reset on success
  returns to the baseline.

### Valid

`valid` is what a submit button gates on and what decides whether a submit
attempt is blocked. It covers only what the form can check again by
itself, without sending the data:

| The backend has                                | `valid` is                                                                                                                                       |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Rules in the browser (a `schema`)              | The backend's [`clientValid`](backend.md#formbackend): the schema passed at the last validation.                                                 |
| No rules in the browser, but server validation | True while the issue set is empty: the server's validation of the latest edit found nothing. Only a remote form without a schema is in this row. |
| Neither                                        | Always `true`.                                                                                                                                   |

Issues that only a new submission can re-judge never count: a server
issue left by a rejected `submit`, or one a remote form's handler raised.
Counting them would close a gate that nothing but submitting can open
again. The backend's issue set mixes the browser's and the server's
issues, which is why the first row reads `clientValid` and not the set.

### Ready

`ready` answers one question for the pieces that start a submit: would it
be handled?

- It is `true` once the controller's `Form` has mounted in the browser.
- Before that, it is `true` only if the browser alone could submit the
  form (the backend's
  [`submitsNatively`](backend.md#what-the-four-flags-decide)): so it is
  `false` for a form made with `createForm` and `true` for a remote form.
- It is the same on the server and in the browser's first render, so it
  causes no mismatch.

### One form, one controller

- A controller is rendered by one [`Form`](components/form.md) at a time.
  Mounting a second one with the same controller is a development warning.
- Without a mounted `Form`, wiring still returns props and `values` still
  updates, but `submit()` does nothing and warns in development, and
  config is not applied.
- A submission that is still in flight when the `Form` unmounts, or when
  `reset()` is called, is detached: its answer changes nothing on the
  controller, which is free for its next use at once
  ([validation](validation.md#a-submission-that-outlives-its-form)).
- `reset`, `setValue` and `setValues` work without a mounted `Form`, and
  before any control is wired. `reset(values)` then sets the baseline and
  the values, closes every gate and clears the backend's issues, so a
  controller that is reused for a new editing session (a table opening
  another row) starts clean before anything renders. The native reset of
  the element only happens when there is one.

### Server rendering

- A controller created in a component's script exists on the server for
  that request. Wiring methods work there, so the first render carries the
  initial values and names.
- Nothing is validated and nothing is submitted on the server by the
  controller.

## Decisions

- **One controller type for every backend.** What differs between an API
  and a remote form is below the [boundary](backend.md); a table or a
  component that takes a controller never asks which it got.
- **State and logic in one object.** v0 split them between `FormState` and
  the `Form` component, and passed both through context. One object is
  what the page, the components and a table all hold.
- **No `is` prefix.** `dirty`, `valid`, `submitting`, `ready`: the
  property names the state, as props do.
- **`initialValues` on the controller, not per control.** v0 seeded each
  input separately, so reset and dirty tracking gathered the seeds back
  from registrations. One source also types them.
- **Typed values, not form-data strings.** Controls report typed values
  and the controller keeps them that way. A backend that sends form data
  is the only place where strings matter.
- **`valid` covers only what the form can re-check by itself.** Counting
  issues that only a submission can re-judge would disable a submit button
  that gates on `valid` after a rejection, with no way for the form to
  learn that the problem is fixed except by submitting.
- **`ready` hides the one difference a button has to know.** A form that
  only script can submit must not look pressable before script runs; a
  form the browser can submit must not be disabled for no reason.
- **Options that are behavior live on `Form`.** They then follow config
  `defaults` and can differ per place a form is rendered.
- **Config follows the rendered `Form`**, so a controller can be created
  outside component initialization.
- **Unmounted fields keep their value until reset.** Conditional sections
  that toggle should not lose input.

Found while building, on 2026-12-06:

- **A controller of any result is a controller.** A page hands
  `FormController<Values, Saved>` to a component whose prop says
  `FormController<Values>`. The class therefore holds nothing typed by
  `Result` in a place TypeScript reads both ways: its state is kept beside
  it, out of its type.
- **`initialValues` of a controller may leave paths out.** `createForm`
  asks for every field, because the values give the form its type. A
  remote form's type comes from the framework, so `remoteForm` and a
  controller made directly take a partial.
- **The wiring hands out the same props for the same path and kind.** A
  spread reads each prop on every render; the object is made once per
  path and kind, and its members are getters.
- **The default `id` of `createForm` differs between a server and a
  browser** ([submission](submission.md#decisions)).
- **The values a form holds, the values a reset returns to and the
  `initialValues` it was given are three objects.** They were one on a
  server, where a snapshot of state is no copy: `setValue` there wrote
  into what a reset returns to, and into the object the page had passed,
  which a module may share between requests. The controller copies now,
  objects and lists, and leaves a date or a file as it is. The test of
  `dirty` in Node found it; a browser never showed it.

- **A form whose values are a record takes any path** (found while
  building the editors of `@privaty/ui-tables`, 2026-12-07). A table
  makes the form of a row from columns that are declared in markup, so
  its values are `Record<string, unknown>`. The path types read no paths
  out of that and refused every one; they now treat a record under any
  name as they treat values that are not typed. A form with named
  members is checked as before.

## Acceptance checklist

- [x] Field paths are typed from `Values`; a wrong path or a path of the
      wrong kind does not compile.
- [x] `values` reflects every edit, typed as the control reports it, and
      holds paths set with `setValue` that have no control.
- [x] `dirty` returns to `false` when every value is edited back, for
      each kind, including `""` versus `null` versus `undefined`.
- [x] An unmounted field does not count toward `dirty` and keeps its value
      when shown again.
- [x] `setValue` and `setValues` update the wired controls and validate
      once, without opening a gate.
- [x] `reset()` restores initial values; `reset(values)` merges the given
      values over the baseline and leaves other paths' initial values
      alone.
- [x] `reset(values)` before a `Form` is mounted gives a clean controller:
      the first render shows those values, no messages and `dirty` false.
- [x] `id` is on the form's element and in every wiring spread, and is
      identical on server and browser.
      _Identical for a remote form and for an `id` that is passed. The default of `createForm` differs (Decisions): the browser's takes the server's place as the form hydrates, on the element and on every control, which the kept check holds the playground to._
- [x] `ready` is `false` until the `Form` has mounted for a form made with
      `createForm`, and `true` throughout for a remote form.
- [x] `submit()` behaves exactly like pressing the submit button,
      including being ignored while the button's gate is closed.
- [x] `valid` follows the table under [Valid](#valid) for a form with a
      schema, a remote form without one, and a `createForm` form without
      one; a lingering server issue never makes it false.
- [x] `validate()` uses scope `"client"` with a schema and `"full"`
      without, and opens no gate.
- [x] `resolveMessage`, `mapError` and labels come from the config around
      the `Form`.
- [x] Every item above holds for a controller made by `createForm`, by
      `remoteForm` and by `fakeForm`.
      _For `fakeForm` by the contract, not item by item: its backend passes the tests the other two pass, in both of its settings, and a controller cannot tell which backend it holds (`boundaries.test.ts`). Its own tests take it through `ready`, `validate()`, a page with every wiring method, a refusal, a failure and a server's issue._
- [x] Two controllers on one page are independent.
- [x] No state leaks between two server requests.
- [x] Development warnings: one path wired twice, one path with two kinds,
      one controller in two forms, `submit()` without a mounted `Form`.

## Open questions

| #   | Question                                                                          | Leaning                                                                                                                                                     |
| --- | --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FO8 | Should `values` be writable (`form.values.name = "x"`), instead of `setValue`?    | No. A method makes it explicit that validation runs.                                                                                                        |
| FO9 | Should an unmounted field's value be dropped at once instead of kept until reset? | Keep it. Losing what was typed when a section toggles is worse. The cost: a form made with `createForm` sends it unless the project removes it in `submit`. |
