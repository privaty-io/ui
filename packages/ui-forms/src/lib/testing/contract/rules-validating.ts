import { expect } from "vitest";
import type { FormIssue, FormValueKind } from "../../backend/types.js";
import { closed, short, sorted, taken, unknown } from "./issues.js";
import { filled, pause, type Rule } from "./subject.js";

// What every backend must do, where it names and validates. Each rule reads the backend's
// flags and holds it to what a backend with those flags does.

const fields: (readonly [string, FormValueKind])[] = [
  ["name", "string"],
  ["seats", "number"],
  ["news", "boolean"],
  ["tags", "string-list"],
  ["ids", "number-list"],
  ["lines.1.sku", "string"],
];

const naming: Rule[] = [
  {
    name: "names a field the same way each time, and no two fields alike",
    holds: ({ backend }) => {
      const names = (): string[] => fields.map(([path, kind]) => backend.fieldName(path, kind));
      const first = names();
      expect(names()).toEqual(first);
      expect(new Set(first).size).toBe(fields.length);
      expect(first.every((name) => name !== "")).toBe(true);
    },
  },
  {
    name: "renders a form that posts, and reads its document where a browser could send it alone",
    holds: ({ backend, element }) => {
      expect(element.method).toBe("post");
      const read = backend.readInput?.(element);
      expect(read !== undefined || !backend.submitsNatively).toBe(true);
      // By path, in the types of the values: a number is no text, and a list is one.
      expect(read ?? filled).toMatchObject({ name: "Ada", seats: 3, news: true, ids: [4, 5] });
    },
  },
];

const judging: Rule[] = [
  {
    name: "passes without rules of its own, and asks no server it does not have",
    ruled: false,
    holds: async ({ backend, world }) => {
      expect(backend.clientValidation).toBe(false);
      await backend.validate("client", filled);
      expect([backend.clientValid, backend.issues()]).toEqual([true, []]);
      await backend.validate("full", filled);
      expect(world.asked.length > 0).toBe(backend.serverValidation);
      expect([backend.clientValid, backend.issues()]).toEqual([true, []]);
    },
  },
  {
    name: "says what its rules found, by dotted path, and whether they passed",
    holds: async ({ backend, world }) => {
      world.verdict = () => [unknown, closed];
      await backend.validate("client", filled);
      const ruled = backend.clientValidation;
      expect(sorted(backend.issues())).toEqual(ruled ? [closed, unknown] : []);
      expect(backend.clientValid).toBe(!ruled);
      world.verdict = () => [];
      await backend.validate("client", filled);
      expect([backend.issues(), backend.clientValid]).toEqual([[], true]);
    },
  },
  {
    name: "judges what a submit sends, each value in its own type",
    holds: async ({ backend, world, send }) => {
      await backend.validate("full", filled);
      const judged = world.judged.at(-1) ?? world.asked.at(-1)?.values;
      await send();
      const sent = world.asked.findLast((request) => !request.validateOnly)?.values;
      expect(sent).toEqual(filled);
      expect(judged ?? sent).toEqual(sent);
    },
  },
];

const ordering: Rule[] = [
  {
    name: "settles validations in the order they were asked for",
    holds: async ({ backend, world }) => {
      // The first is slow and finds something. The second is quick and finds nothing.
      const verdicts = [[short], []];
      const next = (): readonly FormIssue[] => verdicts.shift() ?? [];
      const ruled = backend.clientValidation;
      world.verdict = next;
      world.answer = (_values, validateOnly) => (validateOnly && !ruled ? { issues: next() } : {});
      const gate = world.hold(ruled ? "rules" : "validation");
      const done: string[] = [];
      const scope = ruled ? "client" : "full";
      const first = backend.validate(scope, filled).then(() => done.push("first"));
      const second = backend.validate(scope, filled).then(() => done.push("second"));
      await Promise.race([gate.reached, pause()]);
      await pause();
      gate.release();
      await Promise.all([first, second]);
      expect(done).toEqual(["first", "second"]);
      expect(backend.issues()).toEqual([]);
    },
  },
  {
    name: "asks its rules before a server, and a server only where it has one",
    holds: async ({ backend, world }) => {
      world.verdict = () => [short];
      await backend.validate("full", filled);
      if (backend.clientValidation) {
        expect([backend.issues(), world.asked]).toEqual([[short], []]);
      }
      world.verdict = () => [];
      world.answer = () => ({ issues: [taken] });
      await backend.validate("full", filled);
      expect(backend.issues()).toEqual(backend.serverValidation ? [taken] : []);
      expect(world.asked.some((request) => request.validateOnly)).toBe(backend.serverValidation);
      expect(backend.clientValid).toBe(true);
      // What a server no longer finds, it takes back.
      world.answer = () => ({});
      await backend.validate("full", filled);
      expect(backend.issues()).toEqual([]);
    },
  },
];

export const validating: readonly Rule[] = [...naming, ...judging, ...ordering];
