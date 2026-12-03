import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Page from "./search-in-popover.fixture.svelte";

afterEach(async () => {
  cleanup();
  await pointerAway();
});

function state(): string {
  return document.querySelector('[data-test="state"]')?.textContent ?? "";
}

describe("SearchInput inside a Popover", () => {
  it("is emptied by the first Escape, and the popover closes for the second", async () => {
    await render(Page);
    await userEvent.click(document.querySelector('[data-test="trigger"]') ?? document.body);
    await expect.poll(state).toBe("true ");
    const field = document.querySelector<HTMLInputElement>('[data-ui="popover"] input');
    await expect.poll(() => document.activeElement).toBe(field);
    await userEvent.keyboard("invoice");
    await expect.poll(state).toBe("true invoice");
    await userEvent.keyboard("{Escape}");
    await expect.poll(state).toBe("true ");
    expect(document.activeElement).toBe(field);
    await userEvent.keyboard("{Escape}");
    await expect.poll(state).toBe("false ");
  });
});
