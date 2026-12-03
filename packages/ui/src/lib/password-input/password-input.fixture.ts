import { part, parts, stage, type Surroundings } from "../testing/stage.fixture.js";
import PasswordInput from "./password-input.svelte";
import type { PasswordInputProps } from "./types.js";

/** What a test field is to the browser, so that none of them warns for saying nothing. */
export const known = { autocomplete: "current-password" } as const;

/** Renders one PasswordInput per entry, each labelled "Password" unless it says otherwise. */
export async function passwordInputs(
  instances: Partial<PasswordInputProps>[],
  surroundings?: Surroundings,
): Promise<HTMLElement[]> {
  const props = instances.map((instance) => ({ label: "Password", ...known, ...instance }));
  const { container } = await stage(PasswordInput, props, surroundings);
  return parts(container, "password-input");
}

/** The `<input>` of a rendered PasswordInput. */
export function inputOf(root: ParentNode): HTMLInputElement {
  return part(root, "password-input.input") as HTMLInputElement;
}

/** The button that shows and hides the text. Throws when there is none. */
export function revealOf(root: ParentNode): HTMLButtonElement {
  return part(root, "password-input.reveal") as HTMLButtonElement;
}
