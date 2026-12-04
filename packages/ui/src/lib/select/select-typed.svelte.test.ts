import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Typed from "./select-typed.fixture.svelte";

afterEach(async () => {
  cleanup();
  await pointerAway();
});

async function page() {
  const { container } = await render(Typed);
  const rootOf = (label: string): HTMLElement => {
    const named = [...container.querySelectorAll("label")].find(
      (candidate) => candidate.textContent.trim() === label,
    );
    const root = named?.closest<HTMLElement>('[data-ui="select"]');
    if (!root) throw new Error(`no select "${label}"`);
    return root;
  };
  return {
    rootOf,
    /** Opens the select with this label and presses the row that starts with `row`. */
    choose: async (label: string, row: string): Promise<void> => {
      const root = rootOf(label);
      await userEvent.click(root.querySelector<HTMLElement>('[data-ui="select.trigger"]')!);
      const rows = [...root.querySelectorAll<HTMLElement>('[role="option"]')];
      await userEvent.click(rows.find((entry) => entry.textContent.trim().startsWith(row))!);
    },
    state: (): unknown =>
      JSON.parse(container.querySelector('[data-test="state"]')?.textContent ?? "null"),
  };
}

describe("a select's options and the value they give", () => {
  it("writes each value as it was given: a string, a member of a list, a number", async () => {
    const { choose, state } = await page();
    await choose("Written here", "two");
    await choose("Size", "l");
    await choose("Plan", "Team");
    expect(state()).toMatchObject({ written: "two", size: "l", plan: 2, seats: 10 });
  });

  it("hands a callback and a snippet the option as the project made it, through a group too", async () => {
    const { choose, state, rootOf } = await page();
    await choose("Owner", "Bo");
    expect(state()).toMatchObject({ owner: 9, team: "Docs" });
    const shown = rootOf("Plan").querySelector('[data-ui="select.value"]');
    expect(shown?.textContent.trim()).toBe("Free with 1");
  });

  it("hands a filter the option, and a change to nothing no option", async () => {
    const { state, rootOf } = await page();
    const plan = rootOf("Plan");
    await userEvent.click(plan.querySelector<HTMLElement>('[data-ui="select.trigger"]')!);
    await userEvent.fill(plan.querySelector<HTMLElement>('[data-ui="select.search"]')!, "10");
    const rows = [...plan.querySelectorAll<HTMLElement>('[role="option"]')];
    expect(rows.map((row) => row.textContent.trim())).toEqual(["Team: 10"]);
    await userEvent.keyboard("{Escape}{Escape}");
    await userEvent.click(plan.querySelector<HTMLElement>('[data-ui="select.clear"]')!);
    expect(state()).toMatchObject({ plan: null, seats: 0, cleared: true });
  });
});
