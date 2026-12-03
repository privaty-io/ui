import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "vitest-browser-svelte";
import { page as browser } from "vitest/browser";
import "../testing/tailwind.css";
import Page from "./viewport.fixture.svelte";
import { isCompact, presentationFor } from "./viewport.svelte.js";

afterEach(async () => {
  cleanup();
  document.documentElement.style.removeProperty("--ui-compact-breakpoint");
  await browser.viewport(1000, 700);
});

function shown(): string {
  return document.querySelector('[data-test="viewport"]')?.textContent ?? "";
}

describe("getUiViewport", () => {
  it("says whether the viewport is compact, and follows it", async () => {
    await render(Page);
    await expect.poll(shown).toBe(`false ${String(matchMedia("(pointer: coarse)").matches)}`);
    await browser.viewport(500, 700);
    await expect.poll(() => shown().startsWith("true")).toBe(true);
    await browser.viewport(1000, 700);
    await expect.poll(() => shown().startsWith("false")).toBe(true);
  });

  it("is right at once for what is mounted after the page has started", async () => {
    await browser.viewport(500, 700);
    await render(Page);
    await expect.poll(() => shown().startsWith("true")).toBe(true);
    cleanup();
    await render(Page);
    expect(shown().startsWith("true")).toBe(true);
  });
});

describe("the compact breakpoint", () => {
  it.for([
    [640, false],
    [639, true],
  ] as const)("is the theme's: at %i wide, compact is %s", async ([width, compact]) => {
    await browser.viewport(width, 700);
    const probe = document.createElement("div");
    probe.className = "max-ui-compact:hidden";
    document.body.append(probe);
    const hidden = getComputedStyle(probe).display === "none";
    probe.remove();
    expect([isCompact(), hidden]).toEqual([compact, compact]);
  });

  it("is read by script from what the theme publishes", async () => {
    await browser.viewport(800, 700);
    expect(isCompact()).toBe(false);
    document.documentElement.style.setProperty("--ui-compact-breakpoint", "60rem");
    expect(isCompact()).toBe(true);
    expect(presentationFor("auto")).toBe("sheet");
    expect(presentationFor()).toBe("sheet");
    expect([presentationFor("popover"), presentationFor("sheet")]).toEqual(["popover", "sheet"]);
  });
});
