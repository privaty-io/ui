# Testing entry

Status: Built (2026-12-06) · Tier 1.0 · Phase 4 · v0: seven structural fakes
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
  /** The id of the form's element. Default "fake-form". */
  id?: string;
  /** Which shipped backend to behave like. Default "function". */
  like?: "function" | "sveltekit";
  /** Whether rules run in the browser. Default true. */
  clientValidation?: boolean;
  /** Issues a validation produces, given the scope and the current values. It may answer late. */
  onvalidate?: (
    scope: FormValidationScope,
    values: Partial<Values>,
  ) => readonly FormIssue[] | Promise<readonly FormIssue[]>;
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

/** Runs the shared backend contract tests against a backend made by `create`. */
function testFormBackend(
  create: (world: FormBackendWorld) => FormBackend<ContractValues, string | undefined>,
): void;

/** What the tests put a backend in front of. They decide what each of the two says. */
interface FormBackendWorld {
  /** The rules for the browser, a Standard Schema. `undefined`: make the backend without any. */
  readonly rules: StandardSchemaV1<ContractValues, unknown> | undefined;
  /** The server. It answers with a result or with issues, and rejects when a submission fails. */
  server(
    values: ContractValues,
    validateOnly: boolean,
  ): Promise<{ result?: string; issues?: readonly FormIssue[] }>;
}

/** The values the tests send: a field of each kind, and one inside a list. */
type ContractValues = {
  name: string;
  seats: number;
  news: boolean;
  tags: string[];
  ids: number[];
  lines: { sku: string }[];
};
```

The entry imports `vitest`, which is an optional peer dependency of the
package.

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
- **The form's `id`** defaults to `"fake-form"`, so server and browser
  renders in a test agree. Two fakes in one page each need an `id` of
  their own.
- **Validation can be held** to test ordering: that a gate does not open
  before its validation settles. Every validation is held, the one a form
  runs as it goes live included, and `releaseValidation()` lets the
  oldest go.
- State is reactive; changing the fake's answers updates the rendered
  form.
- **`testFormBackend`** is the suite behind "every backend must"
  ([backend](backend.md#what-every-backend-must-do)), for a project that
  writes a [custom backend](backend.md#custom-backends). It registers its
  tests where it is called, so it is called in a test file, and that file
  runs in a browser (Vitest's browser mode): each test renders the
  backend's form, with a plain input for each value under the name the
  backend gives it, and submits it as a page does. The factory makes a
  backend over the world it is handed:

  ```ts
  import { testFormBackend } from "@privaty/ui-forms/testing";

  testFormBackend(
    (world) =>
      new QueueBackend({
        schema: world.rules,
        send: async (values) => {
          const answer = await world.server(values, false);
          if (answer.issues?.length) throw new Refused(answer.issues);
          return answer.result;
        },
      }),
  );
  ```

  A rule reads the backend's four flags and holds it to what a backend
  with those flags does: one that says it has no server validation is
  never asked to validate on `world.server`.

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

Found while building, on 2026-12-06:

- **The factory of `testFormBackend` is handed a world.** The draft's
  `create: () => FormBackend` left the suite no way to say what the rules
  find and what the server answers. A backend is made over `world.rules`
  and `world.server`, and each test steers the two. The values are the
  suite's own, and the result is a text.
- **The contract tests need a browser.** A backend like the SvelteKit one
  submits from its form's submit event alone and reads its values out of
  the document. So the suite renders the form of every backend and
  submits it there. It was run in Vitest's browser mode, in Chromium,
  Firefox and WebKit; a DOM made for tests was not tried.
- **`vitest` is an optional peer dependency.** The contract tests import
  `describe`, `it` and `expect`, and both halves are one entry, so
  importing `fakeForm` loads Vitest as well (FO18).
- **A flaw for every rule.** The package holds the suite to its word with
  a backend that breaks one rule at a time: seventeen flaws for the
  fifteen rules, each failing the rule it breaks, and a test that fails
  when a rule has no flaw.
- **The contract found one thing in a shipped backend.** The SvelteKit
  backend showed what the server had refused while the next submission
  was on its way ([sveltekit](sveltekit.md#decisions)).
- **`onvalidate` may answer with a promise.** Rules can ask before they
  answer, as a Standard Schema can.
- **With `like: "sveltekit"` a validation judges the document too**, as
  the backend it is like does, and not only a submission: `onvalidate` is
  handed what the rendered form holds. Before a `Form` is mounted there is
  no document, and it is handed the controller's values.
- **`setServerIssues` shows what it installs.** A form shows what it held
  when it went live, and issues installed afterwards are shown the same
  way: at their fields at once, without an attempt.
- **A throw from `onsubmit` is always a failure.** The fake has no
  `mapError`: a refusal is returned as `{ issues }`. An empty list is no
  refusal, and the object is then the result.
- **The default id is a constant.** "A fixed value per fake" would have
  needed a counter, which a server and a browser do not share.

## Acceptance checklist

- [x] `fakeForm` returns a controller that works with every component and
      wiring method in the package.
      _One page with a control for each of the five wiring methods (a list of numbers and a path into a list among them), `HiddenInput`, `FormError`, `SubmitButton` and `ResetButton`, in both `like` settings. The controls of core are not each gone through again: the wiring's journeys do that on the two shipped backends._
- [x] The in-memory backend passes the backend contract tests in both
      `like` settings.
- [x] `onvalidate` and `onsubmit` control the outcome of each scope and
      each submission; throwing produces a failure.
- [x] With `like: "function"`, `onsubmit` receives typed values; with
      `like: "sveltekit"`, values read back from the form data.
- [x] Held validations can be released one at a time.
- [x] `setServerIssues` installs issues that then leave by the route of
      the chosen `like`, and that do not change `form.valid`.
- [x] `testFormBackend` fails for a backend that breaks any rule of the
      contract.
- [x] The entry is not reachable from the main entry's import graph.
      _Nor from the SvelteKit entry, and neither reaches `vitest` (`boundaries.test.ts`)._

## Open questions

| #    | Question                                                                                                                                              | Leaning                                                                                                                                                 |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FO18 | Should the contract tests be an entry of their own, so that `fakeForm` can be imported where Vitest is not (Storybook, Playwright's component tests)? | Not until a project needs it. One entry is what was set out, and `vitest` is an optional peer. The split would be `@privaty/ui-forms/testing/contract`. |
