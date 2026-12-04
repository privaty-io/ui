import { describe, expect, it } from "vitest";
import { written } from "./date.fixture.js";

describe("dates and times in a browser", () => {
  it.for(written)("writes %s as Node does", ([, write, text]) => {
    expect(write()).toBe(text);
  });
});
