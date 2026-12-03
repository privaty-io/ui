import Bold from "@lucide/svelte/icons/bold";
import type { Component } from "svelte";
import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { parts, pointerAway, stage, text, wait } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import ToggleButton from "./toggle-button.svelte";

afterEach(pointerAway);

// The two forms of its props are a union that a partial cannot be spread onto.
const Toggle = ToggleButton as unknown as Component<Record<string, unknown>>;

async function toggles(instances: Record<string, unknown>[]): Promise<HTMLElement[]> {
  const props = instances.map((instance) => ({ icon: Bold, label: "Bold", ...instance }));
  const { container } = await stage(Toggle, props);
  return parts(container, "toggle-button");
}

function bubbles(): string[] {
  const shown = document.querySelectorAll('[data-ui="tooltip"]:popover-open[data-state="open"]');
  return [...shown].map((bubble) => bubble.textContent.trim());
}

describe("an icon-only ToggleButton and its tooltip", () => {
  it("shows its label when the pointer rests on it, and hides it for a press", async () => {
    const [button] = await toggles([{}]);
    await userEvent.hover(button);
    await expect.poll(() => bubbles()).toEqual(["Bold"]);
    expect(button.getAttribute("aria-label")).toBe("Bold");
    expect(button.hasAttribute("aria-describedby")).toBe(false);
    await userEvent.click(button);
    await expect.poll(() => bubbles()).toEqual([]);
    expect(button.getAttribute("aria-pressed")).toBe("true");
  });

  it.for([{ tooltip: false }, { disabled: true }, { children: text("Bold"), label: undefined }])(
    "shows nothing with %j",
    async (props) => {
      const [button] = await toggles([props]);
      await userEvent.hover(button, { force: true });
      await wait(380);
      expect(bubbles()).toEqual([]);
      expect(document.querySelector('[data-ui="tooltip"]')).toBeNull();
    },
  );
});
