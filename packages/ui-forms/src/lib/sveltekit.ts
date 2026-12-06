// Public module of `@privaty/ui-forms/sveltekit`: a form on a SvelteKit remote `form` function.
// The main entry imports nothing from SvelteKit, and this one only its types.
import type { RemoteFormInput } from "$app/server";
import { FormController } from "./controller/controller.js";
import { idOfAction } from "./sveltekit/id.js";
import { RemoteBackend } from "./sveltekit/remote-backend.svelte.js";
import type { RemoteFormLike, RemoteFormOptions } from "./sveltekit/types.js";

export type { RemoteFormLike, RemoteFormOptions } from "./sveltekit/types.js";

/**
 * A form on a SvelteKit remote `form` function, or on one of its keyed instances
 * (`form.for(key)`). The framework sends what the document holds, validates on its server and
 * keeps the issues; the controller is the same as that of `createForm`.
 *
 * Every control of the form gets its name from the wiring (`form.field(…)`): the framework
 * refuses a name it did not make.
 */
export function remoteForm<Input extends RemoteFormInput, Output>(
  form: RemoteFormLike<Input, Output>,
  options: RemoteFormOptions<Input> = {},
): FormController<Input, Output | undefined> {
  const backend = new RemoteBackend<Input, Output>(form, options.schema);
  return new FormController<Input, Output | undefined>(backend, {
    initialValues: options.initialValues,
    id: options.id ?? idOfAction(form.action),
  });
}
