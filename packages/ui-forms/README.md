# @privaty/ui-forms

Form state, validation and submission for the controls of `@privaty/ui`,
and the wiring that connects the two. It adds no controls of its own:
every form control is core's, and this package drives them.

```bash
pnpm add @privaty/ui @privaty/ui-forms
```

> 1.0 is in alpha: install with the `next` tag. `@privaty/ui` is a peer
> dependency at the same version.

Import the package's stylesheet once, after core's:

```css
@import "tailwindcss";
@import "@privaty/ui/theme.css";
@import "@privaty/ui-forms/theme.css";
```

## Two ways to make a form

Both give the same `FormController`, and everything built on one (the
wiring, the components, the row editors of `@privaty/ui-tables`) works
with either.

|                            | `createForm`                                    | `remoteForm`                             |
| -------------------------- | ----------------------------------------------- | ---------------------------------------- |
| Entry                      | `@privaty/ui-forms`                             | `@privaty/ui-forms/sveltekit`            |
| For                        | An application whose browser calls its own API  | A pure SvelteKit application             |
| Submits through            | Any async function: an API client call, `fetch` | A SvelteKit remote `form` function       |
| The judge of what is valid | The API                                         | The remote function's schema and handler |

The package runs no rules of its own. It runs a schema the project gives
it, for an answer in the browser at once, and shows what the server
answers.

### A form on an API

```svelte
<script lang="ts">
  import { Checkbox, NumberInput, Select, TextInput } from "@privaty/ui";
  import { createForm, Form, FormError, ResetButton, SubmitButton } from "@privaty/ui-forms";
  import { memberSchema, roles, saveMember } from "./member.js";

  const form = createForm({
    initialValues: { name: "", email: "", role: "member", seats: 1, news: false },
    schema: memberSchema,
    submit: saveMember,
  });
</script>

<Form {form} onsuccess={(saved) => console.log("saved", saved)}>
  <TextInput label="Name" required {...form.field("name")} />
  <TextInput label="Email" type="email" required {...form.field("email")} />
  <Select label="Role" options={roles} {...form.field("role")} />
  <NumberInput label="Seats" min={1} {...form.number("seats")} />
  <Checkbox label="Send the newsletter" {...form.checked("news")} />
  <FormError />
  <SubmitButton>Save member</SubmitButton>
  <ResetButton />
</Form>
```

- `initialValues` gives the form its fields and their types. A path that
  does not exist, or a number wired to a text control, does not compile.
- `submit` is whatever calls the API. It resolves on success and rejects on
  anything else.
- `schema` is optional, and any [Standard Schema](https://standardschema.dev):
  valibot, zod, arktype, or one generated from the API's OpenAPI document.
- A rejected `submit` is read as issues by `mapError`. The default,
  `mapProblemDetails`, reads a problem-details body (RFC 9457) whose
  `errors` carry a `message` and a `location` such as `body.email`, and
  puts each message on its field. What names no field is shown by
  `FormError`.

### A form on a SvelteKit remote function

```svelte
<script lang="ts">
  import { TextInput } from "@privaty/ui";
  import { Form, FormError, SubmitButton } from "@privaty/ui-forms";
  import { remoteForm } from "@privaty/ui-forms/sveltekit";
  import { saveMember } from "./member.remote.js";
  import { memberSchema } from "./member.js";

  const form = remoteForm(saveMember, {
    schema: memberSchema,
    initialValues: { name: "", email: "" },
  });
</script>

<Form {form}>
  <TextInput label="Name" required {...form.field("name")} />
  <TextInput label="Email" type="email" required {...form.field("email")} />
  <FormError />
  <SubmitButton>Save member</SubmitButton>
</Form>
```

The framework sends what the document holds, validates on its server and
keeps the issues. Field issues from the handler, a schema run before the
request, refreshed queries, redirects and keyed instances
(`saveMember.for(id)`) all work as they do without this package. The main
entry imports nothing of SvelteKit's.

## Wiring a control

A control is connected by spreading what the controller hands out for a
path. That gives the control its name, its value, its messages and its
state, and takes its changes.

| Method                   | For                                                                         |
| ------------------------ | --------------------------------------------------------------------------- |
| `form.field(path)`       | A control that holds a string: text, a choice among strings, a date, a time |
| `form.number(path)`      | A control that holds a number                                               |
| `form.checked(path)`     | A `Checkbox` or a `Switch`                                                  |
| `form.list(path)`        | A control that holds a list; a list of numbers says `{ of: "number" }`      |
| `form.range(start, end)` | A `DateRangePicker`, whose two dates are two fields                         |

Paths reach into objects and lists with dots: `address.city`,
`lines.0.amount`. A control of the project's own is wired the same way
when it keeps the contract of core's controls: it takes `value`, `error`,
`readonly`, `name` and `form`, and reports through `onvaluechange` and
`onvaluecommit`. One built on core's `Field` is most of the way there.

## Components

| Component      | What it is                                                                              |
| -------------- | --------------------------------------------------------------------------------------- |
| `Form`         | The `<form>` element of a controller, with the marker policy and the validation timing  |
| `SubmitButton` | A button that is busy while the form is sent, and enabled by `enabledWhen`              |
| `ResetButton`  | Returns every field to its initial value                                                |
| `FormError`    | What the server refused that belongs to no field, and a submission that failed outright |
| `HiddenInput`  | A value the form sends that has no control                                              |

`SubmitButton`, `ResetButton` and `FormError` find their form through the
`Form` around them, or take `form` where they stand outside it. `getForm()`
gives the controller to a component of the project's own.

## The controller

| Member                                   | What it is                                                        |
| ---------------------------------------- | ----------------------------------------------------------------- |
| `values`, `value(path)`                  | The current values, in their own types                            |
| `dirty`, `valid`, `submitting`           | Whether anything differs, whether it is valid, whether it is sent |
| `errors(path)`, `formErrors`             | The messages that are shown now                                   |
| `touched(path)`, `submitAttempted`       | What has opened the messages of a field                           |
| `setValue(path, value)`, `setValues({})` | An edit from script                                               |
| `validate()`, `submit()`, `reset()`      | Validate now, request a submit, return to the initial values      |

## When messages show

The form validates on every edit, so `valid` is always current. A field's
messages are shown once the field was changed and left, or a submit was
attempted, and never from a result that is older than the value. What the
server refused stays until that field is edited or the server is asked
again, and never keeps the user from submitting again.

## Configuration

The package adds a `form` key to core's config, and its own labels, default
props and recipes:

```ts
import { setUiConfig } from "@privaty/ui";

setUiConfig({
  form: {
    // The one place to translate or rewrite a message, a schema's or a server's.
    resolveMessage: (issue) => (issue.message === "required" ? "Fill this in." : issue.message),
  },
  defaults: { SubmitButton: { enabledWhen: "always" } },
  labels: { submitButton: { label: "Save" } },
});
```

## Testing

`@privaty/ui-forms/testing` needs `vitest`.

- `fakeForm()` is the real controller on a backend in memory. A test tells
  it what the server answers, holds a validation open, and reads what was
  submitted.
- `testFormBackend()` is the contract every backend keeps, as tests a
  project runs on a backend of its own.

## Entry points

| Entry                         | Holds                                                                |
| ----------------------------- | -------------------------------------------------------------------- |
| `@privaty/ui-forms`           | `createForm`, the components, `FormController`, `getForm`, the types |
| `@privaty/ui-forms/sveltekit` | `remoteForm`. Needs `@sveltejs/kit` 3.4 or later                     |
| `@privaty/ui-forms/testing`   | `fakeForm` and `testFormBackend`                                     |
| `@privaty/ui-forms/theme.css` | The package's stylesheet                                             |

Not in the package: dynamic lists of sub-forms, file uploads and multi-step
forms. Forms are not required to work without JavaScript. The
specification is in [`specs/forms`](../../specs/forms).

## License

Apache-2.0
