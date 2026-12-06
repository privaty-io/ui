import { describe, it } from "vitest";
import { submitting } from "./contract/rules-submitting.js";
import { validating } from "./contract/rules-validating.js";
import { stage, type CreateBackend, type Rule } from "./contract/subject.js";

/** Every rule of the contract a backend has to keep, in the order they are tested. */
export const contract: readonly Rule[] = [...validating, ...submitting];

/** Puts one rule to a backend made for it: it resolves where the rule holds. */
export async function check(rule: Rule, create: CreateBackend): Promise<void> {
  const subject = stage(create, rule.ruled !== false);
  try {
    await rule.holds(subject);
  } finally {
    subject.close();
  }
}

/**
 * The tests every backend has to pass, for one of your own. Call it in a test file that runs
 * in a browser (Vitest's browser mode): each test renders the backend's form and submits it as
 * a page does.
 *
 * `create` makes a backend over the rules and the server it is handed: `world.rules` is a
 * Standard Schema, or `undefined` for a backend without rules in the browser, and
 * `world.server(values, validateOnly)` answers with a result or with issues, or rejects.
 */
export function testFormBackend(create: CreateBackend): void {
  describe("the contract of a form backend", () => {
    it.for(contract.map((rule) => [rule.name, rule] as const))("%s", async ([, rule]) => {
      await check(rule, create);
    });
  });
}
