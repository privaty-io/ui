import { part, parts, stage, type Surroundings } from "../testing/stage.fixture.js";
import SearchInput from "./search-input.svelte";
import type { SearchInputProps } from "./types.js";

/** Renders one SearchInput per entry, each labelled "Search" unless it says otherwise. */
export async function searchInputs(
  instances: Partial<SearchInputProps>[],
  surroundings?: Surroundings,
): Promise<HTMLElement[]> {
  const props = instances.map((instance) => ({ label: "Search", ...instance }));
  const { container } = await stage(SearchInput, props, surroundings);
  return parts(container, "search-input");
}

/** The `<input>` of a rendered SearchInput. */
export function inputOf(root: ParentNode): HTMLInputElement {
  return part(root, "search-input.input") as HTMLInputElement;
}

export function clearOf(root: ParentNode): HTMLElement | null {
  return root.querySelector<HTMLElement>('[data-ui="search-input.clear"]');
}
