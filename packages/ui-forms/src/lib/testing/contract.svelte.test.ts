import { describe } from "vitest";
import { memory, viaFunction } from "./contract.fixture.js";
import { testFormBackend } from "./contract.js";

// The one set of tests every backend passes. The backend of a remote form passes it in
// `sveltekit/contract.svelte.test.ts`.

describe("the backend of createForm", () => {
  testFormBackend(viaFunction);
});

describe.for(["function", "sveltekit"] as const)("the backend of a fake form like %s", (like) => {
  testFormBackend(memory(like));
});
