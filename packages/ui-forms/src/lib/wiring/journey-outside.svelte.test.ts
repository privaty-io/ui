import { afterEach, describe, expect, it } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { controls } from "./controls.fixture.js";
import { journey } from "./journey.fixture.js";
import { backends } from "./sheet.fixture.js";

afterEach(() => {
  cleanup();
});

// A control belongs to its form by the `form` attribute alone here: it stands after the form's
// element, as the cells of a table row do.
describe.for(backends)("%s, every control of core outside the form's element", (backend) => {
  it.for(controls)("$id", async (wired) => {
    expect(await journey(backend, wired, true)).toEqual(wired.third);
  });
});
