import { FunctionBackend } from "../backend/function-backend.svelte.js";
import { check } from "../backend/schema.js";
import type { FormIssue } from "../backend/types.js";
import type { ContractBackend, CreateBackend } from "./contract/subject.js";
import type { ContractValues, FormBackendWorld } from "./contract/world.js";
import { MemoryBackend, type MemoryBackendOptions } from "./memory-backend.svelte.js";

// The package's own backends, each made over the world of the contract tests: what a project
// writes for a backend of its own.

type Options = MemoryBackendOptions<ContractValues, string | undefined>;

/** What a fake is told to answer, so that it says what the world's rules and server say. */
export function memoryOptions(like: Options["like"], world: FormBackendWorld): Options {
  const { rules } = world;
  return {
    like,
    hold: false,
    clientValidation: rules !== undefined,
    onvalidate: async (scope, values) => {
      if (scope === "client") return rules === undefined ? [] : check(rules, values);
      const answer = await world.server(values as ContractValues, true);
      return answer.issues ?? [];
    },
    onsubmit: async (values) => {
      const answer = await world.server(values as ContractValues, false);
      return (answer.issues?.length ?? 0) > 0 ? { issues: answer.issues ?? [] } : answer.result;
    },
  };
}

export function memory(like: Options["like"]): CreateBackend {
  return (world) => new MemoryBackend(memoryOptions(like, world));
}

/** The backend of `createForm`, whose `submit` throws what an API refused. */
export function viaFunction(world: FormBackendWorld): ContractBackend {
  return new FunctionBackend<ContractValues, string | undefined>({
    schema: world.rules,
    submit: async (values) => {
      const answer = await world.server(values, false);
      if ((answer.issues?.length ?? 0) > 0) throw Object.assign(new Error("refused"), answer);
      return answer.result;
    },
    mapError: (error) =>
      error instanceof Error && "issues" in error ? (error.issues as FormIssue[]) : null,
  });
}
