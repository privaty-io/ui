import { afterEach, describe, expect, it, vi } from "vitest";
import { cn } from "../cn/cn.js";
import { defineRecipe, replace } from "./recipe.js";
import { type RecipeAxes, type RecipeLayer, resolveRecipe } from "./resolve.js";

const button = defineRecipe("button", {
  base: "inline-flex px-3 rounded-ui-control",
  sizes: { sm: "h-ui-control-sm", lg: "h-ui-control-lg" },
  variants: { primary: "bg-ui-neutral text-ui-on-neutral", ghost: "bg-transparent" },
  tones: { critical: { primary: "bg-ui-critical", ghost: "text-ui-critical" } },
  parts: { label: "truncate", spinner: "size-ui-icon" },
});

const pressable = defineRecipe("pressable", { base: "cursor-pointer px-1" });

function root(axes: RecipeAxes, layers: RecipeLayer[] = [], instance?: string): string {
  return resolveRecipe({ chain: [button], layers, axes, instance, merge: cn });
}

function part(name: string, layers: RecipeLayer[] = [], instance?: string): string {
  return resolveRecipe({ chain: [button], layers, part: name, instance, merge: cn });
}

function shared(layers: RecipeLayer[] = []): string {
  return resolveRecipe({ chain: [pressable, button], layers, axes: {}, merge: cn });
}

function silence(): void {
  // Keeps an expected warning out of the test output.
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the root's classes", () => {
  it("are the base alone when no axis has a value", () => {
    expect(root({})).toBe("inline-flex px-3 rounded-ui-control");
    expect(root({ size: undefined })).toBe("inline-flex px-3 rounded-ui-control");
  });

  it("add the entry for the current value of each axis", () => {
    expect(root({ size: "lg", variant: "ghost" })).toBe(
      "inline-flex px-3 rounded-ui-control h-ui-control-lg bg-transparent",
    );
  });

  it("read a tone that depends on the variant from the entry of that variant", () => {
    expect(root({ variant: "primary", tone: "critical" })).toBe(
      "inline-flex px-3 rounded-ui-control text-ui-on-neutral bg-ui-critical",
    );
    expect(root({ variant: "ghost", tone: "critical" })).toContain("text-ui-critical");
  });

  it("let the instance's class win over everything", () => {
    expect(root({ variant: "primary" }, [{ button: { base: "px-6" } }], "px-8")).toContain("px-8");
    expect(root({ variant: "primary" }, [{ button: { base: "px-6" } }], "px-8")).not.toContain(
      "px-6",
    );
  });
});

describe("project overrides", () => {
  it("merge after the library's classes, winning where they conflict", () => {
    expect(root({}, [{ button: { base: "px-6 shadow-sm" } }])).toBe(
      "inline-flex rounded-ui-control px-6 shadow-sm",
    );
  });

  it("apply after every library entry, so an override of the base beats a library variant", () => {
    const classes = root({ variant: "primary" }, [{ button: { base: "bg-red-500" } }]);
    expect(classes).toContain("bg-red-500");
    expect(classes).not.toContain("bg-ui-neutral");
  });

  it("apply layer by layer, the inner one last", () => {
    const layers = [{ button: { base: "px-6" } }, { button: { base: "px-7" } }];
    expect(root({}, layers)).toContain("px-7");
    expect(root({}, layers)).not.toContain("px-6");
  });

  it("drop the library's classes for a key wrapped in replace, and only for that key", () => {
    const classes = root({ size: "sm" }, [{ button: { base: replace("block") } }]);
    expect(classes).toBe("h-ui-control-sm block");
  });

  it("can add a value to an axis", () => {
    const layers = [{ button: { variants: { brand: "bg-fuchsia-600 text-white" } } }];
    expect(root({ variant: "brand" }, layers)).toBe(
      "inline-flex px-3 rounded-ui-control bg-fuchsia-600 text-white",
    );
  });

  it("can override a tone for one variant", () => {
    const layers = [{ button: { tones: { critical: { primary: "bg-red-700" } } } }];
    expect(root({ variant: "primary", tone: "critical" }, layers)).toContain("bg-red-700");
    expect(root({ variant: "ghost", tone: "critical" }, layers)).not.toContain("bg-red-700");
  });
});

describe("a part's classes", () => {
  it("are the part's entry, then the project's, then the instance's", () => {
    expect(part("label")).toBe("truncate");
    expect(part("label", [{ button: { parts: { label: "tracking-wide" } } }])).toBe(
      "truncate tracking-wide",
    );
    expect(part("spinner", [], "size-6")).toBe("size-6");
  });

  it("are empty for a part the recipe does not style", () => {
    expect(part("icon")).toBe("");
  });
});

describe("shared recipes", () => {
  it("come first, so the component's own entries win", () => {
    expect(shared()).toBe("cursor-pointer inline-flex px-3 rounded-ui-control");
  });

  it("can be overridden by a project, which beats the component's own library classes", () => {
    expect(shared([{ pressable: { base: "px-9" } }])).toContain("px-9");
    expect(shared([{ pressable: { base: "px-9" } }])).not.toContain("px-3");
  });
});

describe("a value with no entry", () => {
  it("renders with the base classes and warns once in development", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    expect(root({ variant: "missing" })).toBe("inline-flex px-3 rounded-ui-control");
    root({ variant: "missing" });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.calls[0]?.[0]).toContain('"variants.missing"');
  });

  it("does not warn for an axis the recipe does not have", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    root({ orientation: "vertical" });
    expect(warn).not.toHaveBeenCalled();
  });
});
