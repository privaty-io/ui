import { vi } from "vitest";
import { part, parts, stage, type Surroundings } from "../testing/stage.fixture.js";
import Textarea from "./textarea.svelte";
import type { TextareaProps } from "./types.js";

/** Renders one Textarea per entry, each labelled "Notes" unless it says otherwise. */
export async function textareas(
  instances: Partial<TextareaProps>[],
  surroundings?: Surroundings,
): Promise<HTMLElement[]> {
  const props = instances.map((instance) => ({ label: "Notes", ...instance }));
  const { container } = await stage(Textarea, props, surroundings);
  return parts(container, "textarea");
}

/** The `<textarea>` of a rendered Textarea. */
export function inputOf(root: ParentNode): HTMLTextAreaElement {
  return part(root, "textarea.input") as HTMLTextAreaElement;
}

/** The two ways a text area grows: sized by the browser in CSS, or by script where it cannot. */
export const growths = ["css", "script"] as const;

/**
 * Makes the components rendered from here on grow the way a browser without `field-sizing`
 * makes them. Undone by `vi.restoreAllMocks()`.
 */
export function growBy(growth: (typeof growths)[number]): void {
  if (growth === "css") return;
  const supports = CSS.supports.bind(CSS);
  vi.spyOn(CSS, "supports").mockImplementation((property: string, value?: string) => {
    if (property === "field-sizing") return false;
    return value === undefined ? supports(property) : supports(property, value);
  });
}
