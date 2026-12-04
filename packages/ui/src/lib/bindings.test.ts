import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// A page binds a prop to a variable that starts as `undefined`: `let open = $state()`. Svelte
// refuses to bind `undefined` to a prop that has a fallback, and throws as the component is
// created. A component reads `undefined` as the default itself.
const root = new URL("./", import.meta.url);
const components = readdirSync(root, { recursive: true, encoding: "utf8" }).filter(
  (file) => file.endsWith(".svelte") && !file.includes(".fixture."),
);

describe("a bindable prop of a component", () => {
  it("has no fallback, so that a variable that is still undefined can be bound to it", () => {
    const withFallback = components.filter((file) =>
      /\$bindable\([^)]/u.test(readFileSync(new URL(file, root), "utf8")),
    );
    expect(components.length).toBeGreaterThan(50);
    expect(withFallback).toEqual([]);
  });
});
