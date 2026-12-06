import { describe, expect, it } from "vitest";
import { check, contract } from "./contract.js";
import { flawed, type Flaw } from "./flawed-backend.fixture.js";

// Whether the contract tests find a backend that breaks a rule: one flaw at a time, and the
// rule that has to fail for it. The same backend without a flaw passes them all, in
// `contract.svelte.test.ts`.

const flaws: (readonly [Flaw, string])[] = [
  ["renames", "names a field the same way each time, and no two fields alike"],
  ["gets", "renders a form that posts, and reads its document where a browser could send it alone"],
  ["pretends", "passes without rules of its own, and asks no server it does not have"],
  ["content", "says what its rules found, by dotted path, and whether they passed"],
  ["elsewhere", "judges what a submit sends, each value in its own type"],
  ["untyped", "judges what a submit sends, each value in its own type"],
  ["unordered", "settles validations in the order they were asked for"],
  ["skips", "asks its rules before a server, and a server only where it has one"],
  ["drops", "keeps what the server refused through its own rules, which that never fails"],
  ["mute", "answers a submission the server took with its result, and holds no issue after it"],
  ["throws", "keeps what the server refused, by dotted path, and throws nothing for it"],
  ["blames", "keeps what the server refused, by dotted path, and throws nothing for it"],
  ["swallows", "throws for a submission that failed, and installs nothing for it"],
  ["clings", "lets go of what the server refused as it sends again, before the answer is in"],
  [
    "greedy",
    "takes back what the server refused at a field that changed, where no server can be asked",
  ],
  ["unreset", "lets go of what the server refused at a reset"],
  ["late", "installs nothing of an answer that comes after a reset"],
];

describe("the contract tests", () => {
  it.for(flaws)("fail a backend that %s, by the rule that it %s", async ([flaw, name]) => {
    const rule = contract.find((entry) => entry.name === name);
    if (rule === undefined) throw new Error(`no such rule: ${name}`);
    await expect(check(rule, flawed(flaw))).rejects.toThrow();
  });

  it("have a flaw for every rule, so none of them passes whatever a backend does", () => {
    const failed = new Set(flaws.map(([, name]) => name));
    expect(contract.map((rule) => rule.name).filter((name) => !failed.has(name))).toEqual([]);
  });
});
