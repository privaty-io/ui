# Validation model

Status: Approved · Tier 1.0 · Phase 1 · v0: exists; kept, with "touched"
redefined through `onvaluecommit`, and extended to forms that submit to an
API

## Purpose

When validation runs, and when its results are shown. The rules are the
ones v0 arrived at through use; they are written down here as states and
transitions so they can be tested one by one. The
[controller](controller.md) implements them; a
[backend](backend.md) does the validating.

The model is one model for both backends. It never asks which backend it
has; it reads the backend's
[flags](backend.md#what-the-four-flags-decide), and the two shipped
backends are two combinations of them:

|                                            | Made with `createForm` | Made with `remoteForm` |
| ------------------------------------------ | ---------------------- | ---------------------- |
| Rules in the browser                       | With a `schema`        | With a `schema`        |
| The server can be asked without submitting | No                     | Yes                    |

Three ideas carry the whole model:

1. **Validity is always known; visibility is earned.** The form validates
   on every edit, so `valid` is current. A field's messages are shown only
   once its _gate_ is open.
2. **A gate only opens onto fresh results.** Validation always finishes
   before a gate opens, so a field never flashes a message left over from
   an earlier state.
3. **The server's verdict is final, and never blocks asking again.** The
   browser's rules are a convenience. What the server said stays until the
   server is asked again or the complaint is plainly out of date, and it
   never stops the user from resubmitting.

## API

The model has no API of its own. It is driven by three callbacks from the
[wiring](wiring.md) and two form events, and read through the
[controller](controller.md#state):

| Input               | Source                                          |
| ------------------- | ----------------------------------------------- |
| Edit                | A control's `onvaluechange` (`oncheckedchange`) |
| Commit              | A control's `onvaluecommit`                     |
| Submit attempt      | The `<form>`'s submit event                     |
| Reset               | The `<form>`'s reset event, or `form.reset()`   |
| Programmatic change | `form.setValue`, `form.setValues`               |

Three props on [`Form`](components/form.md) tune it: `validationDebounce`,
`resetOnSuccess`, `focusOnError`.

## Behavior

### What is validated while editing

| The backend has                                | While the user edits                                                                        | Which forms                            |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------- | -------------------------------------- |
| Rules in the browser                           | Checked at once, scope `"client"`                                                           | Any form with a `schema`               |
| No rules in the browser, but server validation | A request to the server, scope `"full"`, debounced by `validationDebounce` (default 400 ms) | A remote form without a `schema`       |
| Neither                                        | Nothing. The first verdict is the server's answer to a submit.                              | A `createForm` form without a `schema` |

In every case a submission is judged by the server. The browser's rules
are a convenience, never the authority.

### State

| State                 | Scope     | Starts as                           | Meaning                                                             |
| --------------------- | --------- | ----------------------------------- | ------------------------------------------------------------------- |
| Issues                | form      | whatever the backend holds at mount | The backend's current issue set.                                    |
| Touched               | per field | no                                  | The field's gate is open.                                           |
| Submit attempted      | form      | no                                  | Every gate is open.                                                 |
| Server issues present | form      | see [Server issues](#server-issues) | Issues the browser cannot refresh are in the set.                   |
| Submitting            | form      | no                                  | A submission is in flight.                                          |
| Submit error          | form      | none                                | The last submission failed for a reason that is not about the data. |

### What is visible

**Which field an issue belongs to.** The mounted field whose path is the
issue's path. Failing that, the mounted field whose path is the longest
prefix of it, so an issue at `tags.2` belongs to the field wired to
`tags`. An issue that belongs to no mounted field, and an issue with no
path, belongs to the form.

**At a field.** A field's messages are its issues, each passed through
`form.resolveMessage`, if the field is touched or a submit was attempted;
otherwise none.

**For the form.** The form's issues are shown by
[`FormError`](components/form-error.md) once a submit has been attempted,
or if the backend already held issues when the form mounted. Before that,
a rule in the browser that cannot be pinned to a field stays quiet, like
every other.

No issue is ever dropped for want of a place: whatever blocks or rejects a
submit is visible somewhere after the attempt.

### Edit

A control reports a change.

1. The value is stored.
2. On a backend without server validation, the server issues of that field
   are dismissed ([Server issues](#server-issues)).
3. Validation is requested. The first line that applies:
   - The backend has server validation and server issues are present:
     scope `"full"`, after `validationDebounce` without further edits, so
     the server re-judges them.
   - Rules in the browser: scope `"client"`, at once. This is also what a
     form made with `createForm` does while server issues are present: its
     schema keeps running, and the server issues leave by step 2.
   - The backend has server validation: scope `"full"`, after
     `validationDebounce`.
   - Otherwise: none.
4. No gate opens.

A field that is already touched therefore updates its messages as the user
types. A field that is not shows nothing yet.

### Commit

A control reports that its value is settled: blur or Enter for typed
entry, immediately for a chooser or a toggle
([conventions §4](../conventions.md#change-callbacks)).

1. Validation runs as for an edit, but without waiting for the debounce;
   a pending debounced validation is replaced by this one.
2. When that validation has settled, the field becomes touched.

Core's typed controls commit only when the value changed since the last
commit, so tabbing through an empty form opens no gates and shows no
"required" messages.

### Submit attempt

The form's submit event fires: a submit button, Enter in a field, or
`form.submit()`.

1. The attempt is ignored if a submission is already in flight, if the
   form is not [ready](controller.md#ready), or if the gate of the form's
   [`SubmitButton`](components/submit-button.md#the-gate) is closed. The
   controller applies this itself, so it holds for every way an attempt
   can start, including `form.submit()` and a button that is only marked
   `aria-disabled`.
2. The submit error is cleared.
3. Validation runs: scope `"client"` with rules in the browser; else scope
   `"full"` with server validation; else nothing.
4. When it has settled, submit attempted becomes true. Every gate is now
   open.
5. The attempt is **blocked** if [`valid`](controller.md#valid) is false
   after the validation just run, that is, if it found problems the form
   is able to re-check without submitting:
   - with rules in the browser: the backend's `clientValid` is false. The
     backend applies this gate itself and only hands the attempt on when
     it passes ([backend](backend.md#what-every-backend-must-do)); the
     controller reads the same flag to know that the attempt was blocked;
   - with server validation only: the issue set is not empty. The
     controller applies this gate;
   - with neither: never.

   A blocked attempt stops here. Nothing is sent, and server issues from
   an earlier rejection stay where they are. With `focusOnError`, focus
   moves to the first field with a visible message
   ([`Form`](components/form.md#after-a-failed-submit)).

6. Otherwise the backend submits. Server issues from an earlier attempt
   are cleared at this moment, when the submission is actually sent, and
   not before. Submitting is true until it finishes.
7. The outcome:

   | Outcome  | What happens                                                                                                                                                                        |
   | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
   | Success  | Server issues present becomes false. `onsuccess(result)` is called and awaited. Then, with `resetOnSuccess` (default), the form resets.                                             |
   | Rejected | The server's issues are in the issue set. Server issues present becomes true. Gates stay open. With `focusOnError`, focus moves to the first field with a message. Values are kept. |
   | Failure  | The thrown error becomes the submit error and `onfailure(error)` is called. Values and issues are kept. `FormError` shows the general message.                                      |

   An error thrown by `onsuccess` is treated as a failure. Because
   `onsuccess` runs before the reset, the values are still there, as for
   every other failure.

Which answers count as a rejection and which as a failure is the
backend's: for a form made with `createForm`, a rejected `submit` that
[`mapError`](submission.md#submitting) reads as issues is a rejection and
any other is a failure; for a remote form, the framework says which.

Lingering server issues never block an attempt. The browser cannot tell
whether the user has fixed them; submitting is what asks the server again.
Blocking on them would make the form impossible to resubmit.

### Server issues

Issues the server produced cannot be refreshed by the browser's rules. The
backend keeps them in the issue set
([backend](backend.md#server-issues)); the model decides how they leave.

- **Set** when a submission is rejected, and at mount when the backend
  already holds issues before anything has been validated in the browser.
- **Cleared** when the next submission is sent (a blocked attempt sends
  nothing and clears nothing), by a reset, and in between by one of two
  routes, depending on whether the server can be asked without
  submitting:

|                                          | The server can be asked (`remoteForm`)                                                                                                                               | It cannot (`createForm`)                                                                                                                                        |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| While server issues are present, an edit | Validates with scope `"full"`, debounced, so the server re-judges them. A rule only the server knows then updates live as the user changes the fields it depends on. | Dismisses the server issues of the field that changed. The form cannot know whether the new value is acceptable, only that the complaint was about the old one. |
| A server issue on another field          | Stays until the server's answer says otherwise                                                                                                                       | Stays until that field changes                                                                                                                                  |
| A server issue on the form               | Stays until the server's answer says otherwise                                                                                                                       | Stays until the next submission is sent                                                                                                                         |
| Editing returns to browser-only checks   | Once a `"full"` validation comes back with no issues at all                                                                                                          | At once; it never left them                                                                                                                                     |

A change to either end of a range counts as a change to both of its
paths. Dismissing a field's server issues covers every path under the
field's own, so a complaint about one entry of a list (`tags.2`) leaves
when the list changes.

Guidance that goes into the package's documentation, for remote forms: a
rule that depends on server data should be part of the server's schema
where possible, so a validation request can re-judge it. Issues raised by
the handler itself are only re-judged by submitting.

### Reset

The form's reset event (a [`ResetButton`](components/reset-button.md), a
native reset), `form.reset()`, or a successful submission with
`resetOnSuccess`.

1. Every field returns to its initial value.
2. Touched is cleared for every field; submit attempted becomes false; the
   submit error is cleared; server issues present becomes false.
3. The backend's issue set is cleared.
4. Validation runs once as it would for an edit, so `valid` describes the
   reset values. Nothing is shown, because every gate is closed.

### At mount

- The issue set is read from the backend, and server issues present is set
  from it (see above).
- With rules in the browser, validation runs once with scope `"client"`,
  silently, in the browser only, so `valid` is true only when the starting
  values really are valid. This is the first time the rules run: a
  controller that was created earlier (in a script, or in an event handler
  before its `Form` rendered) has validated nothing until its `Form`
  mounts. It is skipped while server issues are present, to keep them.
- Without rules in the browser nothing is validated until the first edit.
- On a backend whose fields are editable before the form is live (a
  remote form), the controller first adopts what the document already
  holds: every wired field whose value there differs from its initial
  value is stored as an edit, with no gate opened, before the validation
  above runs ([backend](backend.md#what-every-backend-must-do)).

### Programmatic changes

`setValue` and `setValues` behave as an edit: server issues of the changed
paths are dismissed where that applies, validation is requested, no gate
opens.

### Ordering

- Validations are applied in the order they were requested. A slower,
  older result never replaces a newer one.
- A gate waits for the validation that its commit or submit attempt
  started, not for any earlier one.
- A failed validation request (the network is down) opens no gate and
  changes no issue. During a submit attempt it is a failure: it becomes
  the submit error instead of escaping to the page's error boundary.
- A form that unmounts while a validation is in flight ignores the result.

### A submission that outlives its form

A submission can still be in flight when its `Form` unmounts (a dialog
closes, a table row leaves edit mode) or when the controller is reset with
`form.reset()`. The controller may already be serving something else by
the time the answer arrives, so the submission is _detached_ at that
moment:

- `submitting` becomes false at once.
- When the answer arrives, nothing is applied to the controller: no server
  issues are installed, no reset happens, no submit error is set, focus is
  not moved.
- The page still hears about it, through the callbacks of the `Form` that
  started the submission: `onsuccess(result)` for a success, `onfailure`
  for a failure. A rejection, which normally calls neither, calls
  `onfailure` when detached, because there is no longer a form to show its
  issues in: with the value `submit` rejected with for a form made with
  `createForm`, and with an error whose `cause` is the list of issues for
  a remote form.

A container that must not lose a rejection this way keeps the form mounted
until the submission settles; the tables package does that for a row being
saved.

### While submitting

- Further submit attempts are ignored.
- Wired controls are read-only ([wiring](wiring.md#what-the-wiring-supplies));
  they are never disabled. (They are also read-only before a form made
  with `createForm` is live; see
  [submission](submission.md#before-the-form-is-live).) A disabled control loses focus, and on a
  backend that sends the document's form data it would drop out of what is
  sent.
- [`SubmitButton`](components/submit-button.md) is busy;
  [`ResetButton`](components/reset-button.md) is disabled.

## Decisions

- **One model, driven by flags.** The first draft described "client mode"
  and "server mode" for the one backend it had. With two backends the
  same transitions hold; what differs is what a backend is able to do, and
  that is what the flags say.
- **Touched means committed.** v0 opened a field's gate on its first
  input, after validating. v1 opens it on the control's first commit,
  after validating. Every core control reports commits the same way, so
  this needs no knowledge of the control, and a half-typed email address
  is no longer called invalid while it is being typed.
- **Messages update live once a gate is open.** Validation runs on every
  edit regardless of gates, so fixing a visible error clears it as the fix
  is typed.
- **Validate before opening a gate.** Carried over from v0 (the "flash
  rule"). It is the reason gates open in a second step.
- **Debounce only where validation costs a round-trip.** Carried over.
- **Blocked attempts still open every gate.** Carried over: a click on
  Submit that does nothing visible is the worst outcome. v0 found that a
  framework can swallow such attempts before any callback runs, which is
  why `Form` listens to the native event itself.
- **Server issues do not block resubmission.** Carried over; v0 shipped
  the deadlock once and fixed it. It now holds for both backends.
- **Ask the server again where that is possible; dismiss where it is
  not.** Escalating to full validation keeps a server-judged rule live on
  a remote form. An API has no "validate only" call, so there the honest
  options are to keep a complaint about a value that is gone or to drop
  it, and dropping it is what a user expects.
- **A form's own issues wait for a submit attempt.** New. A rule in the
  browser that belongs to no field would otherwise appear on an untouched
  form.
- **An issue with nowhere to go is the form's.** New. A rejection for a
  field that is not on screen must not be a submit that silently does
  nothing.
- **A silent validation at mount with rules in the browser.** New. In v0
  `valid` was true until the first edit, whatever the starting values
  were, so a submit button enabled "when valid" was enabled on an empty
  form.
- **Reset on success by default.** Carried over.
- **`onsuccess` runs before the reset.** If it throws, the submission
  counts as failed and the user's values must still be there. It also
  means `onsuccess` can read what was sent.
- **Server issues are cleared when a submission is sent, not when one is
  attempted.** An attempt the browser's rules block has asked the server
  nothing, so the server's earlier complaints are still the latest word.
- **A detached submission reports to the page and leaves the controller
  alone.** The controller may be editing another record by then; applying
  a late answer to it would show one record's errors on another.
- **A failed submission keeps the values.** Carried over.

## Acceptance checklist

Every item is tested against a controller from `createForm` and one from
`remoteForm`, except where it names one.

- [x] An untouched field shows no message while it is being edited.
- [ ] A commit opens the field's gate only after the validation it
      started has settled; no stale message is ever rendered (tested with
      gated validation).
      _Tested where the validation is a request, on a remote form. A gated schema on `createForm` is not._
- [x] After a commit, messages update on every edit: immediately with
      rules in the browser, after the debounce with server validation
      only.
- [ ] Tabbing through unchanged fields opens no gates.
      _Rests on core's controls, which commit nothing that did not change. Tested per control in phase 2._
- [ ] A chooser or checkbox opens its gate on the first change.
      _Phase 2._
- [x] A submit attempt opens every gate, including when it is blocked.
- [x] With rules in the browser: blocked by their issues only; a lingering
      server issue does not block (the resubmission-deadlock regression
      test).
- [x] Remote form without a schema: validates fully before the gates open
      and is blocked by any issue.
- [x] `createForm` without a schema: an attempt always reaches `submit`.
- [x] Rejected: server issues shown at their fields, values kept, focus on
      the first of them.
- [ ] An issue for a path with no mounted field, an issue inside a list
      field's value, and an issue with no path are each visible after the
      attempt, at the field or in `FormError` as specified.
      _In `formErrors` and by the owner of a path: tested. At a list control and in `FormError`: phases 2 and 3._
- [x] A form issue from the browser's rules is not shown before a submit
      attempt.
- [x] Remote form: while server issues are present, edits trigger
      debounced full validation; a clean result restores browser-only
      checks.
- [x] `createForm`: changing a field removes that field's server issues,
      including ones at a path under it, and leaves the others; the schema
      keeps running on every edit while server issues are present; a
      form-level server issue stays until the next submission is sent.
- [x] An attempt blocked by the browser's rules leaves earlier server
      issues in place; they are cleared when a submission is sent.
- [x] Server issues present is detected at mount from issues the backend
      already holds.
- [ ] Failure: submit error set, `onfailure` called, general message shown,
      values kept; a failed validation request during a submit is handled
      the same way and does not reach the page's error boundary.
      _Tested, a failed validation request included, apart from the message, which is `FormError`'s._
- [x] Success: `onsuccess` with the result, then the reset (unless turned
      off); an error thrown by `onsuccess` is a failure and the values are
      kept.
- [x] Reset clears gates, the submit error and server issues, and
      revalidates silently.
- [x] With rules in the browser, validation runs once at mount without
      showing anything, and not on the server.
- [x] Remote form: text typed into a field before the form is live is in
      `form.values` and counts toward `dirty` once it is live, with no
      message shown.
- [x] An older validation result never overwrites a newer one.
- [x] A second submit attempt during a submission is ignored, and so is
      any attempt while the form is not ready or the submit button's gate
      is closed, including `form.submit()`.
- [x] A submission that settles after its `Form` unmounted, or after
      `form.reset()`, changes nothing on the controller; `onsuccess` or
      `onfailure` is still called, and a rejection is reported through
      `onfailure`.
- [x] Unmounting mid-validation produces no error.

## Open questions

| #    | Question                                                                                          | Leaning                                                                                                 |
| ---- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| FO10 | Should a field also become touched on its first edit when the rules run in the browser, as in v0? | No. One rule for every form and every control. Revisit if forms feel slow to respond in the playground. |
| FO11 | Should the debounce also apply to commits when validation is a request to the server?             | No. A commit is one discrete event; waiting makes the message arrive after the user has moved on.       |
