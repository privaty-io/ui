import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import "../testing/tailwind.css";
import Page from "./alert.fixture.svelte";

afterEach(() => {
  cleanup();
  document.documentElement.style.removeProperty("--ui-duration-normal");
});

function alert(): HTMLElement | null {
  return document.querySelector<HTMLElement>('[data-ui="alert"]');
}

function get(name: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(`[data-test="${name}"], [data-ui="${name}"]`);
  if (!element) throw new Error(`Nothing named ${name}`);
  return element;
}

async function dismissed(duration: string): Promise<number> {
  document.documentElement.style.setProperty("--ui-duration-normal", duration);
  await render(Page);
  const height = alert()?.getBoundingClientRect().height ?? 0;
  await userEvent.click(get("alert.close"));
  return height;
}

describe("a dismissed Alert on its way out", () => {
  it("stays while it fades and collapses, out of reach, and is then removed", async () => {
    const height = await dismissed("400ms");
    const leaving = alert();
    expect(leaving?.dataset.state).toBe("closed");
    expect(leaving?.inert).toBe(true);
    expect(leaving?.style.getPropertyValue("--ui-alert-height")).toBe(`${String(height)}px`);
    const moving = leaving?.getAnimations().map((animation) => {
      return animation instanceof CSSTransition ? animation.transitionProperty : "";
    });
    expect(moving).toContain("height");
    expect(moving).toContain("opacity");
    await expect.poll(() => alert()?.getBoundingClientRect().height ?? 0).toBeLessThan(height);
    expect(get("state").textContent).toBe("false");
    await expect.poll(alert, { timeout: 2000 }).toBeNull();
  });

  it("ends with no room of its own", async () => {
    await dismissed("400ms");
    const leaving = alert();
    for (const animation of leaving?.getAnimations() ?? []) animation.finish();
    expect(leaving?.getBoundingClientRect().height).toBe(0);
    expect(getComputedStyle(leaving ?? document.body).opacity).toBe("0");
    await expect.poll(alert).toBeNull();
  });

  it("comes back as it was when it is shown again on the way", async () => {
    const height = await dismissed("400ms");
    await userEvent.click(get("before"));
    await expect.poll(() => alert()?.dataset.state).toBe("open");
    expect(alert()?.inert).toBe(false);
    expect(alert()?.style.getPropertyValue("--ui-alert-height")).toBe("");
    expect(alert()?.getBoundingClientRect().height).toBe(height);
    await expect.poll(() => getComputedStyle(alert() ?? document.body).opacity).toBe("1");
    expect(alert()).not.toBeNull();
  });

  it("is removed at once where nothing moves, as with reduced motion", async () => {
    await dismissed("0s");
    await expect.poll(alert).toBeNull();
    expect(get("state").textContent).toBe("false");
  });
});
