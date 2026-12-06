import type { HTMLFormAttributes } from "svelte/elements";
import type {
  FormBackendHooks,
  FormSubmitOutcome,
  FormValidationScope,
  FormValueKind,
} from "../backend/types.js";
import { memoryOptions } from "./contract.fixture.js";
import type { CreateBackend } from "./contract/subject.js";
import type { ContractValues, FormBackendWorld } from "./contract/world.js";
import { MemoryBackend } from "./memory-backend.svelte.js";

// A backend that keeps the contract but for one thing. Each flaw is a mistake a backend of
// one's own can make, and the contract tests have to find every one of them.

export type Flaw =
  /** In what it says of itself and of its fields. */
  | "renames"
  | "gets"
  | "pretends"
  /** In how it validates. */
  | "content"
  | "elsewhere"
  | "untyped"
  | "unordered"
  | "skips"
  | "drops"
  /** In what it makes of a submission. */
  | "mute"
  | "throws"
  | "swallows"
  | "blames"
  | "clings"
  | "greedy"
  | "unreset"
  | "late";

type Outcome = FormSubmitOutcome<string | undefined>;

export class FlawedBackend extends MemoryBackend<ContractValues, string | undefined> {
  readonly #flaw: Flaw;
  #named = 0;

  constructor(flaw: Flaw, world: FormBackendWorld) {
    super(memoryOptions("function", world));
    this.#flaw = flaw;
    // It says it has rules where it was given none.
    if (flaw === "pretends") Object.defineProperty(this, "clientValidation", { value: true });
  }

  override fieldName(path: string, kind: FormValueKind): string {
    const name = super.fieldName(path, kind);
    if (this.#flaw !== "renames") return name;
    this.#named += 1;
    return `${name}-${String(this.#named)}`;
  }

  override formAttributes(hooks: FormBackendHooks): HTMLFormAttributes {
    const attributes = super.formAttributes(hooks);
    // A form that gets puts its values into the address of the page.
    return this.#flaw === "gets" ? { ...attributes, method: "get" } : attributes;
  }

  override async validate(scope: FormValidationScope, values: ContractValues): Promise<void> {
    if (this.#flaw === "skips" && scope === "full") return;
    if (this.#flaw === "unordered") {
      // Each validation by itself: whichever is done last has the last word.
      await this.judge(scope, values);
      return;
    }
    const judged = this.#flaw === "elsewhere" ? { ...values, name: "somebody else" } : values;
    await super.validate(scope, judged);
    if (this.#flaw === "drops") this.serverIssues = [];
  }

  override get clientValid(): boolean {
    if (this.#flaw === "content") return true;
    // What the server refused is taken for a failure of the browser's rules.
    return this.#flaw === "blames" ? this.issues().length === 0 : super.clientValid;
  }

  override dismissServerIssues(path: string): void {
    if (this.#flaw === "greedy") this.serverIssues = [];
    else super.dismissServerIssues(path);
  }

  #sending(values: ContractValues): Promise<Outcome> {
    if (this.#flaw === "untyped") {
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the flaw: a number is sent as text
      return super.submit({ ...values, seats: String(values.seats) } as unknown as ContractValues);
    }
    if (this.#flaw !== "clings") return super.submit(values);
    // What the server refused before stays while the next submission is on its way.
    const before = this.serverIssues;
    const sending = super.submit(values);
    this.serverIssues = before;
    return sending;
  }

  override async submit(values: ContractValues): Promise<Outcome> {
    let outcome: Outcome;
    try {
      outcome = await this.#sending(values);
    } catch (error) {
      if (this.#flaw === "swallows") return { status: "rejected", cause: error };
      throw error;
    }
    if (outcome.status === "rejected" && this.#flaw === "throws") throw outcome.cause;
    if (outcome.status === "success" && this.#flaw === "mute") {
      return { status: "success", result: undefined };
    }
    return outcome;
  }

  override reset(): void {
    if (this.#flaw === "unreset") return;
    // It empties its set and goes on waiting for the answer that is on its way.
    if (this.#flaw === "late") this.serverIssues = [];
    else super.reset();
  }
}

export function flawed(flaw: Flaw): CreateBackend {
  return (world) => new FlawedBackend(flaw, world);
}
