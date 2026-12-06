// Public module of `@privaty/ui-forms/testing`: a form without a server, and the tests every
// backend has to pass. For tests only. It imports `vitest`, and no code of an application or
// of this library imports it.

export { testFormBackend } from "./testing/contract.js";
export type { ContractBackend, CreateBackend } from "./testing/contract/subject.js";
export type { ContractAnswer, ContractValues, FormBackendWorld } from "./testing/contract/world.js";
export {
  fakeForm,
  type FakeAnswer,
  type FakeForm,
  type FakeFormOptions,
} from "./testing/fake-form.js";
