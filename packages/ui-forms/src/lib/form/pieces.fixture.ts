import type { PartialUiConfig } from "@privaty/ui";
import { refusal, rules } from "../backend/schema.fixture.js";
import type { FormController } from "../controller/controller.js";
import { createForm } from "../create-form.js";
import type { FormErrorProps } from "../form-error/types.js";
import type { ResetButtonProps } from "../reset-button/types.js";
import type { SubmitButtonProps } from "../submit-button/types.js";
import { fakeRemote } from "../sveltekit/remote.fixture.js";
import { remoteForm } from "../sveltekit.js";
import type { FormMarker, FormProps } from "./types.js";

// A form of two fields with every piece of the package, on either backend, whose server a test
// tells what to answer.

// A type, as a schema infers one: an interface is no input of a remote form to SvelteKit.
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type Member = { id?: number | string; name: string; email: string; born?: string };

export type Backend = "createForm" | "remoteForm";
export const backends: Backend[] = ["createForm", "remoteForm"];

export interface PiecesPage {
  form: FormController<Member>;
  host?: Partial<Omit<FormProps<Member>, "form" | "children">>;
  /** The props of each piece. `false`: the piece is not in the page. */
  submit?: Partial<SubmitButtonProps> | false;
  reset?: Partial<ResetButtonProps> | false;
  error?: Partial<FormErrorProps> | false;
  /** What a `HiddenInput` carries under `id`. Left out: there is none. */
  hidden?: number | string;
  /**
   * The pieces stand after the form's element, with the controller as `form`. `null`: with
   * `form={null}`. `"lost"`: with nothing, as pieces that were written outside any form.
   */
  outside?: boolean | null | "lost";
  /** Whether the field for the email is in the page. */
  shown?: boolean;
  /** A `DateInput` for `born` stands in the form as well. */
  dated?: boolean;
  config?: PartialUiConfig;
}

// A name is required. Nobody cannot be saved, which is a complaint about the form as a whole,
// and neither can a member without an id, which no field shows.
const memberRules = rules<Member>((values) => [
  ...(values.name === "" ? [{ path: "name", message: "name is required" }] : []),
  ...(values.name === "nobody" ? [{ path: null, message: "Nobody cannot be saved." }] : []),
  ...(values.email === "none" ? [{ path: null, message: "No address cannot be saved." }] : []),
  ...(values.id === 0 || values.id === "0" ? [{ path: "id", message: "id is missing" }] : []),
]);

function nothing(): void {
  // Nothing is held yet.
}

/** What the server does with the next submission. Left empty, it saves. */
export interface Next {
  /** Refuses these paths. The path `""` is the form's own, and one without a control is nobody's. */
  refuse?: Record<string, string>;
  /** Fails, with this. */
  fail?: Error;
}

interface Options {
  initial?: Partial<Member>;
  /** Rules for the browser: a name is required. */
  ruled?: boolean;
  /** On a remote form: what the server said of the form before this page was rendered. */
  came?: string;
}

/** A form of either backend that holds each submission until it is released. */
export function staged(backend: Backend, options: Options = {}) {
  const sent: Partial<Member>[] = [];
  const next: Next = {};
  let free = nothing;
  const held = (): Promise<void> =>
    new Promise((resolve) => {
      free = resolve;
    });
  const release = (): void => {
    free();
  };
  const schema = options.ruled === true ? memberRules : undefined;
  if (backend === "createForm") {
    const form = createForm<Member, string>({
      initialValues: { name: "", email: "", ...options.initial },
      schema,
      submit: async (values) => {
        sent.push(values);
        await held();
        if (next.fail) throw next.fail;
        if (next.refuse) throw Object.assign(new Error("refused"), { body: refusal(next.refuse) });
        return "saved";
      },
    });
    return { form, sent, next, release };
  }
  const { form: instance, remote } = fakeRemote<Member, string>(async (data, validateOnly) => {
    if (validateOnly) return {};
    sent.push(data);
    await held();
    if (next.fail) throw next.fail;
    const refused = Object.entries(next.refuse ?? {});
    if (refused.length === 0) return { result: "saved" };
    return {
      issues: refused.map(([path, message]) => ({ path: path === "" ? [] : [path], message })),
    };
  });
  // What the framework holds when the page loads: a submission without script came back refused.
  if (options.came !== undefined)
    remote.issues = [{ name: "", path: [], message: options.came, server: true }];
  const form = remoteForm(instance, { schema, initialValues: options.initial });
  return { form, sent, next, release };
}

export interface MarkersPage {
  form: FormController<Member>;
  marker?: FormMarker;
  /** Which of the form's fields are required, in order. */
  required: boolean[];
}
