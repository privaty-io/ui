import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "vitest-browser-svelte";
import type { NavPage } from "../nav-list/nav-list.fixture.js";
import Nav from "../nav-list/nav-list.fixture.svelte";
import { box, marked, part, px, silence } from "../testing/page.fixture.js";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const show = (given: NavPage = {}): ReturnType<typeof render> => render(Nav, given);
const label = (name: string): HTMLElement => part("nav-group.label", marked(name));
const list = (name: string): HTMLElement => part("nav-group.list", marked(name));

describe("a group of navigation items", () => {
  it("names its list by its label, which stands above its items", async () => {
    await show({ groups: true });
    const group = marked("admin");
    expect([group.tagName, group.dataset.ui, group.parentElement]).toEqual([
      "LI",
      "nav-group",
      part("nav-list.list"),
    ]);
    expect([list("admin").tagName, list("admin").children.length]).toEqual(["UL", 2]);
    expect(list("admin").getAttribute("aria-labelledby")).toBe(label("admin").id);
    expect([label("admin").textContent.trim(), label("admin").tagName]).toEqual(["Admin", "DIV"]);
    expect(box(label("admin")).bottom).toBeLessThanOrEqual(box(marked("users")).top);
    // Set off from what comes before it.
    expect(px(getComputedStyle(group).marginTop)).toBeGreaterThan(0);
    // A label may be a snippet.
    expect(label("reports").querySelector("em")?.textContent).toBe("Reports");
  });

  it("is a line in a collapsed sidebar, and named still", async () => {
    await show({ groups: true, collapsed: true });
    const group = marked("admin");
    expect("collapsed" in group.dataset).toBe(true);
    expect([box(label("admin")).width <= 1, label("admin").textContent.trim()]).toEqual([
      true,
      "Admin",
    ]);
    expect(list("admin").getAttribute("aria-labelledby")).toBe(label("admin").id);
    expect(px(getComputedStyle(group).borderTopWidth)).toBeGreaterThan(0);
  });

  it("is not there while it holds no item", async () => {
    const page = await show({ empty: true });
    expect(getComputedStyle(marked("nothing")).display).toBe("none");
    await page.rerender({ empty: true, stray: true });
    expect(getComputedStyle(marked("nothing")).display).not.toBe("none");
  });

  it("lets its items stand in the row of a horizontal list, and says so", async () => {
    const warned = vi.spyOn(console, "warn").mockImplementation(silence);
    await show({ groups: true, orientation: "horizontal" });
    expect(document.querySelector('[data-ui="nav-group"]')).toBeNull();
    expect(marked("users").closest("ul")).toBe(part("nav-list.list"));
    await expect
      .poll(() =>
        warned.mock.calls.some((call) => /NavGroup: a group in a/u.test(String(call.at(0)))),
      )
      .toBe(true);
  });
});
