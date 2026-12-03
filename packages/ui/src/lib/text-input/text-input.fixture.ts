import { part, parts, stage, type Surroundings } from "../testing/stage.fixture.js";
import TextInput from "./text-input.svelte";
import type { TextInputProps } from "./types.js";

/** Renders one TextInput per entry, each labelled "Name" unless it says otherwise. */
export async function textInputs(
  instances: Partial<TextInputProps>[],
  surroundings?: Surroundings,
): Promise<HTMLElement[]> {
  const props = instances.map((instance) => ({ label: "Name", ...instance }));
  const { container } = await stage(TextInput, props, surroundings);
  return parts(container, "text-input");
}

/** The `<input>` of a rendered TextInput. */
export function inputOf(root: ParentNode): HTMLInputElement {
  return part(root, "text-input.input") as HTMLInputElement;
}
