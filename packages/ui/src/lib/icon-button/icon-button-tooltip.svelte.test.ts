import Plus from "@lucide/svelte/icons/plus";
import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { parts, pointerAway, stage, wait } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import IconButton from "./icon-button.svelte";
import type { IconButtonProps } from "./types.js";

afterEach(pointerAway);

async function iconButtons(instances: Partial<IconButtonProps>[]): Promise<HTMLElement[]> {
  const props = instances.map((instance) => ({ icon: Plus, label: "Add row", ...instance }));
  const { container } = await stage(IconButton, props);
  return parts(container, "icon-button");
}

function bubbles(): string[] {
  const shown = document.querySelectorAll('[data-ui="tooltip"]:popover-open[data-state="open"]');
  return [...shown].map((bubble) => bubble.textContent.trim());
}

// Focus the way Tab brings it, so that the button shows its ring.
async function tabInto(first: HTMLElement): Promise<void> {
  const before = document.createElement("button");
  first.before(before);
  before.focus();
  await userEvent.keyboard("{Tab}");
  before.remove();
}

describe("IconButton and its tooltip", () => {
  it("shows its label on keyboard focus, and is not described by it a second time", async () => {
    const [button] = await iconButtons([{}]);
    await tabInto(button);
    expect(document.activeElement).toBe(button);
    expect(bubbles()).toEqual(["Add row"]);
    expect(button.getAttribute("aria-label")).toBe("Add row");
    expect(button.hasAttribute("aria-describedby")).toBe(false);
    expect(button.hasAttribute("aria-description")).toBe(false);
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => bubbles()).toEqual([]);
  });

  it("shows it after the pointer has rested on it, with the timing of config", async () => {
    const [button] = await iconButtons([{}]);
    await userEvent.hover(button);
    await expect.poll(() => bubbles()).toEqual(["Add row"]);
    await userEvent.click(button);
    await expect.poll(() => bubbles()).toEqual([]);
  });

  it.for([{ tooltip: false }, { disabled: true }])("shows nothing with %j", async (props) => {
    const [button] = await iconButtons([props]);
    await userEvent.hover(button, { force: true });
    await tabInto(button);
    await wait(30);
    expect(bubbles()).toEqual([]);
    expect(document.querySelector('[data-ui="tooltip"]')).toBeNull();
  });
});
