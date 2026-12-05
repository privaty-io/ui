import { afterEach, describe, expect, it } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { markup, pointerAway, wait } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { dialogPage } from "./dialog.fixture.js";

afterEach(async () => {
  cleanup();
  await pointerAway();
});

describe("Dialog and where focus goes when it opens", () => {
  it("goes to the first control of the content, past the close button", async () => {
    const page = await dialogPage();
    await userEvent.click(page.get("trigger"));
    expect(document.activeElement).toBe(page.get("first"));
  });

  it("goes to the close button when nothing else takes it, and to the surface without one", async () => {
    const page = await dialogPage({ content: "text" });
    await userEvent.click(page.get("trigger"));
    expect(document.activeElement).toBe(page.part("close"));
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => page.root()).toBeNull();

    await page.rerender({ content: "text", dialog: { closeButton: false } });
    await userEvent.click(page.get("trigger"));
    expect(document.activeElement).toBe(page.surfaces()[0]);
  });

  it("goes to the element marked autofocus, or where it is told", async () => {
    const marked = markup(
      '<div><button>One</button><button autofocus data-test="marked">Two</button></div>',
    );
    const page = await dialogPage({ dialog: { children: marked } });
    await userEvent.click(page.get("trigger"));
    expect(document.activeElement).toBe(page.get("marked"));
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => page.root()).toBeNull();

    await page.rerender({ dialog: { initialFocus: () => page.part("title") } });
    await userEvent.click(page.get("trigger"));
    expect(document.activeElement).not.toBe(page.get("first"));
  });
});

describe("Dialog and Tab", () => {
  it("cycles through what is inside, both ways", async () => {
    const page = await dialogPage();
    await userEvent.click(page.get("trigger"));
    page.get("done").focus();
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(page.part("close"));
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
    expect(document.activeElement).toBe(page.get("done"));
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
    expect(document.activeElement).toBe(page.get("first"));
  });

  it("comes back inside from nowhere", async () => {
    const page = await dialogPage();
    await userEvent.click(page.get("trigger"));
    page.get("first").blur();
    expect(document.activeElement).toBe(document.body);
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(page.part("close"));
  });

  it("keeps focus inside when what had it is taken away", async () => {
    const page = await dialogPage();
    await userEvent.click(page.get("trigger"));
    expect(document.activeElement).toBe(page.get("first"));
    await page.rerender({ content: "text" });
    await expect.poll(() => document.activeElement).toBe(page.surfaces()[0]);
  });
});

describe("Dialog and where focus goes when it closes", () => {
  it("returns to the trigger as the dialog starts to leave, which takes no key before it has left", async () => {
    // Long enough for two keys on a machine under load: a key that comes after the dialog
    // has left opens it again, as it should.
    const page = await dialogPage({ duration: "800ms" });
    await userEvent.click(page.get("trigger"));
    await expect
      .poll(() => getComputedStyle(page.surfaces()[0] ?? document.body).opacity)
      .toBe("1");
    await userEvent.keyboard("{Escape}");
    // Never on the body for the way out: a screen reader says "blank" of that.
    expect(document.activeElement).toBe(page.get("trigger"));
    expect(page.root()).not.toBeNull();
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard(" ");
    await wait(40);
    expect(page.state()).toBe("false false false");
    await expect.poll(() => page.root()).toBeNull();
    expect(document.activeElement).toBe(page.get("trigger"));
    expect(page.state()).toBe("false false false");
    await userEvent.keyboard("{Enter}");
    expect(page.state()).toBe("true false false");
  });

  it.for(["close", "backdrop"])("returns after a press on the %s", async (what) => {
    const page = await dialogPage();
    await userEvent.click(page.get("trigger"));
    const target = page.part(what) ?? document.body;
    await userEvent.click(target, what === "backdrop" ? { position: { x: 5, y: 5 } } : {});
    await expect.poll(() => document.activeElement).toBe(page.get("trigger"));
  });

  it("is left alone with returnFocus off", async () => {
    const page = await dialogPage({ dialog: { returnFocus: false } });
    await userEvent.click(page.get("trigger"));
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => page.root()).toBeNull();
    expect(document.activeElement).not.toBe(page.get("trigger"));
  });
});

describe("Dialog and the focus ring", () => {
  it("shows it for focus the keyboard caused, going in and coming back", async () => {
    const page = await dialogPage({ content: "text" });
    page.get("trigger").focus();
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => document.activeElement).toBe(page.part("close"));
    expect(page.part("close")?.matches(":focus-visible")).toBe(true);
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => document.activeElement).toBe(page.get("trigger"));
    expect(page.get("trigger").matches(":focus-visible")).toBe(true);
  });

  it("does not show it for focus a press caused", async () => {
    const page = await dialogPage({ content: "text" });
    await userEvent.click(page.get("trigger"));
    expect(document.activeElement).toBe(page.part("close"));
    expect(page.part("close")?.matches(":focus-visible")).toBe(false);
    await userEvent.click(page.part("close") ?? document.body);
    await expect.poll(() => document.activeElement).toBe(page.get("trigger"));
    expect(page.get("trigger").matches(":focus-visible")).toBe(false);
  });

  it("shows it on a text field whatever opened the dialog, as a press on the field does", async () => {
    const page = await dialogPage();
    await userEvent.click(page.get("trigger"));
    expect(document.activeElement).toBe(page.get("first"));
    expect(page.get("first").matches(":focus-visible")).toBe(true);
  });
});
