import { part, parts, stage, type Surroundings } from "../testing/stage.fixture.js";
import NumberInput from "./number-input.svelte";
import type {
  NumberInputChangeDetail,
  NumberInputCommitDetail,
  NumberInputProps,
} from "./types.js";

export type Change = (value: number | null, detail: NumberInputChangeDetail) => void;
export type Commit = (value: number | null, detail: NumberInputCommitDetail) => void;

/**
 * Renders one NumberInput per entry, each labelled "Amount" unless it says otherwise. The
 * locale is `en-US` unless the config of the surroundings names another.
 */
export async function numberInputs(
  instances: Partial<NumberInputProps>[],
  surroundings: Surroundings = {},
): Promise<HTMLElement[]> {
  const props = instances.map((instance) => ({ label: "Amount", ...instance }));
  const config = { locale: "en-US" };
  const { container } = await stage(NumberInput, props, { config, ...surroundings });
  return parts(container, "number-input");
}

/** The visible `<input>` of a rendered NumberInput. */
export function inputOf(root: ParentNode): HTMLInputElement {
  return part(root, "number-input.input") as HTMLInputElement;
}

export function stepperOf(root: ParentNode, direction: "increment" | "decrement"): HTMLElement {
  return part(root, `number-input.${direction}`);
}

/** Both callbacks, writing what they are called with to one list, in order. */
export function recorded(): {
  calls: [string, number | null, string][];
  onvaluechange: Change;
  onvaluecommit: Commit;
} {
  const calls: [string, number | null, string][] = [];
  return {
    calls,
    onvaluechange: (value, { reason }) => {
      calls.push(["change", value, reason]);
    },
    onvaluecommit: (value, { reason }) => {
      calls.push(["commit", value, reason]);
    },
  };
}
