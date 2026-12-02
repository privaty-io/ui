# Testing entry

Status: In review · Tier 1.0 · Phase 4 · v0: seven structural fakes
(`fakeForm`, `fakeTextField`, `fakeNumberField`, `fakeSelectField`,
`fakeCheckboxField`, `fakeDateField`, `fakeRemoteForm`)

## Purpose

`@privaty/ui-forms/testing` lets a project, and the other packages in the
family, test components that contain a form without a server. It ships two
things: a real [controller](controller.md) on an in-memory
[backend](backend.md) whose answers the test decides, and the contract
tests every backend must pass.

It is never imported by library runtime code.

A project that uses [`createForm`](submission.md) often needs neither:
passing a stub as `submit` is already a complete test double. `fakeForm`
is for the cases a stub does not reach: holding a validation open, acting
like a remote form, installing server issues directly.

## API

```ts
function fakeForm<Values, Result = unknown>(options?: {
  initialValues?: Partial<Values>;
  /** The id of the form's element. Default: a fixed value per fake. */
  id?: string;
  /** Which shipped backend to behave like. Default "function". */
  like?: "function" | "sveltekit";
  /** Whether rules run in the browser. Default true. */
  clientValidation?: boolean;
  /** Issues a validation produces, given the scope and the current values. */
  onvalidate?: (scope: FormValidationScope, values: Partial<Values>) => readonly FormIssue[];
  /** The outcome of a submission. Return issues to reject; throw to fail. */
  onsubmit?: (values: Partial<Values>) => Result | { issues: readonly FormIssue[] } | Promise<…>;
  /** Hold every validation until `releaseValidation()` is called. */
  holdValidation?: boolean;
}): {
  /** Pass to `<Form>` and wire controls with it, as in an application. */
  form: FormController<Values, Result>;
  /** Scopes of every validation requested, in order. */
  validations: readonly FormValidationScope[];
  /** What each submission sent, in order. */
  submissions: readonly Partial<Values>[];
  /** Lets the oldest held validation finish. */
  releaseValidation(): void;
  /** Installs issues as if the server had produced them. */
  setServerIssues(issues: readonly FormIssue[]): void;
};

/** Runs the shared backend contract tests against a backend factory. */
function testFormBackend(create: () => FormBackend<…>): void;
```

## Behavior

- **Faithful to the backend contract.** The in-memory backend passes the
  same contract tests as the two shipped ones, including the part that is
  easy to get wrong: server issues survive `"client"` validation and never
  block a resubmit ([backend](backend.md#server-issues)).
- **`like` picks the combination of [flags](backend.md#what-the-four-flags-decide).**
  `"function"`: no server validation, server issues dismissed on edit, not
  submittable natively, `onsubmit` receives the controller's values.
  `"sveltekit"`: server validation, server issues re-judged by `"full"`
  validation, submittable natively, `onsubmit` receives what the rendered
  `<form>`'s data holds, parsed back by field kind, so a test also proves
  that the controls put the right strings there.
- **Browser issues and server issues are kept apart**, as the contract
  requires. What `onvalidate` returns for the `"client"` scope are the
  browser's issues, and the backend's `clientValid` is false exactly while
  that list is not empty. What it returns beyond those for the `"full"`
  scope, what `onsubmit` returns as `issues`, and what `setServerIssues`
  installs are the server's, and never affect `clientValid`.
- **Driven like the real thing.** Tests render real core controls wired
  with `form.field(…)` inside a real `Form`, and interact through the
  DOM. There are no per-control fakes, because there are no per-control
  wrappers to test.
- **Field names** are the paths themselves, index segments included.
- **The form's `id`** defaults to a fixed value per fake, so server and
  browser renders in a test agree; pass `id` in the options to choose it.
- **Validation can be held** to test ordering: that a gate does not open
  before its validation settles.
- State is reactive; changing the fake's answers updates the rendered
  form.
- **`testFormBackend`** is the suite behind "every backend must"
  ([backend](backend.md#what-every-backend-must-do)), for a project that
  writes a [custom backend](backend.md#custom-backends).

## Decisions

- **One fake instead of seven.** v0 needed a fake per field type because
  each wrapper component was typed against a different slice of the
  framework's field objects. Those types are gone.
- **A fake backend, not a fake controller.** Tests exercise the real
  controller and the real validation model; only the server is replaced.
- **It can act like either shipped backend.** The tables package and a
  project's own components take a controller from either, so their tests
  need both behaviors without SvelteKit in the test environment.
- **The framework-faithful fake of a SvelteKit remote form stays
  internal.** It exists to test the shipped backend, and its accuracy is
  our problem, not a consumer's.
- **The contract tests are public.** An interface that others may
  implement needs a way to check an implementation.
- **Shipped as a public entry** so `@privaty/ui-tables` and projects can
  test row editors and their own forms the same way. Carried over from
  v0.

## Acceptance checklist

- [ ] `fakeForm` returns a controller that works with every component and
      wiring method in the package.
- [ ] The in-memory backend passes the backend contract tests in both
      `like` settings.
- [ ] `onvalidate` and `onsubmit` control the outcome of each scope and
      each submission; throwing produces a failure.
- [ ] With `like: "function"`, `onsubmit` receives typed values; with
      `like: "sveltekit"`, values read back from the form data.
- [ ] Held validations can be released one at a time.
- [ ] `setServerIssues` installs issues that then leave by the route of
      the chosen `like`, and that do not change `form.valid`.
- [ ] `testFormBackend` fails for a backend that breaks any rule of the
      contract.
- [ ] The entry is not reachable from the main entry's import graph.

## Open questions

None.
