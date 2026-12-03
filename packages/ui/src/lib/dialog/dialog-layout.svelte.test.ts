import { afterEach, describe, expect, it } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { dialogPage } from "./dialog.fixture.js";

afterEach(async () => {
  cleanup();
  await pointerAway();
});

const widths = { sm: 384, md: 512, lg: 768 } as const;

describe("Dialog, its size and place", () => {
  it.for(["sm", "md", "lg"] as const)(
    "is as wide as %s says, or as the viewport allows",
    async (size) => {
      const page = await dialogPage({ dialog: { size } });
      page.set(true);
      await expect.poll(() => page.surfaces()).toHaveLength(1);
      const [surface] = page.surfaces();
      const box = surface.getBoundingClientRect();
      expect(surface.dataset.size).toBe(size);
      expect(box.width).toBe(Math.min(widths[size], window.innerWidth - 32));
      expect(Math.abs(box.left + box.width / 2 - window.innerWidth / 2)).toBeLessThanOrEqual(1);
      expect(Math.abs(box.top + box.height / 2 - window.innerHeight / 2)).toBeLessThanOrEqual(1);
    },
  );

  it("covers the page with its backdrop", async () => {
    const page = await dialogPage();
    page.set(true);
    await expect.poll(() => page.surfaces()).toHaveLength(1);
    const box = page.part("backdrop")?.getBoundingClientRect();
    expect([box?.left, box?.top]).toEqual([0, 0]);
    expect([box?.width, box?.height]).toEqual([window.innerWidth, window.innerHeight]);
  });
});

describe("Dialog and what is inside it", () => {
  it("leaves Enter in a field to the field's form, and a footer button submits by its form attribute", async () => {
    const page = await dialogPage({ footed: true });
    await userEvent.click(page.get("trigger"));
    await userEvent.fill(page.get("first"), "Ada");
    await userEvent.keyboard("{Enter}");
    expect(page.get("submitted").textContent).toBe("Ada");
    expect(page.surfaces()).toHaveLength(1);
    await userEvent.fill(page.get("first"), "Grace");
    await userEvent.click(page.get("save"));
    expect(page.get("submitted").textContent).toBe("Grace");
  });

  it("has nothing in the page while closed, unless it is kept", async () => {
    const page = await dialogPage({ dialog: { keepMounted: true } });
    await expect.poll(() => page.root()).not.toBeNull();
    const surface = page.root();
    expect(surface?.closest(":popover-open")).toBeNull();
    expect(surface?.inert).toBe(true);
    expect(surface?.getClientRects()).toHaveLength(0);
    expect(getComputedStyle(page.part("backdrop") ?? document.body).display).toBe("none");
    await userEvent.click(page.get("trigger"));
    await userEvent.fill(page.get("first"), "kept");
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => surface?.closest(":popover-open")).toBeNull();
    expect((page.get("first") as HTMLInputElement).value).toBe("kept");
  });
});
