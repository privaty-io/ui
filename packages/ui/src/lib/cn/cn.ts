import { type ClassValue, clsx } from "clsx";
import {
  type ConfigExtension,
  type DefaultClassGroupIds,
  type DefaultThemeGroupIds,
  extendTailwindMerge,
} from "tailwind-merge";
import {
  uiColors,
  uiDurations,
  uiEasings,
  uiFonts,
  uiFontWeights,
  uiRadii,
  uiShadows,
  uiSpacing,
  uiTextSizes,
} from "../theme/utility-names.js";

/**
 * Names a project added to its own Tailwind theme, in the `extend` format of tailwind-merge:
 * `{ theme: { radius: ["brand"], text: ["display"] } }` for names on a theme scale, and
 * `classGroups` for utilities that are not on one.
 */
export type UiClassGroups = NonNullable<
  ConfigExtension<DefaultClassGroupIds, DefaultThemeGroupIds>["extend"]
>;

type ClassMerger = (...inputs: ClassValue[]) => string;

function prefixed(names: readonly string[]): string[] {
  return names.map((name) => `ui-${name}`);
}

// What theme.css registers with Tailwind, so the ui- utilities replace and are replaced by the
// standard ones of the same kind.
const libraryClassGroups: UiClassGroups = {
  theme: {
    color: prefixed(uiColors),
    text: prefixed(uiTextSizes),
    font: prefixed(uiFonts),
    "font-weight": prefixed(uiFontWeights),
    spacing: prefixed(uiSpacing),
    radius: prefixed(uiRadii),
    shadow: prefixed(uiShadows),
    ease: prefixed(uiEasings),
  },
  classGroups: {
    duration: [{ duration: prefixed(uiDurations) }],
    // The line width, on every utility that takes a border width. Left out of one, `border-b-ui`
    // would be read as a color there and dropped for the next border color.
    "border-w": [{ border: ["ui"] }],
    "border-w-x": [{ "border-x": ["ui"] }],
    "border-w-y": [{ "border-y": ["ui"] }],
    "border-w-s": [{ "border-s": ["ui"] }],
    "border-w-e": [{ "border-e": ["ui"] }],
    "border-w-bs": [{ "border-bs": ["ui"] }],
    "border-w-be": [{ "border-be": ["ui"] }],
    "border-w-t": [{ "border-t": ["ui"] }],
    "border-w-r": [{ "border-r": ["ui"] }],
    "border-w-b": [{ "border-b": ["ui"] }],
    "border-w-l": [{ "border-l": ["ui"] }],
    "divide-x": [{ "divide-x": ["ui"] }],
    "divide-y": [{ "divide-y": ["ui"] }],
  },
};

type Listing = Record<string, unknown>;

function isListing(value: unknown): value is Listing {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isList(value: unknown): value is readonly unknown[] {
  return Array.isArray(value);
}

function entriesOf(value: unknown): readonly unknown[] {
  return isList(value) ? value : [];
}

function joinListings(first: unknown, second: Listing): Listing {
  const result: Listing = isListing(first) ? { ...first } : {};
  for (const [key, entries] of Object.entries(second)) {
    result[key] = [...entriesOf(result[key]), ...entriesOf(entries)];
  }
  return result;
}

/** Joins two sets of class groups: every list of the second is added to the same list of the first. */
export function mergeClassGroups(first: UiClassGroups, second: UiClassGroups): UiClassGroups {
  const result: UiClassGroups = { ...first };
  for (const [key, value] of Object.entries(second)) {
    const existing: unknown = Reflect.get(result, key);
    const joined = isListing(value)
      ? joinListings(existing, value)
      : [...entriesOf(existing), ...entriesOf(value)];
    Reflect.set(result, key, joined);
  }
  return result;
}

const mergers = new WeakMap<UiClassGroups, ClassMerger>();

function createMerger(classGroups: UiClassGroups): ClassMerger {
  const merge = extendTailwindMerge({ extend: classGroups });
  return (...inputs) => merge(clsx(inputs));
}

/**
 * Merges class values into one class string. A later class replaces an earlier one that sets the
 * same thing, and the library's ui- utilities count as members of their kind: `bg-red-500`
 * replaces `bg-ui-surface`.
 *
 * It does not know the names of a project's own Tailwind theme. The library's components do,
 * once the project lists them as `classGroups` in its config.
 */
export const cn: ClassMerger = createMerger(libraryClassGroups);

/** The merging function for a project's class groups. Built once per set of groups. */
export function classMergerFor(classGroups: UiClassGroups | undefined): ClassMerger {
  if (!classGroups) return cn;
  let merger = mergers.get(classGroups);
  if (!merger) {
    merger = createMerger(mergeClassGroups(libraryClassGroups, classGroups));
    mergers.set(classGroups, merger);
  }
  return merger;
}
