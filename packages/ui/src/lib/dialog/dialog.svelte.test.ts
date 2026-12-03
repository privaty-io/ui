import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { pointerAway, silence } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { dialogPage } from "./dialog.fixture.js";

type Changed = (open: boolean, detail: { reason: string }) => void;

// Unmounted first: under a modal that is still open, nothing can be hovered.
afterEach(async () => {
  vi.restoreAllMocks();
  cleanup();
  await pointerAway();
});

describe("Dialog and its trigger", () => {
  it("opens from the trigger into the top layer, named and described, with its parts", async () => {
    const page = await dialogPage({ footed: true, dialog: { description: "Shown to everyone" } });
    const trigger = page.get("trigger");
    expect(trigger.getAttribute("aria-haspopup")).toBe("dialog");
    expect(page.root()).toBeNull();

    await userEvent.click(trigger);
    const [surface] = page.surfaces();
    expect(surface.getAttribute("role")).toBe("dialog");
    expect(surface.getAttribute("aria-modal")).toBe("true");
    expect(surface.dataset.size).toBe("md");
    const title = page.part("title");
    expect(title?.tagName).toBe("H2");
    expect(surface.getAttribute("aria-labelledby")).toBe(title?.id);
    expect(surface.getAttribute("aria-describedby")).toBe(page.part("description")?.id);
    expect(page.part("backdrop")?.matches(":popover-open")).toBe(true);
    expect(page.part("close")?.getAttribute("aria-label")).toBe("Close");
    expect(page.part("body")?.contains(page.get("first"))).toBe(true);
    expect(page.part("footer")?.contains(page.get("save"))).toBe(true);
  });

  it("opens and closes through the binding, and reports nothing for it", async () => {
    const onopenchange = vi.fn<Changed>();
    const page = await dialogPage({ dialog: { onopenchange } });
    page.set(true);
    await expect.poll(() => page.surfaces()).toHaveLength(1);
    page.set(false);
    await expect.poll(() => page.root()).toBeNull();
    expect(onopenchange).not.toHaveBeenCalled();
  });

  it("stays open when the binding refuses the close", async () => {
    const onopenchange = vi.fn<Changed>();
    const page = await dialogPage({ refuse: true, dialog: { onopenchange } });
    await userEvent.click(page.get("trigger"));
    onopenchange.mockClear();
    await userEvent.keyboard("{Escape}");
    await userEvent.click(page.get("done"));
    expect(page.surfaces()).toHaveLength(1);
    expect(onopenchange).not.toHaveBeenCalled();
  });
});

describe("Dialog and what closes it", () => {
  it("reports each cause with its reason", async () => {
    const onopenchange = vi.fn<Changed>();
    const page = await dialogPage({ dialog: { onopenchange } });
    const open = async (): Promise<void> => {
      await userEvent.click(page.get("trigger"));
      await expect.poll(() => page.surfaces()).toHaveLength(1);
    };
    const closed = async (): Promise<void> => {
      await expect.poll(() => page.root()).toBeNull();
    };

    await open();
    await userEvent.keyboard("{Escape}");
    await closed();
    await open();
    await userEvent.click(page.part("backdrop") ?? document.body, { position: { x: 5, y: 5 } });
    await closed();
    await open();
    await userEvent.click(page.part("close") ?? document.body);
    await closed();
    await open();
    await userEvent.click(page.get("done"));
    await closed();

    const closes = onopenchange.mock.calls.filter(([to]) => !to).map(([, detail]) => detail.reason);
    expect(closes).toEqual(["escape", "outside-press", "close-button", "close-button"]);
    expect(onopenchange.mock.calls.filter(([to]) => to)).toHaveLength(4);
  });

  it.for([
    ["closeOnEscape", "escape"],
    ["closeOnOutsidePress", "press"],
  ] as const)("stays open with %s off", async ([prop, cause]) => {
    const page = await dialogPage({ dialog: { [prop]: false } });
    await userEvent.click(page.get("trigger"));
    if (cause === "escape") await userEvent.keyboard("{Escape}");
    else
      await userEvent.click(page.part("backdrop") ?? document.body, { position: { x: 5, y: 5 } });
    expect(page.surfaces()).toHaveLength(1);
  });
});

describe("Dialog and what it warns about", () => {
  it("has no close button with closeButton off, and warns when nothing closes it", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const off = { closeButton: false, closeOnEscape: false, closeOnOutsidePress: false };
    const page = await dialogPage({ content: "text", dialog: off });
    page.set(true);
    await expect.poll(() => page.surfaces()).toHaveLength(1);
    expect(page.part("close")).toBeNull();
    expect(warn.mock.calls.flat().join(" ")).toContain("nothing closes it");
  });

  it("warns when it has no name", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const page = await dialogPage({ dialog: { title: undefined } });
    page.set(true);
    await expect.poll(() => page.surfaces()).toHaveLength(1);
    expect(warn.mock.calls.flat().join(" ")).toContain("Dialog: no name");
  });
});
