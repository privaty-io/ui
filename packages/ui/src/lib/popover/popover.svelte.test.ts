import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { part, pointerAway, px } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { popoverPage } from "./popover.fixture.js";

afterEach(async () => {
  vi.restoreAllMocks();
  await pointerAway();
});

describe("Popover and its trigger", () => {
  it("opens from the trigger into the top layer, as a named dialog, and closes from it", async () => {
    const page = await popoverPage();
    const trigger = page.get("trigger");
    expect(trigger.getAttribute("aria-haspopup")).toBe("dialog");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(trigger.hasAttribute("aria-controls")).toBe(false);
    expect(page.container.querySelector('[data-ui="popover"]')).toBeNull();

    await userEvent.click(trigger);
    const [panel] = page.panels();
    expect(panel.getAttribute("role")).toBe("dialog");
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(trigger.getAttribute("aria-controls")).toBe(panel.id);
    const title = part(panel, "popover.title");
    expect(panel.getAttribute("aria-labelledby")).toBe(title.id);
    expect(title.textContent.trim()).toBe("Filters");
    expect(panel.dataset.state).toBe("open");

    await userEvent.click(trigger);
    await expect.poll(() => page.container.querySelector('[data-ui="popover"]')).toBeNull();
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(page.state()).toBe("false false");
  });

  it.for(["{Enter}", " "])("toggles from the keyboard with %j", async (key) => {
    const page = await popoverPage();
    page.get("trigger").focus();
    await userEvent.keyboard(key);
    expect(page.panels()).toHaveLength(1);
  });

  it("stands beside its trigger, and says on which side", async () => {
    const page = await popoverPage({ popover: { placement: "bottom-start", offset: 6 } });
    await userEvent.click(page.get("trigger"));
    const [panel] = page.panels();
    const [at, from] = [panel.getBoundingClientRect(), page.get("trigger").getBoundingClientRect()];
    expect(panel.dataset.placement).toBe("bottom-start");
    expect(Math.abs(at.left - from.left)).toBeLessThanOrEqual(1);
    expect(Math.abs(at.top - (from.bottom + 6))).toBeLessThanOrEqual(1);
  });
});

describe("Popover and the gap to its trigger", () => {
  it("stands off its trigger by the token when it is given no offset", async () => {
    const page = await popoverPage();
    const gap = (): number => {
      const [panel] = page.panels();
      return panel.getBoundingClientRect().top - page.get("trigger").getBoundingClientRect().bottom;
    };
    await userEvent.click(page.get("trigger"));
    await expect.poll(gap).toBeCloseTo(4, 0);
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => page.panels()).toHaveLength(0);
    page.container.style.setProperty("--ui-popover-offset", "10px");
    await userEvent.click(page.get("trigger"));
    await expect.poll(gap).toBeCloseTo(10, 0);
    page.container.style.removeProperty("--ui-popover-offset");
  });
});

describe("Popover and a control at the edge of its body", () => {
  it("leaves the control room for its focus ring, and the content where the padding puts it", async () => {
    const page = await popoverPage();
    await userEvent.click(page.get("trigger"));
    const [panel] = page.panels();
    const probe = document.createElement("div");
    probe.style.width = "calc(var(--ui-focus-width) + var(--ui-focus-offset))";
    page.container.append(probe);
    const ring = probe.getBoundingClientRect().width;
    probe.remove();
    const first = page.get("first").getBoundingClientRect();
    // The body scrolls, so it clips: what it shows beside the control is the ring's room.
    const shown = part(panel, "popover.body").getBoundingClientRect();
    expect(ring).toBeGreaterThan(0);
    expect(first.left - shown.left).toBeGreaterThanOrEqual(ring);
    expect(first.top - shown.top).toBeGreaterThanOrEqual(ring);
    const style = getComputedStyle(panel);
    const inset = px(style.paddingLeft) + px(style.borderLeftWidth);
    expect(first.left - panel.getBoundingClientRect().left).toBeCloseTo(inset, 0);
  });
});

describe("Popover and its binding", () => {
  it("opens and closes through the binding, and reports nothing for it", async () => {
    const onopenchange = vi.fn();
    const page = await popoverPage({ popover: { onopenchange } });
    page.set(true);
    await expect.poll(() => page.panels()).toHaveLength(1);
    page.set(false);
    await expect.poll(() => page.panels()).toHaveLength(0);
    expect(onopenchange).not.toHaveBeenCalled();
  });

  it("stays open when the binding refuses the close, and reports nothing", async () => {
    const onopenchange = vi.fn();
    const page = await popoverPage({ refuse: true, popover: { onopenchange } });
    await userEvent.click(page.get("trigger"));
    onopenchange.mockClear();
    await userEvent.keyboard("{Escape}");
    await userEvent.click(page.get("done"));
    expect(page.panels()).toHaveLength(1);
    expect(page.state()).toBe("true false");
    expect(onopenchange).not.toHaveBeenCalled();
  });

  it("has no content in the page while closed, unless it is kept", async () => {
    const page = await popoverPage({ popover: { keepMounted: true } });
    await expect.poll(() => page.container.querySelector('[data-ui="popover"]')).not.toBeNull();
    const kept = part(page.container, "popover");
    expect(kept.matches(":popover-open")).toBe(false);
    expect(kept.inert).toBe(true);
    expect(getComputedStyle(kept).display).toBe("none");
    await userEvent.click(page.get("trigger"));
    expect(kept.matches(":popover-open")).toBe(true);
    await userEvent.fill(page.get("first"), "kept");
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => kept.matches(":popover-open")).toBe(false);
    expect((page.get("first") as HTMLInputElement).value).toBe("kept");
  });
});
