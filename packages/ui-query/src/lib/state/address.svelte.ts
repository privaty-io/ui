import type { AnyValidatedQuery, QueryIssue } from "@privaty/query";
import { warn } from "../internal/warn.js";
import { resolve, type Setup } from "./starting.js";
import type { QueryChangeReason, QueryUrlBinding } from "./types.js";

/**
 * What a state and the address bar say to each other. The state starts with what the address
 * holds, writes its text there after a change, and takes what the address says when that is
 * another text than it said before: a step back, a step forward, a link to the same page.
 */
export class Address {
  readonly #setup: Setup;
  readonly #binding: QueryUrlBinding | undefined;
  #issues = $state.raw<readonly QueryIssue[]>([]);
  // The text last read, and what the state wrote that the address has yet to say. A write is
  // on its way for a moment: the address says what it said until then, and an older write may
  // still arrive while a newer one follows it. Neither is a reason to go back.
  #seen = "";
  #sent: string[] = [];

  constructor(setup: Setup, binding: QueryUrlBinding | undefined) {
    this.#setup = setup;
    this.#binding = binding;
  }

  get issues(): readonly QueryIssue[] {
    return this.#issues;
  }

  /** The value a view starts with. Nothing is written for it. */
  first(): AnyValidatedQuery {
    const text = this.#binding?.read();
    this.#seen = text ?? "";
    return this.#taken(text);
  }

  /** The state holds `text` now, by something else than the address. */
  write(text: string, reason: QueryChangeReason): void {
    if (this.#binding === undefined) return;
    this.#issues = [];
    const mine = this.#own(text);
    this.#sent.push(mine);
    this.#binding.write(mine, reason === "correction" ? { replace: true } : undefined);
  }

  /**
   * The address says `text`. Answers with the value to take, and with nothing where it says
   * what it said before, what the state holds, or what the state wrote on its way to that.
   */
  heard(text: string | null | undefined, held: string): AnyValidatedQuery | undefined {
    const said = text ?? "";
    if (said === this.#seen) return undefined;
    this.#seen = said;
    const arrived = this.#sent.lastIndexOf(said);
    this.#sent = arrived === -1 ? [] : this.#sent.slice(arrived + 1);
    if (arrived !== -1 || said === this.#own(held)) return undefined;
    return this.#taken(text);
  }

  // The view a page opens with has a clean address.
  #own(text: string): string {
    return text === this.#setup.startingText ? "" : text;
  }

  // A text from an address is the least trusted input there is, and an old bookmark is no
  // error: what the definition refuses gives the view it would start with.
  #taken(text: string | null | undefined): AnyValidatedQuery {
    const { value, issues } = resolve(this.#setup, text);
    this.#issues = issues;
    if (issues.length > 0) {
      const codes = [...new Set(issues.map((issue) => issue.code))].join(", ");
      warn("QueryState", `the address holds what the definition refuses (${codes}).`);
    }
    return value;
  }
}
