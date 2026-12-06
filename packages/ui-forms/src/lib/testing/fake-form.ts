import type { FormIssue, FormValidationScope } from "../backend/types.js";
import { FormController } from "../controller/controller.js";
import { coreOf } from "../controller/internals.js";
import { MemoryBackend, type FakeAnswer } from "./memory-backend.svelte.js";

type Later<Answer> = Answer | Promise<Answer>;

export type { FakeAnswer } from "./memory-backend.svelte.js";

export interface FakeFormOptions<Values, Result = unknown> {
  initialValues?: Partial<Values>;
  /** The id of the form's element. Default `"fake-form"`: two fakes in one page need one each. */
  id?: string;
  /**
   * Which backend to behave like. `"function"` (the default): the one of `createForm`, which is
   * handed the values. `"sveltekit"`: the one of `remoteForm`, which sends what the form's
   * controls hold, has a server to ask while the user edits, and is ready before its page is.
   */
  like?: "function" | "sveltekit";
  /** Whether rules run in the browser. Default `true`. */
  clientValidation?: boolean;
  /**
   * What a validation finds. For `"client"`, the issues of the browser's rules. For `"full"`,
   * asked only once those pass and only of a fake that is like `"sveltekit"`: the server's.
   */
  onvalidate?: (scope: FormValidationScope, values: Partial<Values>) => Later<readonly FormIssue[]>;
  /**
   * What the server makes of a submission. Whatever it returns is the result, apart from an
   * object with a list of `issues` that is not empty, which refuses the data. Throw to fail.
   */
  onsubmit?: (values: Partial<Values>) => Later<FakeAnswer<Result>>;
  /** Holds every validation until `releaseValidation()` is called for it. */
  holdValidation?: boolean;
}

export interface FakeForm<Values, Result = unknown> {
  /** Hand it to `Form` and wire controls with it, as in an application. */
  form: FormController<Values, Result>;
  /** The scope of every validation that was asked for, in order. */
  validations: readonly FormValidationScope[];
  /** What each submission sent, in order. */
  submissions: readonly Partial<Values>[];
  /** Lets the oldest validation that is held finish. */
  releaseValidation(): void;
  /** Installs issues as a server's, and shows them as a form shows what a server answered. */
  setServerIssues(issues: readonly FormIssue[]): void;
}

/**
 * A real controller without a server: a test decides what one would have said. Render it with
 * `Form` and core's controls, and drive it through the page.
 *
 * A form made with `createForm` needs no fake where a stub for `submit` will do. This one holds
 * a validation open, behaves like a remote form, and takes a server's issues directly.
 */
export function fakeForm<Values = Record<string, unknown>, Result = unknown>(
  options: FakeFormOptions<Values, Result> = {},
): FakeForm<Values, Result> {
  const backend = new MemoryBackend<Values, Result>({
    like: options.like ?? "function",
    clientValidation: options.clientValidation ?? true,
    hold: options.holdValidation ?? false,
    onvalidate: options.onvalidate,
    onsubmit: options.onsubmit,
  });
  const form = new FormController<Values, Result>(backend, {
    initialValues: options.initialValues,
    id: options.id ?? "fake-form",
  });
  return {
    form,
    validations: backend.validations,
    submissions: backend.submissions,
    releaseValidation: () => {
      backend.release();
    },
    setServerIssues: (issues) => {
      backend.serverIssues = issues;
      const core = coreOf(form);
      core.serverIssues = issues.length > 0;
      // A form that is live shows them as it shows what it held when it went live. One that is
      // not yet takes what its backend holds for that by itself.
      if (core.live && issues.length > 0) core.held = true;
    },
  };
}
