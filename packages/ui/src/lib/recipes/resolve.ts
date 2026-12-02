import type { ClassValue } from "clsx";
import { DEV } from "esm-env";
import { isReplaced, type RecipeDefinition } from "./recipe.js";

/** The current value of each axis, by the prop's name: `{ size: "sm", variant: "primary" }`. */
export type RecipeAxes = Record<string, string | undefined>;

/** One set of project overrides, by recipe name. Later layers win over earlier ones. */
export type RecipeLayer = Record<string, unknown>;

interface Request {
  /** Shared recipes first, the component's own recipe last. */
  chain: readonly RecipeDefinition[];
  layers: readonly RecipeLayer[];
  axes?: RecipeAxes;
  /** Resolve this part instead of the root. */
  part?: string;
  /** The instance's `class`, or its `classes.<part>`. Wins over everything else. */
  instance?: ClassValue;
  merge: (...inputs: ClassValue[]) => string;
}

type Source = Record<string, unknown> | undefined;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function axisEntry(source: Source, prop: string, value: string, axes: RecipeAxes): unknown {
  const axis = source?.[`${prop}s`];
  const entry = isRecord(axis) ? axis[value] : undefined;
  // An entry that is neither a class list nor a replacement holds one entry per variant.
  if (isRecord(entry) && !isReplaced(entry)) {
    return axes.variant === undefined ? undefined : entry[axes.variant];
  }
  return entry;
}

function entriesOf(source: Source, name: string, request: Request): [string, unknown][] {
  if (!source) return [];
  if (request.part !== undefined) {
    const parts = isRecord(source.parts) ? source.parts : {};
    return [[`${name}.parts.${request.part}`, parts[request.part]]];
  }
  const axes = request.axes ?? {};
  const found: [string, unknown][] = [[`${name}.base`, source.base]];
  for (const [prop, value] of Object.entries(axes)) {
    if (value !== undefined) {
      found.push([`${name}.${prop}s.${value}`, axisEntry(source, prop, value, axes)]);
    }
  }
  return found;
}

interface Collected {
  id: string;
  classes: ClassValue;
}

function isClassList(value: unknown): value is string | string[] {
  return typeof value === "string" || Array.isArray(value);
}

function collect(collected: Collected[], id: string, value: unknown): void {
  if (isReplaced(value)) {
    for (let index = collected.length - 1; index >= 0; index--) {
      if (collected[index]?.id === id) collected.splice(index, 1);
    }
    collected.push({ id, classes: [value.classes] });
  } else if (isClassList(value)) {
    collected.push({ id, classes: value });
  }
}

const warned = new Set<string>();

function sourceOf(candidate: unknown): Source {
  return isRecord(candidate) ? candidate : undefined;
}

function hasEntry(source: Source, prop: string, value: string): boolean {
  const axis = source?.[`${prop}s`];
  return isRecord(axis) && value in axis;
}

// A value counts as known when any recipe of the chain, or any override of one, has a key for
// it, whatever that key holds: `tones.neutral` may be empty because the variants carry it.
function warnAboutMissingEntries(request: Request): void {
  const own = request.chain.at(-1);
  if (!own || request.part !== undefined) return;
  for (const [prop, value] of Object.entries(request.axes ?? {})) {
    if (value === undefined) continue;
    const id = `${own.name}.${prop}s.${value}`;
    const declared = request.chain.some((recipe) => `${prop}s` in recipe);
    const known = request.chain.some(
      (recipe) =>
        hasEntry(sourceOf(recipe), prop, value) ||
        request.layers.some((layer) => hasEntry(sourceOf(layer[recipe.name]), prop, value)),
    );
    if (declared && !known && !warned.has(id)) {
      warned.add(id);
      console.warn(
        `[@privaty/ui] The "${own.name}" recipe has no "${prop}s.${value}" entry. ` +
          `It renders with its base classes only. Add the entry under recipes.${own.name} in config.`,
      );
    }
  }
}

/**
 * The class string of a component's root, or of one of its parts.
 *
 * Order, later winning: the library's recipes (shared first, each with `base` before its axis
 * entries), then every layer of project overrides in the same order, then the instance's own
 * classes. An override wrapped in `replace` drops what earlier layers gave for the same key.
 */
export function resolveRecipe(request: Request): string {
  const collected: Collected[] = [];
  const layerCount = request.layers.length + 1;

  for (let layer = 0; layer < layerCount; layer++) {
    for (const recipe of request.chain) {
      const candidate = layer === 0 ? recipe : request.layers[layer - 1]?.[recipe.name];
      const source = isRecord(candidate) ? candidate : undefined;
      for (const [id, value] of entriesOf(source, recipe.name, request)) {
        collect(collected, id, value);
      }
    }
  }

  if (DEV) warnAboutMissingEntries(request);

  return request.merge(
    collected.map((entry) => entry.classes),
    request.instance,
  );
}
