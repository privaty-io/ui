import { flushSync, mount, unmount } from "svelte";
import type { FormBackend, FormSubmitOutcome } from "../../backend/types.js";
import ContractForm from "./contract-form.svelte";
import { World, type ContractValues, type FormBackendWorld } from "./world.js";

/** A backend as the contract tests take one: over their values, with a text for its result. */
export type ContractBackend = FormBackend<ContractValues, string | undefined>;

/** Makes the backend under test, over the rules and the server it is handed. */
export type CreateBackend = (world: FormBackendWorld) => ContractBackend;

/** How a submission ended: with an outcome, or with what the backend threw. */
export type Sent = { outcome: FormSubmitOutcome<string | undefined> } | { thrown: unknown };

/** What the form of every contract test holds. */
export const filled: ContractValues = {
  name: "Ada",
  seats: 3,
  news: true,
  tags: ["a", "b"],
  ids: [4, 5],
  lines: [{ sku: "x" }, { sku: "y" }],
};

export interface Subject {
  backend: ContractBackend;
  world: World;
  /** The form the backend's attributes were rendered on. */
  element: HTMLFormElement;
  /** Submits the form as a page does, and says how the backend answered. */
  send: () => Promise<Sent>;
  close: () => void;
}

/** One rule of the contract. It throws where the backend does not keep to it. */
export interface Rule {
  name: string;
  /** `false`: the backend is made without rules for the browser. */
  ruled?: false;
  holds: (subject: Subject) => void | Promise<void>;
}

function nobody(): void {
  // Nothing was sent yet.
}

/** A moment, for what a backend does a tick or two after it was told. */
export function pause(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 10);
  });
}

/** A backend in a page of its own, in front of a world a rule steers. */
export function stage(create: CreateBackend, ruled: boolean): Subject {
  const world = new World(ruled);
  const backend = create(world);
  let settle: (sent: Sent) => void = nobody;
  const onsubmit = async (): Promise<void> => {
    try {
      settle({ outcome: await backend.submit(filled) });
    } catch (thrown) {
      settle({ thrown });
    }
  };
  const target = document.createElement("div");
  document.body.append(target);
  const page = mount(ContractForm, { target, props: { backend, values: filled, onsubmit } });
  flushSync();
  const element = target.querySelector("form");
  if (element === null) throw new Error("The form of the contract tests did not render.");
  const send = (): Promise<Sent> =>
    new Promise((resolve, reject) => {
      const late = setTimeout(() => {
        reject(new Error("The form's submit did not reach `onsubmit` of the backend's hooks."));
      }, 2000);
      settle = (sent) => {
        clearTimeout(late);
        resolve(sent);
      };
      element.requestSubmit();
    });
  const close = (): void => {
    void unmount(page);
    target.remove();
  };
  return { backend, world, element, send, close };
}
