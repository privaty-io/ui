import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { dialogPage } from "../dialog/dialog.fixture.js";
import DrawerPage from "../drawer/drawer.fixture.svelte";
import { pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { coarsePointer } from "../truncate/truncate.fixture.js";

afterEach(async () => {
  cleanup();
  vi.restoreAllMocks();
  await pointerAway();
});

function one(selector: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(selector);
  if (!element) throw new Error(`Nothing matches ${selector}`);
  return element;
}

// A text field that takes focus raises an on-screen keyboard. Under a drawer, which fills a
// phone, that halves it the moment it has opened. A dialog is about its field.
describe.for(["fine", "coarse"] as const)(
  "first focus in a modal, with a %s pointer",
  (pointer) => {
    it("is on the text field a dialog starts with", async () => {
      if (pointer === "coarse") coarsePointer();
      const page = await dialogPage({ initial: true });
      await expect.poll(() => page.surfaces()).toHaveLength(1);
      await expect.poll(() => document.activeElement).toBe(page.get("first"));
    });

    const expected = pointer === "coarse" ? "drawer itself" : "text field";

    it(`is on the ${expected}, for a drawer that starts with a text field`, async () => {
      if (pointer === "coarse") coarsePointer();
      await render(DrawerPage, {});
      await userEvent.click(one('[data-test="trigger"]'));
      await expect.poll(() => one('[data-ui="drawer"]').matches(":popover-open")).toBe(true);
      const target = one(pointer === "coarse" ? '[data-ui="drawer"]' : '[data-test="first"]');
      await expect.poll(() => document.activeElement).toBe(target);
    });
  },
);
