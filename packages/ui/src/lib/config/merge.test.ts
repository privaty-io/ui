import { describe, expect, it } from "vitest";
import { replace } from "../recipes/recipe.js";
import { defaultUiConfig } from "./defaults.js";
import { mergeUiConfig, recipeLayersOf } from "./merge.js";
import type { PartialUiConfig } from "./types.js";

describe("mergeUiConfig", () => {
  it("leaves the base untouched and keeps what is not overridden", () => {
    const merged = mergeUiConfig(defaultUiConfig, { locale: "da-DK" });
    expect(merged.locale).toBe("da-DK");
    expect(merged.labels).toBe(defaultUiConfig.labels);
    expect(defaultUiConfig.locale).toBeUndefined();
  });

  it("merges field settings per key", () => {
    const merged = mergeUiConfig(defaultUiConfig, { field: { marker: "optional" } });
    expect(merged.field).toEqual({ labelPlacement: "top", marker: "optional" });
  });

  it("merges labels per group, then per key", () => {
    const merged = mergeUiConfig(defaultUiConfig, { labels: { sheet: { close: "Luk" } } });
    expect(merged.labels.sheet.close).toBe("Luk");
    expect(merged.labels.field).toEqual(defaultUiConfig.labels.field);
    expect(merged.labels.themeToggle.label).toBe("Switch theme");
  });

  it("merges icons per name", () => {
    const merged = mergeUiConfig(defaultUiConfig, {
      icons: { close: defaultUiConfig.icons.minus },
    });
    expect(merged.icons.close).toBe(defaultUiConfig.icons.minus);
    expect(merged.icons.check).toBe(defaultUiConfig.icons.check);
  });

  it("treats a key given as undefined as not given", () => {
    const merged = mergeUiConfig(defaultUiConfig, {
      locale: undefined,
      labels: { sheet: { close: undefined } },
    });
    expect(merged.labels.sheet.close).toBe("Close");
    expect("locale" in merged).toBe(false);
  });
});

describe("mergeUiConfig beyond the keys of core", () => {
  it("merges a key another package added per key", () => {
    const base = { ...defaultUiConfig, form: { resolveMessage: "a", other: "b" } };
    const overrides: PartialUiConfig & { form: { other: string } } = { form: { other: "c" } };
    const merged = mergeUiConfig(base, overrides);
    expect(merged).toMatchObject({ form: { resolveMessage: "a", other: "c" } });
  });

  it("adds class groups up", () => {
    const first = mergeUiConfig(defaultUiConfig, { classGroups: { theme: { radius: ["brand"] } } });
    const second = mergeUiConfig(first, {
      classGroups: { theme: { radius: ["card"], text: ["display"] } },
    });
    expect(second.classGroups).toEqual({ theme: { radius: ["brand", "card"], text: ["display"] } });
  });
});

describe("merging recipes", () => {
  const outer = mergeUiConfig(defaultUiConfig, {
    recipes: { icon: { base: "text-red-500", sizes: { sm: "size-3" } } },
  });

  it("joins class lists per recipe and key", () => {
    const inner = mergeUiConfig(outer, {
      recipes: { icon: { base: "opacity-50", sizes: { xl: "size-8" } } },
    });
    expect(inner.recipes.icon).toEqual({
      base: ["text-red-500", "opacity-50"],
      sizes: { sm: "size-3", xl: "size-8" },
    });
  });

  it("drops the outer classes for a key wrapped in replace", () => {
    const inner = mergeUiConfig(outer, { recipes: { icon: { base: replace("size-4") } } });
    expect(inner.recipes.icon).toEqual({ base: "size-4", sizes: { sm: "size-3" } });
  });

  it("keeps the layers apart for the resolver, outermost first", () => {
    const override = { icon: { base: "opacity-50" } };
    const inner = mergeUiConfig(outer, { recipes: override });
    expect(recipeLayersOf(defaultUiConfig.recipes)).toEqual([]);
    expect(recipeLayersOf(outer.recipes)).toHaveLength(1);
    expect(recipeLayersOf(inner.recipes)).toHaveLength(2);
    expect(recipeLayersOf(inner.recipes)[1]).toBe(override);
  });

  it("reads a recipes object that was not merged as one layer", () => {
    const recipes = { icon: { base: "a" } };
    expect(recipeLayersOf(recipes)).toEqual([recipes]);
  });
});
