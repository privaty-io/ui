import { describe, expect, it } from "vitest";
import { defaultUiConfig } from "./defaults.js";

describe("the default labels", () => {
  it.for([
    [0, "0 results"],
    [1, "1 result"],
    [2, "2 results"],
  ] as const)("say that a search has left %i: %s", ([count, said]) => {
    expect(defaultUiConfig.labels.select.matches(count)).toBe(said);
  });
});
