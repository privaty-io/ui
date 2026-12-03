import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "vitest-browser-svelte";
import { page as browser, userEvent } from "vitest/browser";
import { pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Page from "./drawer-stack.fixture.svelte";

afterEach(async () => {
  cleanup();
  await pointerAway();
});

function get(name: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(`[data-test="${name}"]`);
  if (!element) throw new Error(`Nothing named ${name}`);
  return element;
}

function inert(name: string): boolean {
  return get(name).closest("[inert]") !== null;
}

function at(x: number, y: number): HTMLElement | null {
  const element = document.elementFromPoint(x, y);
  return element instanceof HTMLElement ? element : null;
}

function hint(): Element | null {
  return document.querySelector('[data-ui="tooltip"]:popover-open');
}

describe("Modals of different kinds in each other", () => {
  it("stacks a drawer over a dialog and a dialog over the drawer", async () => {
    await browser.viewport(1000, 700);
    await render(Page);
    await userEvent.click(get("outer-trigger"));
    await userEvent.click(get("middle-trigger"));
    await expect.poll(() => get("state").textContent).toBe("true true false");
    expect([inert("outer-first"), inert("inner-trigger")]).toEqual([true, false]);
    expect(at(900, 350)?.closest('[data-ui="drawer"]')).not.toBeNull();

    await userEvent.click(get("inner-trigger"));
    await expect.poll(() => get("state").textContent).toBe("true true true");
    expect(at(500, 350)?.closest("[aria-modal]")?.contains(get("inner-button"))).toBe(true);
    expect(at(900, 350)?.dataset.ui).toBe("dialog.backdrop");
    const states = [inert("outer-first"), inert("inner-trigger"), inert("inner-button")];
    expect(states).toEqual([true, true, false]);
  });

  it("unwinds one level for each Escape, and hands focus back level by level", async () => {
    await browser.viewport(1000, 700);
    await render(Page);
    await userEvent.click(get("outer-trigger"));
    await userEvent.click(get("middle-trigger"));
    await userEvent.click(get("inner-trigger"));
    await expect.poll(() => document.activeElement).toBe(get("inner-button"));

    await userEvent.keyboard("{Escape}");
    await expect.poll(() => document.activeElement).toBe(get("inner-trigger"));
    expect(get("state").textContent).toBe("true true false");
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => document.activeElement).toBe(get("middle-trigger"));
    expect(get("state").textContent).toBe("true false false");
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => document.activeElement).toBe(get("outer-trigger"));
    expect(document.querySelector("[inert]")).toBeNull();
  });

  it("hides a tooltip inside a dialog and closes the dialog with the same Escape", async () => {
    await render(Page);
    await userEvent.click(get("outer-trigger"));
    expect(document.activeElement).toBe(get("outer-first"));
    expect(hint()).toBeNull();
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(get("hinted"));
    await expect.poll(hint).not.toBeNull();
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => get("state").textContent).toBe("false false false");
    await expect.poll(hint).toBeNull();
  });
});
