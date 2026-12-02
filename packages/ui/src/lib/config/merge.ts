import { mergeClassGroups } from "../cn/cn.js";
import { isReplaced } from "../recipes/recipe.js";
import type { RecipeLayer } from "../recipes/resolve.js";
import type { PartialUiConfig, UiConfig } from "./types.js";

type Dictionary = Record<string, unknown>;

function isDictionary(value: unknown): value is Dictionary {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** `inner` over `outer`, key by key. A key given as `undefined` counts as not given. */
function perKey(outer: unknown, inner: Dictionary): Dictionary {
  const result: Dictionary = isDictionary(outer) ? { ...outer } : {};
  for (const [key, value] of Object.entries(inner)) {
    if (value !== undefined) result[key] = value;
  }
  return result;
}

/** The same, one level further down: per group, then per key. */
function perGroup(outer: unknown, inner: Dictionary): Dictionary {
  const result: Dictionary = isDictionary(outer) ? { ...outer } : {};
  for (const [group, value] of Object.entries(inner)) {
    if (isDictionary(value)) result[group] = perKey(result[group], value);
  }
  return result;
}

function isList(value: unknown): value is readonly unknown[] {
  return Array.isArray(value);
}

function classList(value: unknown): readonly unknown[] {
  return isList(value) ? value : [value];
}

/** Recipe values: dictionaries merge per key, class lists are joined, `replace` drops the outer. */
function mergeRecipeValue(outer: unknown, inner: unknown): unknown {
  if (inner === undefined) return outer;
  if (isReplaced(inner)) return inner.classes;
  if (outer === undefined) {
    return isDictionary(inner) ? mergeRecipeValue({}, inner) : inner;
  }
  if (isDictionary(outer) && isDictionary(inner)) {
    const result: Dictionary = { ...outer };
    for (const [key, value] of Object.entries(inner)) {
      result[key] = mergeRecipeValue(result[key], value);
    }
    return result;
  }
  if (isDictionary(outer) || isDictionary(inner)) return inner;
  return [...classList(outer), ...classList(inner)];
}

const layersKey = Symbol("privaty-ui.recipe-layers");

function isLayerList(value: unknown): value is readonly RecipeLayer[] {
  return Array.isArray(value);
}

/**
 * The sets of project overrides a config's `recipes` was merged from, outermost first. The
 * recipe resolver needs them apart: it applies each layer as a whole, after the one before it.
 */
export function recipeLayersOf(recipes: object): readonly RecipeLayer[] {
  const layers: unknown = Reflect.get(recipes, layersKey);
  if (isLayerList(layers)) return layers;
  return isDictionary(recipes) && Object.keys(recipes).length > 0 ? [recipes] : [];
}

function mergeRecipes(outer: Dictionary, inner: Dictionary): unknown {
  const merged = mergeRecipeValue(outer, inner);
  if (isDictionary(merged)) {
    Object.defineProperty(merged, layersKey, { value: [...recipeLayersOf(outer), inner] });
  }
  return merged;
}

function mergeKey(key: string, outer: unknown, inner: unknown): unknown {
  if (key === "locale" || !isDictionary(inner)) return inner;
  if (key === "labels" || key === "defaults") return perGroup(outer, inner);
  if (key === "recipes") return mergeRecipes(isDictionary(outer) ? outer : {}, inner);
  if (key === "classGroups") return mergeClassGroups(isDictionary(outer) ? outer : {}, inner);
  // `field`, `icons`, and any key another package adds to the config.
  return perKey(outer, inner);
}

/**
 * Merges partial config over a full one.
 *
 * `locale` replaces. `labels` and `defaults` merge per group, then per key. `recipes` merge per
 * recipe, then per key, joining class lists unless the inner one is wrapped in `replace`.
 * `classGroups` add up. Every other key merges per key.
 */
export function mergeUiConfig(base: UiConfig, overrides: PartialUiConfig): UiConfig {
  const merged: UiConfig = { ...base };
  for (const [key, value] of Object.entries(overrides)) {
    if (value !== undefined)
      Reflect.set(merged, key, mergeKey(key, Reflect.get(merged, key), value));
  }
  return merged;
}
