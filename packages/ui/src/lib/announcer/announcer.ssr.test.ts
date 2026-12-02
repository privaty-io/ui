import { describe, expect, it } from "vitest";
import { announce, pageHasSettled, prepareAnnouncer } from "./announcer.js";

describe("the announcer on the server", () => {
  it("does nothing, and never says the page has settled", () => {
    expect(() => {
      prepareAnnouncer();
      announce("Saved");
      announce("Could not save", { politeness: "assertive" });
    }).not.toThrow();
    expect(pageHasSettled()).toBe(false);
  });
});
