import { afterEach, describe, expect, it } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { pointerAway } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { sheetPage } from "./sheet.fixture.js";

afterEach(async () => {
  cleanup();
  await pointerAway();
});

// What the frame of every modal does for its body. Safari makes no tab stop of a scroller, and
// a body of text alone could not be scrolled from the keyboard there.
describe("the body of a modal that scrolls", () => {
  it("is a tab stop named by the title while nothing in it takes focus", async () => {
    const page = await sheetPage({ content: "text", footed: true });
    const body = page.get("body");
    await expect.poll(() => body.getAttribute("tabindex")).toBe("0");
    expect("scrollStop" in body.dataset).toBe(true);
    expect(body.getAttribute("role")).toBe("group");
    expect(body.getAttribute("aria-labelledby")).toBe(page.get("title").id);
  });

  it("leaves the first focus where it was, and stands in the order of the keys", async () => {
    const page = await sheetPage({ content: "text", footed: true });
    const body = page.get("body");
    await expect.poll(() => body.getAttribute("tabindex")).toBe("0");
    expect(document.activeElement).toBe(page.get("done"));
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
    expect(document.activeElement).toBe(body);
    expect(getComputedStyle(body).outlineWidth).not.toBe("0px");
    await userEvent.keyboard("{Shift>}{Tab}{/Shift}");
    expect(document.activeElement).toBe(page.get("close"));
  });

  it("is no stop while something in it is one, or while it does not scroll", async () => {
    const long = await sheetPage({ content: "long", footed: true });
    const scrolls = long.get("body");
    await expect.poll(() => "overflowBottom" in scrolls.dataset).toBe(true);
    expect([scrolls.hasAttribute("tabindex"), scrolls.hasAttribute("role")]).toEqual([
      false,
      false,
    ]);
    cleanup();
    const short = await sheetPage({ footed: true });
    await userEvent.keyboard("{Tab}");
    expect(short.get("body").hasAttribute("tabindex")).toBe(false);
  });

  it("stops being one when its content comes to hold a stop", async () => {
    const page = await sheetPage({ content: "text", footed: true });
    const body = page.get("body");
    await expect.poll(() => body.getAttribute("tabindex")).toBe("0");
    await page.rerender({ content: "long", footed: true });
    await expect.poll(() => body.hasAttribute("tabindex")).toBe(false);
    expect([body.hasAttribute("role"), body.hasAttribute("aria-labelledby")]).toEqual([
      false,
      false,
    ]);
    expect("scrollStop" in body.dataset).toBe(false);
  });
});
