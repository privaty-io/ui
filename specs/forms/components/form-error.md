# FormError

Status: Built (2026-12-06) · Tier 1.0 · Phase 3 · v0: `FormError`, restyled as an
`Alert`

## Purpose

Shows the errors of a form that are not shown at a field:

- a submission that failed for a reason that is not about the data (the
  request, a server error, the handling around it), as one general
  message;
- issues that belong to the form as a whole: a rule the server reported
  with no field, or a rule in the browser that spans several fields;
- issues for a field that has no control on screen, so that nothing the
  server or the schema objected to is ever invisible.

Field-level messages are shown at their fields by core. This component
shows nothing while there is nothing to say.

Use something else when:

| Need                                              | Use                                                             |
| ------------------------------------------------- | --------------------------------------------------------------- |
| A message at one field                            | The field's own `error`, supplied by the [wiring](../wiring.md) |
| A list of every field error after a failed submit | `FormErrorSummary` (tier 1.x, [outline](../README.md#later))    |
| A message that is not about this form             | Core's [`Alert`](../../core/components/alert.md) or `Toast`     |

## Anatomy

It renders one core `Alert` with `tone="critical"`, and inside its body:

| Part    | `data-ui`            | Element           | Notes                                                                                            |
| ------- | -------------------- | ----------------- | ------------------------------------------------------------------------------------------------ |
| Root    | `form-error`         | from `Alert`      | The target element: the root of the core `Alert` it renders. Absent while there are no messages. |
| List    | `form-error.list`    | `<ul>`            | Only when there are several messages.                                                            |
| Message | `form-error.message` | `<li>` or `<div>` | One per message.                                                                                 |

It wraps exactly one core `Alert`: the root carries this component's
name, and the rest of the anatomy (icon, body, title) keeps
[`Alert`'s](../../core/components/alert.md#anatomy) part names
([conventions §7](../../conventions.md#7-styling-hooks)).

## API

### Types

```ts
/** The argument of the `children` snippet. */
interface FormErrorArgs {
  /** The messages that would be shown, in order. */
  messages: readonly string[];
  /** What a failed submission threw, or `undefined`. */
  error: unknown;
}
```

### Props

Rest props go to the `Alert`, so its props work (`variant`, `title`,
`icon`, `class`, `classes`, `ref`). `tone` is fixed to `"critical"`, and
`open` and `dismissible` are not available: the message leaves when its
cause does.

| Prop       | Type                                    | Default              | Notes                                                                                                                |
| ---------- | --------------------------------------- | -------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `form`     | `FormController \| null`                | the surrounding form | Needed only when rendered outside its `Form`. `null`: no form at the moment; nothing is rendered, without a warning. |
| `children` | `Snippet<[FormErrorArgs]>`              | —                    | Replaces the default rendering of the messages. See Snippets.                                                        |
| `classes`  | `Alert`'s parts, plus `list`, `message` | —                    |                                                                                                                      |

### Snippets

| Snippet    | Argument              | Notes                                                                                                                                                                                                                         |
| ---------- | --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `children` | `{ messages, error }` | Optional. `messages` is the list that would be shown; `error` is the thrown value of a failed submission, or `undefined`. For showing something more specific than the general message when the project recognizes the error. |

### Callbacks

None.

### Exported methods

None.

## Behavior

### What it shows

In this order:

1. `labels.formError.general`, when the last submission failed
   (`form.submitError` is set). The thrown error itself is not shown: it
   may contain anything.
2. Each of the form's own issues, passed through `form.resolveMessage`
   (`form.formErrors`). Which issues are the form's is the validation
   model's rule ([what is visible](../validation.md#what-is-visible)):
   issues with no path, and issues whose path matches no mounted field.

One message is rendered as text, several as a list.

### When it appears and leaves

- The form's own issues appear once a submit has been attempted. Until
  then a rule in the browser that spans fields stays quiet, like the
  messages at the fields.
- One exception: issues the backend already held when the form mounted
  (a remote form rendered with issues from the server) are shown at once,
  with no attempt needed
  ([what is visible](../validation.md#what-is-visible)).
- An issue the server reported for the form stays until the next
  submission is sent, or, on a remote form, until the server's next answer
  ([server issues](../validation.md#server-issues)). A submit attempt that
  the browser's rules block sends nothing and leaves it.
- The general message appears when a submission fails and leaves when the
  next submit attempt starts or the form is reset.
- With nothing to show, nothing is rendered: no empty box and no reserved
  space.

### Outside the form's element

With a `form` prop it can be placed anywhere, for example above a table
whose row is being edited. `form={null}` is a normal state there (no row
is open): it renders nothing and does not warn. Without a `form` prop and
without a surrounding `Form`, it renders nothing and warns in
development.

## Keyboard

None.

## Accessibility

- The message is announced when it appears, assertively, through
  `Alert`'s default [`politeness`](../../core/components/alert.md#accessibility)
  for the critical tone. `Alert` has no live-region role of its own: the
  text goes through core's
  [announcer](../../core/engines/announcer.md), and this component adds no
  role and no region.
- `Alert` announces only when it appears. When the messages change while
  the alert stays on screen (a second rejection with other issues), this
  component announces the new text itself, assertively, by calling core's
  [`announce`](../../core/engines/announcer.md#api). Text that has not
  changed is not announced again.
- It is not focused. After a failed submission focus stays on the submit
  button, which is where the user is.
- The icon is decorative; the text carries the meaning.

## Forms

None. It displays; it holds no value.

## Styling hooks

**Attributes on the root**: `data-ui="form-error"`, plus `Alert`'s own.
`recipes.alert` styles the surface.

**Recipe** (`recipes.formError`):

| Key             | Styles                       |
| --------------- | ---------------------------- |
| `parts.list`    | The list of several messages |
| `parts.message` | One message                  |

No tokens of its own.

## Configuration

- `defaults.FormError` — default props (for example `variant`).
- Labels: `labels.formError.general` ("Something went wrong. Please try
  again.").
- `form.resolveMessage` in config.
- Icons: `critical`, through `Alert`.

## Usage sketches

```svelte
<Form {form}>
  …
  <FormError />
  <SubmitButton />
</Form>
```

```svelte
<!-- A more specific message for a known failure -->
<FormError>
  {#snippet children({ messages, error })}
    {#if isRateLimited(error)}
      Too many attempts. Try again in a minute.
    {:else}
      {#each messages as message}<p>{message}</p>{/each}
    {/if}
  {/snippet}
</FormError>
```

## Decisions

- **An `Alert`, not a bare list.** v0 rendered a red `<ul>`. Core has a
  message component now, and a form's error should look like every other
  critical message.
- **The thrown error is never rendered by default.** Carried over from
  v0: a general message is safe; an arbitrary error's text is not. That
  matters more now that the error can be an API's raw answer.
- **It is the place for issues with nowhere else to go.** An API may
  object to a field the form does not show. Dropping that would leave a
  submit that silently does nothing.
- **Not dismissible.** The message describes the form's current state.
  Dismissing it would hide a problem that is still there.
- **Gated by the submit attempt only.** The form's own issues have no
  field to be touched; they wait for the first attempt and no longer.
  Issues that were there before the form mounted have already been judged
  by a server and need no attempt.
- **It announces its own changes.** Core's `Alert` speaks when it appears;
  a form's message can change while it stays visible, and a change the
  user cannot hear is a rejection they do not know about.
- **A `children` snippet for known errors.** v0 had no way to say anything
  but the general message; the `onerror` callback was the only hook.
- **Never throws** outside a form; it warns. `form={null}` is a normal
  state and does not warn.
- **Its own `data-ui` on the root**, with `Alert`'s part names inside, as
  the conventions set for a component that wraps one other.

Found while building, on 2026-12-06:

- **Several messages are read as several sentences.** `Alert` announces
  the text of its body, and the items of a list have nothing between
  them there. Each item ends in a space the eye does not see.
- **`politeness` is `Alert`'s prop and holds for both.** What the
  component says of a change by itself follows it, and `"off"` silences
  that too.
- **The labels are optional in the config's type.** They are added to
  core's `UiLabels` by declaration merging, and core's defaults do not
  hold them, so the component reads each with its English fallback.

## Acceptance checklist

- [x] Renders nothing while there is no failure and no issue of the
      form's own.
- [x] A failed submission shows `labels.formError.general`, and never the
      thrown error's own text.
- [x] Issues with no path, and issues for a path with no mounted field,
      are shown, resolved through `resolveMessage`; issues that a mounted
      field shows are not.
- [x] Nothing is shown before the first submit attempt, except issues the
      backend already held when the form mounted.
- [x] One message renders as text, several as a list.
- [x] The general message leaves on the next submit attempt and on reset.
- [x] It is announced assertively when it appears (by `Alert`) and when
      its text changes while visible (by this component, through
      `announce`), and not again while unchanged; the root has no
      live-region role; focus is not moved.
      _With `politeness` set to `off`, which is `Alert`'s own prop, it says nothing by itself either._
- [x] A form-level server issue survives a submit attempt that the
      browser's rules block, and leaves when a submission is sent.
- [x] The root is `data-ui="form-error"`.
- [x] With `form={null}`: nothing rendered, no warning.
- [x] The `children` snippet receives the messages and the thrown value.
- [x] `Alert` props pass through; `tone` cannot be changed.
- [x] Works outside the form's element with a `form` prop.
- [x] All of the above with a controller from either backend.

## Open questions

| #    | Question                                                                                 | Leaning                                                                                                             |
| ---- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| FO15 | Should the general message offer a retry action when the failure was the request itself? | Not in 1.0. The submit button is right there, and the form cannot tell a network failure from a bug in `onsuccess`. |
