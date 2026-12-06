import { DEV } from "esm-env";
import { untrack } from "svelte";
import type { Attachment } from "svelte/attachments";
import type { HTMLFormAttributes } from "svelte/elements";
import { on } from "svelte/events";
import { createAttachmentKey } from "svelte/attachments";
import { carry } from "../backend/attributes.js";
import type { FormSettings } from "../backend/types.js";
import type { FormCore } from "./core.svelte.js";
import { attempt, send } from "./submitting.js";
import type { FormConnection } from "./types.js";
import { readAt, sameValue } from "./values.js";

function ignore(): void {
  // A validation nobody waits for that failed.
}

// The browser resets a form after the last listener has run, unless one of them cancelled the
// reset. A reset from script is over by the next microtask; one the user started is not.
function afterReset(event: Event, apply: () => void): void {
  const settle = (): void => {
    if (!event.defaultPrevented) apply();
  };
  queueMicrotask(() => {
    if (event.eventPhase === Event.NONE) settle();
    else setTimeout(settle);
  });
}

// What was typed before the script had loaded, on a backend whose fields were open by then.
function adopt<Values, Result>(core: FormCore<Values, Result>, element: HTMLFormElement): void {
  const held = core.backend.readInput?.(element) ?? {};
  for (const [path, value] of Object.entries(held)) {
    if (!sameValue(value, readAt(core.store, path))) core.write(path, value);
  }
}

function leave<Values, Result>(core: FormCore<Values, Result>): void {
  core.epoch += 1;
  core.validator.cancel();
  if (core.submitting) {
    // The answer finds no form: the backend installs nothing when it comes.
    core.submitting = false;
    core.backend.reset();
  }
  core.element = null;
  core.live = false;
  core.connection = null;
}

function mount<Values, Result>(
  core: FormCore<Values, Result>,
  element: HTMLFormElement,
): () => void {
  if (DEV && core.element !== null) {
    console.warn("Form: one controller is rendered by two forms. It follows the second.");
  }
  core.element = element;
  core.live = true;
  const stops = [
    // Capturing: an attempt that is ignored never reaches the backend's own listener.
    on(
      element,
      "submit",
      (event) => {
        attempt(core, event);
      },
      { capture: true },
    ),
    on(element, "reset", (event) => {
      if (core.resetting) return;
      afterReset(event, () => {
        core.restore();
      });
    }),
  ];
  const held = core.backend.issues().length > 0;
  core.held = held;
  core.serverIssues = held;
  adopt(core, element);
  // The first time the rules run. Not while the server has complaints, which they would keep.
  if (core.backend.clientValidation && !held) core.validator.run("client").catch(ignore);
  return () => {
    for (const stop of stops) stop();
    leave(core);
  };
}

function settingsOf<Result>(connection: () => FormConnection<Result>): FormSettings {
  return {
    resolveMessage: (issue) => connection().settings.resolveMessage(issue),
    mapError: (error) => connection().settings.mapError(error),
  };
}

/**
 * The attributes of the `<form>` that renders a controller: the backend's, the controller's id,
 * and the attachment by which the form goes live. `Form` spreads them onto its element.
 */
export function formAttributes<Values, Result>(
  core: FormCore<Values, Result>,
  connection: () => FormConnection<Result>,
): HTMLFormAttributes {
  core.connection = connection;
  core.backend.connect?.(settingsOf(connection));
  const live: Attachment<HTMLFormElement> = (element) => untrack(() => mount(core, element));
  const own: HTMLFormAttributes = {
    id: core.id,
    method: "post",
    novalidate: true,
    [createAttachmentKey()]: live,
  };
  const backend = core.backend.formAttributes({ onsubmit: () => send(core) });
  return carry(carry<HTMLFormAttributes>({}, backend), own);
}
