import type { StandardSchemaV1 } from "@standard-schema/spec";
import type { FormIssue } from "../../backend/types.js";

/**
 * The values the contract tests send: a field of each kind, and one inside a list. A `type`,
 * because SvelteKit takes no interface for the input of a remote form.
 */
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
export type ContractValues = {
  name: string;
  seats: number;
  news: boolean;
  tags: string[];
  ids: number[];
  lines: { sku: string }[];
};

/** What the server of the contract tests says: a result, or the issues it refuses the data for. */
export interface ContractAnswer {
  result?: string;
  issues?: readonly FormIssue[];
}

/**
 * What a backend under test is put in front of. The tests decide what the rules find and what
 * the server answers, and see what reached each.
 */
export interface FormBackendWorld {
  /** The rules for the browser. `undefined`: the backend is to be made without any. */
  readonly rules: StandardSchemaV1<ContractValues, unknown> | undefined;
  /**
   * The server. With `validateOnly` it judges the data and keeps nothing. It answers with a
   * result or with issues, and rejects when the submission fails.
   */
  server(values: ContractValues, validateOnly: boolean): Promise<ContractAnswer>;
}

type Held = "rules" | "validation" | "submission";

interface Wait {
  arrive: () => void;
  passed: Promise<void>;
}

/** What a test holds a call with: it knows when the call has come, and lets it go on. */
export interface Gate {
  reached: Promise<void>;
  release: () => void;
}

const place = /^\d+$/u;

function toSchemaIssue({ path, message }: FormIssue): StandardSchemaV1.Issue {
  if (path === null) return { message };
  const segments = path
    .split(".")
    .map((segment) => (place.test(segment) ? Number(segment) : segment));
  return { message, path: segments };
}

function idle(): void {
  // Replaced by the resolver of its promise before anything can call it.
}

function saved(): ContractAnswer {
  return { result: "saved" };
}

function nothing(): readonly FormIssue[] {
  return [];
}

/** The world of one contract test. */
export class World implements FormBackendWorld {
  readonly rules: StandardSchemaV1<ContractValues, unknown> | undefined;
  /** What the rules were given to judge, and what reached the server. */
  readonly judged: ContractValues[] = [];
  readonly asked: { values: ContractValues; validateOnly: boolean }[] = [];
  /** What the rules find and what the server answers. Each is asked as the call comes in. */
  verdict: (values: ContractValues) => readonly FormIssue[] = nothing;
  answer: (values: ContractValues, validateOnly: boolean) => ContractAnswer = saved;
  readonly #waits = new Map<Held, Wait>();

  constructor(ruled: boolean) {
    this.rules = ruled ? this.#schema() : undefined;
  }

  #schema(): StandardSchemaV1<ContractValues, unknown> {
    const validate = async (value: unknown): Promise<StandardSchemaV1.Result<unknown>> => {
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- a backend hands its rules the form's values
      const values = value as ContractValues;
      this.judged.push(values);
      const found = this.verdict(values);
      await this.#pass("rules");
      return found.length === 0
        ? { value }
        : { issues: found.map((issue) => toSchemaIssue(issue)) };
    };
    return { "~standard": { version: 1, vendor: "privaty-ui-forms", validate } };
  }

  async server(values: ContractValues, validateOnly: boolean): Promise<ContractAnswer> {
    this.asked.push({ values, validateOnly });
    const { answer } = this;
    await this.#pass(validateOnly ? "validation" : "submission");
    return answer(values, validateOnly);
  }

  /** Holds the next call of this kind until it is released. */
  hold(what: Held): Gate {
    let arrive = idle;
    let release = idle;
    const reached = new Promise<void>((resolve) => {
      arrive = resolve;
    });
    const passed = new Promise<void>((resolve) => {
      release = resolve;
    });
    this.#waits.set(what, { arrive, passed });
    return { reached, release };
  }

  async #pass(what: Held): Promise<void> {
    const wait = this.#waits.get(what);
    if (wait === undefined) return;
    this.#waits.delete(what);
    wait.arrive();
    await wait.passed;
  }
}
