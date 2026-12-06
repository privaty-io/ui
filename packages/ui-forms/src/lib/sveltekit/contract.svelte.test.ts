import { describe } from "vitest";
import { testFormBackend } from "../testing/contract.js";
import type { ContractValues } from "../testing/contract/world.js";
import { RemoteBackend } from "./remote-backend.svelte.js";
import { fakeRemote } from "./remote.fixture.js";

const place = /^\d+$/u;

// The framework has a path in segments, a place in a list as a number.
function segments(path: string | null): (string | number)[] {
  if (path === null) return [];
  return path.split(".").map((segment) => (place.test(segment) ? Number(segment) : segment));
}

describe("the backend of a remote form", () => {
  testFormBackend((world) => {
    const { form } = fakeRemote<ContractValues, string>(async (data, validateOnly) => {
      const answer = await world.server(data as ContractValues, validateOnly);
      const issues = answer.issues?.map(({ path, message }) => ({ path: segments(path), message }));
      return { result: answer.result, issues };
    });
    return new RemoteBackend<ContractValues, string>(form, world.rules);
  });
});
