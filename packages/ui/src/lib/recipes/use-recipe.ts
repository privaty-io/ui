import type { ClassValue } from "svelte/elements";
import { prepareAnnouncer } from "../announcer/announcer.js";
import { classMergerFor } from "../cn/cn.js";
import { getUiConfig } from "../config/context.svelte.js";
import { recipeLayersOf } from "../config/merge.js";
import type { RecipeDefinition } from "./recipe.js";
import { type RecipeAxes, resolveRecipe } from "./resolve.js";

type PartsOf<Definition> = Definition extends { parts?: infer Parts }
  ? keyof Parts & string
  : never;

/** What `useRecipe` returns: the classes of the root and of each part. */
export interface RecipeClassNames<Part extends string> {
  /** The root's classes for the current value of each axis, with the instance's `class` last. */
  root: (axes?: RecipeAxes, instance?: ClassValue | null) => string;
  /** A part's classes, with the instance's `classes.<part>` last. */
  part: (part: Part, instance?: ClassValue | null) => string;
}

/**
 * How a component gets its classes. Give the shared recipes it draws on first and its own last.
 * Call it while the component initializes, and call `root` and `part` where the classes are
 * used, so they follow the props and the config.
 */
export function useRecipe<const Chain extends readonly RecipeDefinition[]>(
  ...chain: Chain
): RecipeClassNames<PartsOf<Chain[number]>> {
  // Every component of the library comes through here, which makes this the first moment the
  // live regions can be put in the page: long before anything has to be announced.
  prepareAnnouncer();
  const config = getUiConfig();
  const resolve = (
    axes: RecipeAxes | undefined,
    part: string | undefined,
    instance: ClassValue | null | undefined,
  ): string =>
    resolveRecipe({
      chain,
      layers: recipeLayersOf(config.recipes),
      axes,
      part,
      instance,
      merge: classMergerFor(config.classGroups),
    });
  return {
    root: (axes, instance) => resolve(axes, undefined, instance),
    part: (part, instance) => resolve(undefined, part, instance),
  };
}
