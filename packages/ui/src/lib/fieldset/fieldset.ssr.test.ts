import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import { attribute, tag } from "../testing/html.fixture.js";
import Choices from "./choices.fixture.svelte";

describe("a fieldset on the server", () => {
  it("places the label of a text control, and leaves a checkbox and a switch theirs", () => {
    const { body } = render(Choices);
    const placed = (name: string): string | undefined =>
      attribute(tag(body, `data-ui="${name}"`), "data-label-placement");
    expect([placed("text-input"), placed("checkbox"), placed("switch")]).toEqual([
      "start",
      "end",
      "end",
    ]);
  });
});
