import { hostPage, type HostPage } from "../controller/host.fixture.js";
import { remoteForm } from "../sveltekit.js";
import { fakeRemote, type Answer, type Server } from "./remote.fixture.js";
import type { RemoteFormOptions } from "./types.js";

// A type, as a schema infers one: an interface is no input of a remote form to SvelteKit.
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type PersonInput = { name: string; email: string };

export const ada: PersonInput = { name: "Ada", email: "ada@example.com" };

/** What a server answers that refuses these fields. */
export function refused(fields: Record<string, string>): Answer {
  return { issues: Object.entries(fields).map(([path, message]) => ({ path: [path], message })) };
}

/** A page with a form on a fake remote form, whose server is `server`. */
export async function remotePage(
  server: Server,
  options: RemoteFormOptions<PersonInput> = {},
  connection: HostPage["connection"] = {},
) {
  const { remote, form } = fakeRemote<PersonInput, string>(server);
  const controller = remoteForm(form, options);
  const page = await hostPage({
    form: controller,
    connection: { validationDebounce: 20, ...connection },
  });
  return { ...page, remote, remoteForm: form, form: controller };
}
