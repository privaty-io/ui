import { afterEach, describe, expect, it } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { controls } from "./controls.fixture.js";
import { journey } from "./journey.fixture.js";

afterEach(() => {
  cleanup();
});

describe("a form made with createForm, every control of core", () => {
  it.for(controls)("$id", async (wired) => {
    expect(await journey("createForm", wired)).toEqual(wired.third);
  });
});
