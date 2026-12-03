import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { markup, pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { popoverPage } from "./popover.fixture.js";

afterEach(pointerAway);

describe("Popover and where focus goes when it opens", () => {
  it("goes to the first element Tab stops at", async () => {
    const page = await popoverPage();
    await userEvent.click(page.get("trigger"));
    expect(document.activeElement).toBe(page.get("first"));
  });

  it("goes to the element marked autofocus, to the panel when nothing takes it, or where it is told", async () => {
    const marked = markup(
      '<div><button>One</button><button autofocus data-test="marked">Two</button></div>',
    );
    const page = await popoverPage({ popover: { children: marked } });
    await userEvent.click(page.get("trigger"));
    expect(document.activeElement).toBe(page.get("marked"));
    await userEvent.keyboard("{Escape}");

    await page.rerender({ popover: { children: markup("<p>Only text</p>") } });
    await userEvent.click(page.get("trigger"));
    expect(document.activeElement).toBe(page.panels()[0]);
    await userEvent.keyboard("{Escape}");

    const chosen = markup('<div><button>One</button><button data-test="chosen">Two</button></div>');
    const initialFocus = (): HTMLElement | null => page.find("chosen");
    await page.rerender({ popover: { children: chosen, initialFocus } });
    await userEvent.click(page.get("trigger"));
    expect(document.activeElement).toBe(page.get("chosen"));
  });

  it("stays where it was with initialFocus none", async () => {
    const page = await popoverPage({ popover: { initialFocus: "none", closeOnFocusOut: false } });
    page.get("trigger").focus();
    await userEvent.keyboard("{Enter}");
    expect(page.panels()).toHaveLength(1);
    expect(document.activeElement).toBe(page.get("trigger"));
  });
});

describe("Popover and where focus goes when it closes", () => {
  it.for(["{Escape}", "done"])("returns to the trigger after %s", async (how) => {
    const page = await popoverPage();
    await userEvent.click(page.get("trigger"));
    if (how === "done") await userEvent.click(page.get("done"));
    else await userEvent.keyboard(how);
    await expect.poll(() => document.activeElement).toBe(page.get("trigger"));
  });

  it("stays on a control the user pressed, and returns after a press on nothing", async () => {
    const page = await popoverPage();
    await userEvent.click(page.get("trigger"));
    await userEvent.click(page.get("after"));
    await expect.poll(() => page.panels()).toHaveLength(0);
    expect(document.activeElement).toBe(page.get("after"));

    await userEvent.click(page.get("trigger"));
    await userEvent.click(page.get("state"));
    await expect.poll(() => page.panels()).toHaveLength(0);
    await expect.poll(() => document.activeElement).toBe(page.get("trigger"));
  });

  it("is left alone with returnFocus off, and when the popover is closed from script while focus is elsewhere", async () => {
    const page = await popoverPage({ popover: { returnFocus: false } });
    await userEvent.click(page.get("trigger"));
    await userEvent.keyboard("{Escape}");
    await expect.poll(() => page.panels()).toHaveLength(0);
    expect(document.activeElement).not.toBe(page.get("trigger"));

    await page.rerender({ popover: { closeOnFocusOut: false } });
    await userEvent.click(page.get("trigger"));
    page.get("before").focus();
    page.set(false);
    await expect.poll(() => page.panels()).toHaveLength(0);
    expect(document.activeElement).toBe(page.get("before"));
  });
});

describe("Popover and Tab", () => {
  it("leaves past the last element to what follows the trigger, and closes", async () => {
    const page = await popoverPage();
    await userEvent.click(page.get("trigger"));
    page.get("done").focus();
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(page.get("after"));
    await expect.poll(() => page.state()).toBe("false false");
  });

  it("goes back to the trigger before the first element, and stays open there", async () => {
    const page = await popoverPage();
    await userEvent.click(page.get("trigger"));
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
    expect(document.activeElement).toBe(page.get("trigger"));
    expect(page.state()).toBe("true false");
    await userEvent.keyboard("{Tab}");
    expect(document.activeElement).toBe(page.get("first"));
  });
});
