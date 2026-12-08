import { describe, expect, it } from "vitest";
import { isRoot, matchesPath, pathOf, specificity } from "./match.js";

describe("the path of an address", () => {
  it.for([
    ["/app", "/app"],
    ["/app/", "/app"],
    ["/app//", "/app"],
    ["/", "/"],
    ["/app?tab=2", "/app"],
    ["/app#top", "/app"],
    ["/app/?tab=2#top", "/app"],
    ["/?q=1", "/"],
    ["/caf%C3%A9", "/café"],
    // What does not decode is compared as it is written.
    ["/100%", "/100%"],
  ] as const)("of %s is %s", ([address, path]) => {
    expect(pathOf(address)).toBe(path);
  });

  it.for(["https://example.com/app", "//example.com/app", "app", "../app", "#top", "?tab=2", ""])(
    "is unknown for %s, which names no page of this site by itself",
    (address) => {
      expect(pathOf(address)).toBeUndefined();
    },
  );
});

describe("whether an address is the current page", () => {
  it.for([
    ["/app", "/app", true],
    ["/app", "/app/stock", true],
    ["/app", "/app/stock/12", true],
    ["/app", "/apple", false],
    ["/app/stock", "/app", false],
    ["/app/", "/app/stock/", true],
    ["/app?tab=2", "/app/stock#top", true],
    ["/café", "/caf%C3%A9/menu", true],
  ] as const)("by prefix, %s at %s: %s", ([href, path, current]) => {
    expect(matchesPath(href, path)).toBe(current);
  });

  it.for([
    ["/app", "/app", true],
    ["/app", "/app/", true],
    ["/app", "/app?tab=2", true],
    ["/app", "/app/stock", false],
    ["/", "/", true],
    ["/", "/app", false],
  ] as const)("exactly, %s at %s: %s", ([href, path, current]) => {
    expect(matchesPath(href, path, "exact")).toBe(current);
  });

  it("takes the root for current at the root alone, left on prefix too", () => {
    expect([matchesPath("/", "/"), matchesPath("/", "/app"), isRoot("/"), isRoot("/app")]).toEqual([
      true,
      false,
      true,
      false,
    ]);
    expect(isRoot("/?from=mail")).toBe(true);
  });

  it("never takes another origin for current, nor anything while no path is known", () => {
    expect(matchesPath("https://example.com/app", "/app")).toBe(false);
    expect(matchesPath("//example.com/app", "/app")).toBe(false);
    const unknown: { path?: string } = {};
    expect(matchesPath("/app", unknown.path)).toBe(false);
    expect(matchesPath("/app", "https://example.com/app")).toBe(false);
  });

  it("knows which of two addresses names more of a path", () => {
    expect(specificity("/app/inventory")).toBeGreaterThan(specificity("/app"));
    expect(specificity("/app/")).toBe(specificity("/app?tab=2"));
    expect(specificity("https://example.com/app")).toBe(0);
  });
});
