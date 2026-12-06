import type { FormCore } from "./core.svelte.js";
import type { FormConnection } from "./types.js";
import type { WiredField } from "./wired-field.svelte.js";

type Callbacks<Result> = Pick<FormConnection<Result>, "onsuccess" | "onfailure">;

function inDocumentOrder(first: HTMLElement, second: HTMLElement): number {
  const order = first.compareDocumentPosition(second);
  return (order & Node.DOCUMENT_POSITION_FOLLOWING) === 0 ? 1 : -1;
}

function elementOf(field: WiredField): HTMLElement | null {
  return field.element;
}

/** Moves focus to the first field in the page that shows a message. */
export function focusFirstProblem<Values, Result>(core: FormCore<Values, Result>): void {
  if (core.connection?.().focusOnError === false) return;
  const showing = [...core.fields.values()].filter(
    (field) => core.messages([field], field).length > 0,
  );
  const elements = new Set(
    showing.map((field) => elementOf(field)).filter((entry) => entry !== null),
  );
  // The target of a control passes focus on to where the control's own `focus()` would put it.
  [...elements].toSorted(inDocumentOrder).at(0)?.focus();
}

async function failed<Values, Result>(
  core: FormCore<Values, Result>,
  epoch: number,
  error: unknown,
  onfailure: Callbacks<Result>["onfailure"],
): Promise<void> {
  if (epoch === core.epoch) {
    core.submitError = error;
    core.submitting = false;
  }
  await onfailure?.(error);
}

// Steps 2 to 5 of a submit attempt: validate, open every gate, and say whether it may be sent.
async function check<Values, Result>(core: FormCore<Values, Result>): Promise<boolean> {
  const { epoch } = core;
  core.checking = true;
  core.submitError = undefined;
  try {
    if (!(await core.validator.whole())) return false;
    core.submitAttempted = true;
    if (core.valid) return true;
    focusFirstProblem(core);
    return false;
  } catch (error) {
    // The validation itself failed, the network for one. That is a failed submission.
    await failed(core, epoch, error, core.connection?.().onfailure);
    return false;
  } finally {
    core.checking = false;
  }
}

/**
 * The form's submit event. An attempt that is ignored is cancelled, and reaches neither the
 * backend nor a framework behind it.
 */
export function attempt<Values, Result>(core: FormCore<Values, Result>, event: Event): void {
  if (core.checking || core.submitting || !core.gateOpen()) {
    event.preventDefault();
    event.stopImmediatePropagation();
    return;
  }
  core.attempt = check(core);
}

async function succeeded<Values, Result>(
  core: FormCore<Values, Result>,
  epoch: number,
  result: Result | undefined,
  from: FormConnection<Result> | undefined,
): Promise<void> {
  if (epoch === core.epoch) core.serverIssues = false;
  try {
    // Before the reset: the values that were sent can still be read, and stay if this throws.
    await from?.onsuccess?.(result);
  } catch (error) {
    await failed(core, epoch, error, from?.onfailure);
    return;
  }
  if (epoch !== core.epoch) return;
  core.submitting = false;
  if (from?.resetOnSuccess !== false) core.reset();
}

async function submit<Values, Result>(core: FormCore<Values, Result>): Promise<void> {
  const { epoch } = core;
  // The form that started the submission hears how it ended, also when it is gone by then.
  const from = core.connection?.();
  core.submitting = true;
  try {
    const outcome = await core.backend.submit(core.snapshot());
    if (outcome.status === "success") {
      await succeeded(core, epoch, outcome.result, from);
      return;
    }
    if (epoch !== core.epoch) {
      // No form is left to show the issues in.
      await from?.onfailure?.(outcome.cause);
      return;
    }
    core.serverIssues = true;
    core.submitting = false;
    focusFirstProblem(core);
  } catch (error) {
    await failed(core, epoch, error, from?.onfailure);
  }
}

/** What a backend calls for an attempt it is ready to send. */
export async function send<Values, Result>(core: FormCore<Values, Result>): Promise<void> {
  if (core.sending) return;
  core.sending = true;
  try {
    const passed = await (core.attempt ?? check(core));
    core.attempt = null;
    if (passed) await submit(core);
  } finally {
    core.sending = false;
  }
}
