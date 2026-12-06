# `@privaty/ui-forms`

Status: Approved

Form state, validation, submission, and the wiring that connects a form to
the controls in core. It adds no controls of its own: every form control is
core's, and this package drives them.

Everything here follows [the conventions](../conventions.md) and builds on
[core](../core/README.md).

## Contents

- [Scope](#scope)
- [Two ways to make a form](#two-ways-to-make-a-form)
- [How the package is layered](#how-the-package-is-layered)
- [What a form looks like](#what-a-form-looks-like)
- [Catalogue](#catalogue)
- [Build phases](#build-phases)
- [Changes from v0](#changes-from-v0)
- [What this needs from core](#what-this-needs-from-core)
- [Decisions](#decisions)
- [Open questions](#open-questions)

## Scope

| Concern                                                                           | Owner                                                 |
| --------------------------------------------------------------------------------- | ----------------------------------------------------- |
| Every form control, its label, marker, description and error display              | Core                                                  |
| The marker policy as a concept; the ambient values a group passes to its fields   | Core                                                  |
| Which field holds which value; dirty, touched and submit state                    | This package                                          |
| When validation runs, and when its messages become visible                        | This package                                          |
| Submitting, pending state, success, rejection and failure                         | This package                                          |
| Turning an issue into the text shown; turning an API's error response into issues | This package (config)                                 |
| The rules themselves: what is valid                                               | The API, or the SvelteKit server. Never this package. |
| A schema for instant checks in the browser                                        | The project (optional)                                |

**Not goals:**

- A validator. The package runs no rules of its own. It runs a schema the
  project gives it, and shows what the server answers.
- Wrapper components per control (v0's `TextInput`, `SelectInput`, …).
- Working without JavaScript. It is not specified and not tested, for
  either way of making a form. A SvelteKit remote form may happen to submit
  without script, because SvelteKit provides that; the package makes no
  promise about it and does nothing to keep it working. Core's custom
  popups need script anyway.
- A cross-language schema or RPC framework. That is a separate project.
  This package is built so such a framework can plug in later without
  changing it; see [the design constraint](#the-design-constraint).
- Dynamic lists of sub-forms (add and remove rows of fields), file uploads
  and multi-step forms. See [Later](#later).

**Public surface.** Four entry points in 1.0, and a fifth after it:

| Entry                         | Holds                                                                                                                                                                                                                                                          |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@privaty/ui-forms`           | `createForm`, the components, `FormController`, `getForm`, `mapProblemDetails`, and the types. Imports nothing from any framework but Svelte.                                                                                                                  |
| `@privaty/ui-forms/sveltekit` | `remoteForm`: the same controller on top of a SvelteKit remote form                                                                                                                                                                                            |
| `@privaty/ui-forms/testing`   | `fakeForm`: a controller on an in-memory backend, for tests; and `testFormBackend`, the contract tests a backend must pass                                                                                                                                     |
| `@privaty/ui-forms/theme.css` | The package's stylesheet: it tells Tailwind to scan the package's recipe classes. It declares no tokens; the package's component tokens are read with fallbacks. Imported once per project, after core's ([theming](../core/foundations/theming.md#delivery))  |
| `@privaty/ui-forms/locales/*` | This package's own strings in other languages, Danish first: the three labels in [config](controller.md#configuration). Optional imports, after 1.0, alongside core's (D25). Core's label sets hold no other package's strings, so each package ships its own. |

## Two ways to make a form

Both give the same [`FormController`](controller.md), and everything built
on a controller (the wiring, the components, the tables package's row
editors) works with either.

|                                | `createForm`                                                        | `remoteForm`                             |
| ------------------------------ | ------------------------------------------------------------------- | ---------------------------------------- |
| Entry                          | `@privaty/ui-forms`                                                 | `@privaty/ui-forms/sveltekit`            |
| For                            | An application with its own API: the browser calls the API directly | A pure SvelteKit application             |
| Submits through                | Any async function: a generated API client call, a plain `fetch`    | A SvelteKit remote `form` function       |
| The authority on what is valid | The API                                                             | The remote function's schema and handler |
| Specified in                   | [submission.md](submission.md)                                      | [sveltekit.md](sveltekit.md)             |

`createForm` is the default and the one most projects will use, because
most projects will have a separate API that integrations also call. That
API always validates, so validating a second time on a SvelteKit server in
between would be waste; the SvelteKit side of such an application only
renders pages.

`remoteForm` is equally supported. A pure SvelteKit application gets
everything remote forms give it: field issues from the handler, a
preflight schema, single-flight refreshes, redirects.

Where the two differ is one table, in
[backend.md](backend.md#how-the-two-backends-differ).

### The design constraint

The package knows two things about whatever sits behind a form, and
nothing else:

1. **A schema** it can run in the browser for instant feedback: any
   [Standard Schema](https://standardschema.dev), from any library or
   generator.
2. **A way to read the server's verdict** as a list of issues with field
   paths: `mapError` for `createForm`, the remote form's own issues for
   `remoteForm`.

A future validator framework plugs into exactly those two points. Nothing
else in this package may come to depend on how the rules are written or
where they run.

A near-term option that needs nothing from this package: when the API
publishes an OpenAPI document and the client is generated from it, the
browser-side schemas can be generated from the same document, so the API
stays the single source of the rules. Rules a schema cannot express (a
value that must be unique, a limit that depends on other records) are
simply judged by the API on submit and shown from its answer.

## How the package is layered

Each layer uses only the layers above it in this list.

1. **Backend** — the boundary to whatever validates and submits. One
   interface, two implementations in 1.0. [backend.md](backend.md),
   [submission.md](submission.md), [sveltekit.md](sveltekit.md)
2. **Controller** — one object per form: the values, the display state and
   the actions. [controller.md](controller.md)
3. **Validation model** — when validation runs and when issues are shown.
   Implemented by the controller; specified separately because it is the
   part with the hard-won rules. [validation.md](validation.md)
4. **Wiring** — the props the controller hands to a control.
   [wiring.md](wiring.md)
5. **Components** — `Form` and the few pieces that live inside one.

## What a form looks like

A sketch of the shape, not an implementation. With an API:

```svelte
<script lang="ts">
  import { createForm, Form, FormError, ResetButton, SubmitButton } from "@privaty/ui-forms";
  import { Checkbox, NumberInput, Select, TextInput } from "@privaty/ui";
  import { createItem } from "$lib/api";
  import { categories, createItemSchema } from "./schema";

  const form = createForm({
    initialValues: { name: "", price: null, category: null, inStock: true },
    schema: createItemSchema,
    submit: (values) => createItem({ body: values }),
  });
</script>

<Form {form}>
  <TextInput label="Name" {...form.field("name")} required />
  <NumberInput label="Price" {...form.number("price")} min={0} />
  <Select label="Category" options={categories} {...form.field("category")} required />
  <Checkbox label="In stock" {...form.checked("inStock")} />

  <FormError />
  <SubmitButton />
  <ResetButton />
</Form>
```

In a pure SvelteKit application only the first lines differ:

```svelte
<script lang="ts">
  import { remoteForm } from "@privaty/ui-forms/sveltekit";
  import { createItem } from "./data.remote";

  const form = remoteForm(createItem, { schema: createItemSchema });
</script>
```

The controls are core's, with core's props. The spread is the whole
connection to the form.

## Catalogue

- **Tier** — `1.0`: required for the 1.0 release. `1.x`: follows soon
  after. `Later`: outlined, built when a project needs it.
- **Phase** — build order within this package, see
  [Build phases](#build-phases).
- **Spec** — `—` not started, then `Draft`, `In review`, `Approved`,
  `Built`.

### Machinery

| Name                | What it is                                                                | In v0                                              | Tier | Phase | Spec                                       |
| ------------------- | ------------------------------------------------------------------------- | -------------------------------------------------- | ---- | ----- | ------------------------------------------ |
| `FormBackend`       | The interface a backend implements                                        | `ValidatableForm`, a partial slice                 | 1.0  | 1     | [Approved](backend.md)                     |
| `createForm`        | Creates a controller that submits through a function                      | New                                                | 1.0  | 1     | [Built](submission.md)                     |
| `mapProblemDetails` | The built-in mapper from an API's error response to issues                | New                                                | 1.0  | 1     | [Built](submission.md#the-built-in-mapper) |
| `remoteForm`        | Creates a controller from a SvelteKit remote form                         | Built into `Form`                                  | 1.0  | 1     | [Built](sveltekit.md)                      |
| `FormController`    | Values, display state and actions of one form                             | `FormState` plus logic inside `Form`               | 1.0  | 1     | [Approved](controller.md)                  |
| Validation model    | When validation runs and when issues show                                 | Exists; kept, with "touched" redefined             | 1.0  | 1     | [Approved](validation.md)                  |
| Wiring              | `form.field`, `form.number`, `form.checked`, `form.list`, `form.range`    | `wireField` plus one wrapper component per control | 1.0  | 2     | [Built](wiring.md)                         |
| `getForm`           | Returns the controller of the surrounding `Form`, for custom pieces       | `getFormContext`                                   | 1.0  | 3     | [Built](components/form.md#context)        |
| Config: `form`      | `resolveMessage`, `mapError`, labels, recipes, default props              | In core's config                                   | 1.0  | 1     | [Built](controller.md#configuration)       |
| `fakeForm`          | A controller on an in-memory backend, for tests                           | Seven structural fakes                             | 1.0  | 4     | [Approved](testing.md)                     |
| `testFormBackend`   | The contract tests every backend must pass, runnable against a custom one | New                                                | 1.0  | 4     | [Approved](testing.md)                     |

### Components

| Name                      | What it is                                                                   | In v0    | Tier  | Phase | Spec                                 |
| ------------------------- | ---------------------------------------------------------------------------- | -------- | ----- | ----- | ------------------------------------ |
| `Form`                    | The `<form>` element, connected to a controller                              | Exists   | 1.0   | 3     | [Built](components/form.md)          |
| `SubmitButton`            | Submits; busy while submitting                                               | `Submit` | 1.0   | 3     | [Built](components/submit-button.md) |
| `ResetButton`             | Returns the form to its initial values                                       | `Reset`  | 1.0   | 3     | [Built](components/reset-button.md)  |
| `FormError`               | The message for errors that belong to no field                               | Exists   | 1.0   | 3     | [Built](components/form-error.md)    |
| `HiddenInput`             | A value that rides along with the submission                                 | Exists   | 1.0   | 3     | [Built](components/hidden-input.md)  |
| `FormErrorSummary`        | A list of every visible field error, each linking to its field               | New      | 1.x   | 5     | [Outline](#later)                    |
| `UnsavedChanges`          | Asks before leaving a form with unsaved edits                                | New      | 1.x   | 5     | [Outline](#later)                    |
| File fields               | `form.files` for core's `FileInput`                                          | New      | 1.x   | 5     | [Outline](#later)                    |
| Asynchronous field checks | Asking the server about one field while the user edits (is this name taken?) | New      | Later | 6     | [Outline](#later)                    |
| Field lists               | Add and remove repeated groups of fields                                     | New      | Later | 6     | [Outline](#later)                    |

### Later

Outlines, to be turned into full specs before they are built.

- **`FormErrorSummary`** — after a failed submit, a core
  [`Alert`](../core/components/alert.md) listing each visible field error
  as a link that focuses its field. Receives focus when it appears.
  Complements, and does not replace, the messages at the fields. Needs:
  the controller's list of fields in document order, which it already
  keeps.
- **`UnsavedChanges`** — warns when the page is about to be left while
  `form.dirty` is true: the browser's own prompt for closing or reloading,
  and a core [`ConfirmDialog`](../core/components/confirm-dialog.md) for
  in-app navigation. In-app navigation is router-specific and the main
  entry has no router: the component takes the hook as a prop, and the
  SvelteKit entry ships a ready-made one.
- **File fields** — a `form.files(name)` wiring method for core's
  `FileInput`. With `createForm` the files are values like any other and
  the project's `submit` decides how to send them. With `remoteForm` they
  travel in the form data.
- **Asynchronous field checks** — an optional per-field function that asks
  the server about one value (a name that must be unique) and whose answer
  is shown like a server issue. Not in 1.0: with `createForm` such rules
  are judged on submit, and that is enough to start with.
- **Field lists** — `form.fieldList(name)` returning rows with their own
  wiring, plus append, remove and move. Wiring a fixed position in a list
  already works in 1.0, because a path may contain index segments
  (`months.0.value`, [wiring](wiring.md#methods)); what is later is the
  list as a thing that grows and shrinks.

## Build phases

| Phase | Builds                  | Contents                                                                                                           | Needs from core                                  |
| ----- | ----------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------ |
| 1     | Backends and controller | `FormBackend`, `createForm` with `mapProblemDetails`, `remoteForm`, `FormController`, the validation model, config | Config (phase 0)                                 |
| 2     | Wiring                  | The five wiring methods, verified against every core form control, with both backends                              | Field engine and typed controls (phase 2)        |
| 3     | Components              | `Form`, `SubmitButton`, `ResetButton`, `FormError`, `HiddenInput`, `getForm`, `theme.css`                          | `Button`, `Alert` (phase 1)                      |
| 4     | Testing entry           | `fakeForm`, `testFormBackend`                                                                                      | —                                                |
| 5     | 1.x                     | `FormErrorSummary`, `UnsavedChanges`, file fields                                                                  | `ConfirmDialog` (phase 3), `FileInput` (phase 6) |
| 6     | Later                   | Asynchronous field checks, field lists                                                                             | —                                                |

Phases 1 to 3 are built. `FormBackend` and `FormController` stay
`Approved` until phase 4 has closed what their checklists still hold, the
contract tests and `fakeForm`; the validation model has one item open, a
schema that answers late on a form made with `createForm`. Two items of
`Form` and `SubmitButton` wait for core's `Toolbar`, which is tier 1.x.

What a test page cannot show is held by a check that is kept,
`pnpm --filter checks forms` (`apps/checks/src/forms.ts`): the
playground's `/form` and `/remote-form` in Chromium, Firefox and WebKit,
on the framework's own remote form. CI runs it against a dev server.

Phases 1 to 3 can start as soon as core's phase 2 is built. `createForm`
is built first within phase 1; it has no dependency outside the package,
and it is what the contract tests of the backend interface are written
against. The wiring is re-verified whenever core adds a form control
(choosers in core phase 4, date and time in phase 5): each new control
gets a wiring test per backend and nothing else.

## Changes from v0

| v0                                                                                                                                                 | v1                                                                                         | Why                                                                                                                            |
| -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| Only SvelteKit remote forms                                                                                                                        | `createForm` for any API, and `remoteForm` for SvelteKit                                   | Most projects will have a separate API that the browser calls directly. SvelteKit stays first-class.                           |
| `TextInput`, `TextareaInput`, `NumberInput`, `SelectInput`, `CheckboxInput`, `DateInput`, `DatePickerInput`, `MonthPickerInput`, `WeekPickerInput` | Removed. Core's controls plus a spread of wiring props                                     | Every core control is a complete field with one contract, so one mechanism drives them all. The names belong to core now (D9). |
| `wireField`, `WiredField`, `WireFieldOptions`                                                                                                      | The wiring methods on the controller                                                       | Wrapper components were the only callers.                                                                                      |
| `TextField`, `NumberField`, `SelectField`, `CheckboxField`, `DateField`, `HiddenField` and their attribute types                                   | Removed                                                                                    | They typed the wrappers against SvelteKit's field objects. Field paths are typed from the form's value type instead.           |
| `field={form.fields.name}` on each input                                                                                                           | `{...form.field("name")}`                                                                  | A field is identified by its path; the backend turns it into whatever it needs.                                                |
| `initialValue` on each input                                                                                                                       | `initialValues` on the controller                                                          | The form knows its starting data in one place; reset and dirty tracking read the same source.                                  |
| `<Form form={remote} schema={…}>`                                                                                                                  | `const form = remoteForm(remote, { schema })` or `createForm({ … })`, then `<Form {form}>` | The wiring needs the controller in the page's script.                                                                          |
| `FormState` (`isDirty`, `isValid`, `isSubmitting`)                                                                                                 | `FormController` (`dirty`, `valid`, `submitting`)                                          | State and logic in one object instead of split between a class and the `Form` component.                                       |
| `getFormContext`, `setFormContext`                                                                                                                 | `getForm`                                                                                  | There is one thing in the context: the controller.                                                                             |
| `ValidatableForm`                                                                                                                                  | `FormBackend`                                                                              | The slice grew into the full boundary, with two implementations.                                                               |
| `Submit`, `Reset`                                                                                                                                  | `SubmitButton`, `ResetButton`                                                              | The `…Button` suffix ([conventions §2](../conventions.md#2-naming)).                                                           |
| `onerror` on `Form`                                                                                                                                | `onfailure`                                                                                | `onerror` is a native handler name; the model calls the outcome a failure. A rejection is not one.                             |
| `disabledUntil` (`"dirty-and-valid"`, `"valid"`, `"none"`)                                                                                         | `enabledWhen` (`"dirty-and-valid"`, `"valid"`, `"always"`)                                 | Names what turns the button on.                                                                                                |
| `submittingLabel`, the hand-built spinner                                                                                                          | Core `Button`'s `loading`                                                                  | The button keeps its width and name while busy; no second label needed.                                                        |
| Touched when the field received input (after validation)                                                                                           | Touched when the control commits (after validation)                                        | Every core control reports a commit the same way; errors no longer appear on the first keystroke.                              |
| Controls locked with CSS and swallowed keys while submitting                                                                                       | `readonly="busy"` from the wiring                                                          | `readonly` works on every core control.                                                                                        |
| Majority rule for markers, computed from registered fields                                                                                         | `marker` on `Form`: an explicit policy, or `"auto"` for the majority rule                  | The policy is ambient in core; a form sets it for its fields.                                                                  |
| `labels.form.required`, `labels.form.optional`                                                                                                     | Core's `labels.field.required`, `labels.field.optional`                                    | The marker is core's.                                                                                                          |
| `labels.form.submit`, `labels.form.reset`, `labels.form.generalError`                                                                              | `labels.submitButton.label`, `labels.resetButton.label`, `labels.formError.general`        | Label keys are named after the component that renders them ([conventions §2](../conventions.md#2-naming)).                     |
| Controls had to be inside the `<form>` element                                                                                                     | Controls may be anywhere; the wiring associates them with the form                         | A form that cannot wrap its controls (a table row) is a normal case, not a workaround.                                         |
| `resolveMessage` in core's config                                                                                                                  | `form.resolveMessage`, added to the config by this package                                 | Core has no validation issues.                                                                                                 |
| `FormError` as a bare list                                                                                                                         | `FormError` as a core `Alert`                                                              | One look for messages.                                                                                                         |
| `HiddenInput field={…} value={…}`                                                                                                                  | `HiddenInput name="…" value={…}`                                                           | Same change as every other field.                                                                                              |
| Seven fakes (`fakeTextField`, …, `fakeRemoteForm`)                                                                                                 | `fakeForm`                                                                                 | There is one thing to fake: the backend.                                                                                       |

Kept from v0 unchanged in behavior: issues hidden until a field is touched
or a submit is attempted; validating before any gate opens; immediate
validation in the browser with a schema; with `remoteForm`, debounced
server validation without one and server-produced issues refreshed by full
validation while they are present; submissions always judged by the
server; reset on success; values kept and a general error shown when a
submission fails; `readonly`, never `disabled`, to lock a form while it
submits, and with nothing drawn differently meanwhile (`"busy"`).

## What this needs from core

Things this package relies on that core's specs did not state when this
spec was first written. Each was a request to core; all are now provided.

| #   | Need                                                                                                                                                                                                           | Where core provides it                                                                                                                                  |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | A public way to provide ambient field values without a `<fieldset>`, so `Form` can set the marker policy for its fields                                                                                        | `setFieldContext`, exported by the [field engine](../core/engines/field.md#fieldset). [`Form`](components/form.md#markers) calls it.                    |
| 2   | Plain controlled use: a control given `value` and `onvaluechange`, with no binding, shows what it is given, reports edits and follows the prop                                                                 | The "pass and listen" mode in [conventions §4](../conventions.md#three-ways-to-hold-state). The [wiring](wiring.md#how-the-value-flows) is built on it. |
| 3   | The reset target follows the current `defaultValue`, not the one from mount, so `form.reset(newValues)` and a later native reset agree                                                                         | [Field engine, form participation](../core/engines/field.md#form-participation).                                                                        |
| 4   | A top-level package key in the shared config (`form.resolveMessage`, `form.mapError`)                                                                                                                          | [Config, other packages](../core/foundations/config.md#other-packages): `UiConfig` is open to extension.                                                |
| 5   | The element that carries a field's `id` can be focused from script and passes focus on as the control's own `focus()` would, so a form can focus any kind of field, a group included, without calling a method | [Field engine](../core/engines/field.md#ids-and-names). Used for [focus after a failed submit](components/form.md#after-a-failed-submit).               |
| 6   | `Enter` in a typed-entry control that submits from script follows the native rules: it submits the control's owning form, and does nothing while that form's default submit button is disabled                 | [Field engine, form participation](../core/engines/field.md#form-participation).                                                                        |

One core open question is answered from this side:
[`Fieldset`](../core/components/fieldset.md) does not need an `error` prop
(FS1) for forms. An issue about a combination of fields either carries the
path of the field the user must change, or has no path and is shown by
[`FormError`](components/form-error.md).

Already guaranteed by core and relied on here: attachments in rest props
reach the target element of every control; `error` accepts a list;
`onvaluecommit` exists on every value control; `data-field` and
`data-required` are on every field's root; controls never create native
constraints; a control with a `name` renders a native or hidden input that
carries its value as a documented string.

## Decisions

Dated entries were settled on 2026-12-01 and are recorded in
the [tracker](../README.md#decisions-so-far): D26 (the API is the
authority; `createForm` by default, SvelteKit first-class) and D27 (no
promise about working without JavaScript).

- **The API is the authority, and the browser calls it directly**
  (D26, 2026-12-01). In an application with its own API, that API is built for
  integrations first, so it always validates. The form sends to it and
  shows its answer. Nothing validates on a server in between.
- **`createForm` is the default; SvelteKit remote forms stay first-class**
  (D26, 2026-12-01). The API-first model is the default because most projects
  will have a separate API. `remoteForm`, in its own entry point, gives a
  pure SvelteKit application everything it had: nothing is lost by
  choosing SvelteKit. Passing a remote `command` to `createForm` as
  `submit` also works, but a command that fails validation answers with a
  bare error and no field issues, which is why remote _forms_ have a
  backend of their own.
- **One controller, two backends.** Everything above the
  [backend boundary](backend.md) is identical for both. A component, a
  table or a project helper that takes a `FormController` never needs to
  know which one made it.
- **No promise about working without JavaScript** (D27, 2026-12-01). It gave
  more trouble than it was worth and core's popups need script anyway. See
  [Scope](#scope) for what that means for remote forms.
- **The package depends on a schema and on a way to read the server's
  verdict, and on nothing else** about what is behind a form. See
  [the design constraint](#the-design-constraint).
- **No wrapper components.** v0 needed one wrapper per control because
  each core control had a different shape. With the field contract there
  is one shape, and a wrapper per control would be nine components that do
  the same thing.
- **The controller is created in the page's script.** The wiring is a
  method call in markup, and it must not depend on context lookups during
  rendering. It also gives the page the form's state (`form.dirty`,
  `form.values`) without a snippet argument or a binding.
- **The package owns display state; the server owns truth about
  validity.** Carried over from v0: dirty, touched and the error gates are
  ours; issues are whatever the schema and the server report.
- **`required` is the control's prop.** A schema cannot be asked whether a
  field is required, so the consumer states it where the control is
  written, as in v0. It feeds the marker and `aria-required`; validation
  comes from the schema and the server.
- **The marker policy is the form's.** `Form` takes `marker`. The v0
  majority rule survives as `marker="auto"`.
- **Controls may live outside the form's element.** The wiring always
  hands a control the id of its form, so a control placed anywhere in the
  document belongs to it through the native `form` attribute
  ([wiring](wiring.md#controls-outside-the-forms-element)). This was open
  question FO4, first leaning "not in 1.0"; it is in 1.0 because the
  tables package builds its row editors on it.
- **A separate entry point for SvelteKit.** The main entry imports nothing
  from a framework, so an application without SvelteKit's server features
  does not pull them in. This was open question FO3.

## Open questions

| #   | Question                                                                                                                | Leaning                                                                                                                                                                      |
| --- | ----------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FO1 | Default of `Form`'s `marker`: inherit core's configured policy, or `"auto"` (the v0 majority rule)?                     | Inherit. `auto` can only be decided after the fields have mounted, so server markup has no markers. A project that prefers it sets `defaults.Form.marker`.                   |
| FO5 | Should a schema library adapter be able to supply `required` for each field, so it need not be repeated on the control? | Later, as an optional helper per validator. Standard Schema has no way to ask. A schema generated from an API document could carry it; revisit with the validator framework. |

FO2 (the default of `SubmitButton`'s `enabledWhen`) is tracked in
[its spec](components/submit-button.md#open-questions). FO3 (a separate
entry for SvelteKit) and FO4 (controls outside the form's element) are
settled; see [Decisions](#decisions).
