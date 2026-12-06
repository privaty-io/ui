import type { FormValidationScope } from "../backend/types.js";
import type { FormCore } from "./core.svelte.js";

interface Plan {
  scope: FormValidationScope;
  /** A request to the server waits until the user pauses. */
  waits: boolean;
}

interface Running {
  writes: number;
  scope: FormValidationScope;
  done: Promise<void>;
}

function ignore(): void {
  // A validation nobody waits for that failed: no gate opens and no issue changes.
}

/** When a form validates. What comes of it is the backend's to keep. */
export class Validator<Values, Result> {
  readonly #core: FormCore<Values, Result>;
  #timer: ReturnType<typeof setTimeout> | undefined;
  #running: Running | null = null;

  constructor(core: FormCore<Values, Result>) {
    this.#core = core;
  }

  // What an edit is validated with. While the server has complaints and can be asked again, it
  // is asked: the browser's rules cannot take a complaint of the server's back.
  #plan(): Plan | null {
    const { backend, serverIssues } = this.#core;
    if (backend.serverValidation && serverIssues) return { scope: "full", waits: true };
    if (backend.clientValidation) return { scope: "client", waits: false };
    return backend.serverValidation ? { scope: "full", waits: true } : null;
  }

  // An edit and its commit, or a commit and the submit that follows it, ask for the same thing
  // in one go: they share the validation that is on its way.
  #once(scope: FormValidationScope): Promise<void> {
    const core = this.#core;
    const running = this.#running;
    if (running?.writes === core.writes && running.scope === scope) return running.done;
    const entry = {
      writes: core.writes,
      scope,
      done: core.backend.validate(scope, core.snapshot()),
    };
    this.#running = entry;
    const clear = (): void => {
      if (this.#running === entry) this.#running = null;
    };
    entry.done.then(clear, clear);
    return entry.done;
  }

  /**
   * Validates now. `false`: the form was reset or left the page meanwhile, and what came of it
   * is nobody's. Rejects when the validation itself failed.
   */
  async run(scope: FormValidationScope): Promise<boolean> {
    const core = this.#core;
    const { epoch } = core;
    await this.#once(scope);
    if (epoch !== core.epoch) return false;
    if (scope === "full" && core.backend.issues().length === 0) core.serverIssues = false;
    return true;
  }

  /** After an edit. Nothing is validated before the form is live. */
  edited(): void {
    this.cancel();
    const plan = this.#plan();
    if (plan === null || !this.#core.live) return;
    const start = (): void => {
      this.run(plan.scope).catch(ignore);
    };
    if (plan.waits) this.#timer = setTimeout(start, this.#core.debounce);
    else start();
  }

  /** For a commit: the validation of an edit, without the wait. Whether the gate may open. */
  async settled(): Promise<boolean> {
    this.cancel();
    const plan = this.#plan();
    if (plan === null || !this.#core.live) return true;
    try {
      return await this.run(plan.scope);
    } catch {
      return false;
    }
  }

  /** For a submit attempt and for `validate()`: everything the form can check without sending. */
  whole(): Promise<boolean> {
    this.cancel();
    const { backend } = this.#core;
    if (backend.clientValidation) return this.run("client");
    return backend.serverValidation ? this.run("full") : Promise.resolve(true);
  }

  cancel(): void {
    clearTimeout(this.#timer);
    this.#timer = undefined;
  }
}
