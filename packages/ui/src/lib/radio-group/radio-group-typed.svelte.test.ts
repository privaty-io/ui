import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import { nameOf, parts, pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Typed from "./radio-group-typed.fixture.svelte";
import {} from "./radio-group.fixture.js";

afterEach(pointerAway);

async function page() {
  const { container } = await render(Typed);
  const inputs = [
    ...parts(container, "radio-group.input"),
    ...parts(container, "checkbox-group.input"),
  ] as HTMLInputElement[];
  return {
    press: (label: string) => userEvent.click(inputs.find((input) => nameOf(input) === label)!),
    state: (): unknown =>
      JSON.parse(container.querySelector('[data-test="state"]')?.textContent ?? "null"),
  };
}

describe("options and the value they give", () => {
  it("writes each value as it was given: a string, a member of a list, a number", async () => {
    const { press, state } = await page();
    await press("two");
    await press("l");
    await press("Team: 10");
    expect(state()).toMatchObject({ written: "two", size: "l", plan: 2, seats: 10 });
  });

  it("hands a callback the option as the project made it, through a group too", async () => {
    const { press, state } = await page();
    await press("Bo");
    await press("Wed");
    expect(state()).toMatchObject({ owner: 9, team: "Docs", days: ["Mon", "Wed"] });
  });
});
