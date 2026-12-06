import { expect } from "vitest";
import { closed, refuse, sorted, taken, unknown } from "./issues.js";
import { filled, pause, type Rule } from "./subject.js";

// What every backend must do with a submission: the server is the judge, a refusal is no
// error, and what it refused leaves when the contract says so.

const answering: Rule[] = [
  {
    name: "answers a submission the server took with its result, and holds no issue after it",
    holds: async ({ backend, world, send }) => {
      world.answer = () => ({ result: "created" });
      expect(await send()).toEqual({ outcome: { status: "success", result: "created" } });
      expect(backend.issues()).toEqual([]);
    },
  },
  {
    name: "keeps what the server refused, by dotted path, and throws nothing for it",
    holds: async ({ backend, world, send }) => {
      world.answer = refuse(taken, unknown, closed);
      expect(await send()).toMatchObject({ outcome: { status: "rejected" } });
      expect(sorted(backend.issues())).toEqual(sorted([taken, unknown, closed]));
      expect(backend.clientValid).toBe(true);
    },
  },
  {
    name: "throws for a submission that failed, and installs nothing for it",
    holds: async ({ backend, world, send }) => {
      world.answer = (_values, validateOnly) => {
        if (validateOnly) return {};
        throw new Error("offline");
      };
      expect("thrown" in (await send())).toBe(true);
      expect(backend.issues()).toEqual([]);
    },
  },
];

const keeping: Rule[] = [
  {
    name: "keeps what the server refused through its own rules, which that never fails",
    holds: async ({ backend, world, send }) => {
      world.answer = refuse(taken);
      await send();
      await backend.validate("client", filled);
      expect(backend.issues()).toEqual(backend.keepsServerIssues ? [taken] : []);
      expect(backend.clientValid).toBe(true);
    },
  },
  {
    name: "takes back what the server refused at a field that changed, where no server can be asked",
    holds: async ({ backend, world, send }) => {
      const list = { path: "tags", message: "Too many" };
      const entry = { path: "tags.2", message: "Not a tag" };
      world.answer = refuse(list, entry, taken);
      await send();
      backend.dismissServerIssues("tags");
      const left = backend.issues().map((issue) => String(issue.path));
      // Where the server can be asked again, it is: nothing leaves by itself.
      const kept = backend.serverValidation ? ["name", "tags", "tags.2"] : ["name"];
      expect(left.toSorted((first, second) => first.localeCompare(second))).toEqual(kept);
    },
  },
];

const letting: Rule[] = [
  {
    name: "lets go of what the server refused as it sends again, before the answer is in",
    holds: async ({ backend, world, send }) => {
      world.answer = refuse(taken);
      await send();
      expect(backend.issues()).toEqual([taken]);
      world.answer = () => ({ result: "saved" });
      const gate = world.hold("submission");
      const second = send();
      await Promise.race([gate.reached, second]);
      expect(backend.issues()).toEqual([]);
      gate.release();
      expect(await second).toMatchObject({ outcome: { status: "success" } });
      expect(backend.issues()).toEqual([]);
    },
  },
  {
    name: "lets go of what the server refused at a reset",
    holds: async ({ backend, world, send }) => {
      world.answer = refuse(taken, closed);
      await send();
      expect(backend.issues()).toHaveLength(2);
      backend.reset();
      expect(backend.issues()).toEqual([]);
      await pause();
      expect(backend.issues()).toEqual([]);
    },
  },
  {
    name: "installs nothing of an answer that comes after a reset",
    holds: async ({ backend, world, send }) => {
      world.answer = refuse(taken);
      const gate = world.hold("submission");
      const sending = send();
      await Promise.race([gate.reached, sending]);
      backend.reset();
      gate.release();
      expect(await sending).toMatchObject({ outcome: { status: "rejected" } });
      expect(backend.issues()).toEqual([]);
      await pause();
      expect(backend.issues()).toEqual([]);
    },
  },
];

export const submitting: readonly Rule[] = [...answering, ...keeping, ...letting];
