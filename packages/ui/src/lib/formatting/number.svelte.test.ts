import { describe, expect, it } from "vitest";
import { written } from "./number.fixture.js";
import { formatNumber, parseNumber } from "./number.js";

describe("formatNumber in a browser", () => {
  it.for(written)("writes %s with %o as Node does", ([value, options, text]) => {
    expect(formatNumber(value, options)).toBe(text);
  });

  it("is read back by parseNumber", () => {
    for (const [value, options, text] of written.slice(0, -1)) {
      expect(parseNumber(text, options), text).toBe(value);
    }
  });
});
