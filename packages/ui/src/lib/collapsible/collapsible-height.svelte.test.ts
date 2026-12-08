import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { collapsiblePage } from "./collapsible.fixture.js";

afterEach(async () => {
  await pointerAway();
});

const held = (node: HTMLElement | null): string =>
  node?.style.getPropertyValue("--ui-content-height") ?? "gone";
const height = (node: HTMLElement | null): number => node?.getBoundingClientRect().height ?? -1;
const frame = (): Promise<void> =>
  new Promise((resolve) => {
    requestAnimationFrame(() => {
      resolve();
    });
  });

describe("Collapsible and its height", () => {
  it("runs from nothing to what the content needs as it opens, and lets go of it then", async () => {
    // Long, and held by the test: under the whole suite a press and a frame take a browser
    // longer than a way in of the usual length, and the look in the middle found it over.
    const page = await collapsiblePage({}, "5s");
    await userEvent.click(page.trigger());
    const content = page.content();
    expect("sizing" in (content?.dataset ?? {})).toBe(true);
    expect(held(content)).toMatch(/^\d+(\.\d+)?px$/u);
    const running = content?.getAnimations() ?? [];
    expect(running.map((animation) => (animation as CSSTransition).transitionProperty)).toEqual([
      "height",
    ]);
    expect(getComputedStyle(content as Element).overflowY).toBe("clip");
    running.forEach((animation) => {
      animation.pause();
      animation.currentTime = 2500;
    });
    const early = height(content);
    running.forEach((animation) => {
      animation.finish();
    });
    await expect.poll(() => held(content)).toBe("");
    expect("sizing" in (content?.dataset ?? {})).toBe(false);
    expect(early).toBeGreaterThan(0);
    expect(early).toBeLessThan(height(content));
    expect(getComputedStyle(content as Element).overflowY).toBe("visible");
  });

  it("runs to nothing as it closes, stays in the page that long, and pushes what follows", async () => {
    const page = await collapsiblePage({ initial: true }, "200ms");
    const after = page.container.querySelector('[data-test="after"]') as HTMLElement;
    const content = page.content();
    const [full, below] = [height(content), after.getBoundingClientRect().top];
    // Open as the page loads: nothing moved, and nothing holds the height.
    expect(held(content)).toBe("");
    expect(content?.getAnimations()).toHaveLength(0);
    await userEvent.click(page.trigger());
    expect(held(content)).toBe(`${String(full)}px`);
    expect(content?.dataset.state).toBe("closed");
    expect(content?.inert).toBe(true);
    expect(page.content()).toBe(content);
    await expect.poll(page.content).toBeNull();
    expect(after.getBoundingClientRect().top).toBeLessThan(below);
    expect(page.root().getBoundingClientRect().height).toBe(
      page.trigger().getBoundingClientRect().height,
    );
  });
});

describe("Collapsible whose height is not simply run through", () => {
  it("turns back from where it is when it is opened again on its way out", async () => {
    const page = await collapsiblePage({ initial: true }, "300ms");
    const content = page.content();
    const full = height(content);
    // Pressed in the page: a press that goes by the test's driver can take longer than the
    // way out does, on a machine that is busy.
    page.trigger().click();
    await frame();
    await frame();
    page.trigger().click();
    const turned = height(content);
    expect(turned).toBeGreaterThan(0);
    expect(turned).toBeLessThanOrEqual(full);
    await expect.poll(() => held(content)).toBe("");
    expect(page.content()).toBe(content);
    expect(height(content)).toBe(full);
    expect(content?.inert).toBe(false);
  });

  it("does not hold content that grows while it is open", async () => {
    const page = await collapsiblePage({ initial: true });
    const before = height(page.content());
    page.more();
    await expect.poll(() => height(page.content())).toBeGreaterThan(before);
    await userEvent.click(page.trigger());
    await userEvent.click(page.trigger());
    await expect.poll(() => held(page.content())).toBe("");
    expect(height(page.content())).toBeGreaterThan(before);
  });

  it("opens and closes at once where motion is to be reduced", async () => {
    const page = await collapsiblePage({ initial: true });
    expect(page.content()?.className).toContain("motion-reduce:transition-none");
  });
});
