import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { byId, pointerAway, silence, stage, text } from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import { type Changed, collapsiblePage } from "./collapsible.fixture.js";
import Collapsible from "./collapsible.svelte";

afterEach(async () => {
  vi.restoreAllMocks();
  await pointerAway();
});

describe("Collapsible", () => {
  it("opens and closes with its trigger, which says which it is and what it controls", async () => {
    const onopenchange = vi.fn<Changed>();
    const page = await collapsiblePage({ onopenchange });
    const trigger = page.trigger();
    expect(trigger.tagName).toBe("BUTTON");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    expect(trigger.hasAttribute("aria-controls")).toBe(false);
    expect(page.content()).toBeNull();
    expect(page.root().dataset.state).toBe("closed");
    await userEvent.click(trigger);
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(byId(trigger.getAttribute("aria-controls"))).toBe(page.content());
    expect(page.content()?.previousElementSibling).toBe(trigger);
    expect(page.content()?.hasAttribute("role")).toBe(false);
    expect([page.root().dataset.state, page.content()?.dataset.state]).toEqual(["open", "open"]);
    expect(page.value()).toBe("true");
    trigger.focus();
    await userEvent.keyboard("{Enter}");
    await expect.poll(page.content).toBeNull();
    expect(page.root().dataset.state).toBe("closed");
    expect(onopenchange.mock.calls).toEqual([
      [true, { reason: "trigger" }],
      [false, { reason: "trigger" }],
    ]);
  });

  it("follows open from outside and reports nothing, and a page can refuse a change", async () => {
    const onopenchange = vi.fn<Changed>();
    const page = await collapsiblePage({ onopenchange });
    page.set(true);
    await expect.poll(page.content).not.toBeNull();
    page.set(false);
    await expect.poll(page.content).toBeNull();
    expect(onopenchange).not.toHaveBeenCalled();
    const fixed = await collapsiblePage({ refuse: true, onopenchange });
    await userEvent.click(fixed.trigger());
    expect(fixed.content()).toBeNull();
    expect(fixed.trigger().getAttribute("aria-expanded")).toBe("false");
    expect(onopenchange).not.toHaveBeenCalled();
  });
});

describe("Collapsible, its focus and its root", () => {
  it("moves focus to the trigger when it closes with focus inside, and not when it opens", async () => {
    const page = await collapsiblePage();
    await userEvent.click(page.trigger());
    expect(document.activeElement).toBe(page.trigger());
    page.field().focus();
    page.set(false);
    await expect.poll(() => document.activeElement).toBe(page.trigger());
  });

  it("gives the root what it does not know, and its `ref`", async () => {
    const rest = { title: "More", children: text("x"), "aria-label": "Extra", id: "more" };
    const staged = await stage(Collapsible, [rest], { bindRefs: true });
    const root = staged.container.querySelector('[data-ui="collapsible"]');
    expect(root?.getAttribute("aria-label")).toBe("Extra");
    expect(root?.id).toBe("more");
    expect(staged.refs()).toEqual([root]);
  });
});

describe("Collapsible that takes no press, or stays", () => {
  it("is disabled: the trigger takes no press, and open content stays and can be used", async () => {
    const onopenchange = vi.fn<Changed>();
    const page = await collapsiblePage({
      collapsible: { disabled: true },
      initial: true,
      onopenchange,
    });
    expect((page.trigger() as HTMLButtonElement).disabled).toBe(true);
    await userEvent.click(page.trigger(), { force: true });
    expect(page.content()).not.toBeNull();
    await userEvent.fill(page.field(), "still here");
    expect(page.field().value).toBe("still here");
    page.set(false);
    await expect.poll(page.content).toBeNull();
    expect(onopenchange).not.toHaveBeenCalled();
  });

  it("keeps its content in the page with keepMounted, hidden while closed, with what was in it", async () => {
    const page = await collapsiblePage({ collapsible: { keepMounted: true } });
    const content = page.content();
    expect(content?.hidden).toBe(true);
    expect(page.field().getClientRects()).toHaveLength(0);
    expect(byId(page.trigger().getAttribute("aria-controls"))).toBe(content);
    await userEvent.click(page.trigger());
    expect(content?.hidden).toBe(false);
    await userEvent.fill(page.field(), "kept");
    await userEvent.click(page.trigger());
    await expect.poll(() => content?.hidden).toBe(true);
    expect(page.content()).toBe(content);
    expect(page.field().value).toBe("kept");
  });
});

describe("Collapsible with a trigger of the page's own", () => {
  it("renders the snippet in the trigger's place with no wrapper, and gives it the wiring", async () => {
    const page = await collapsiblePage({ trigger: "own" });
    const own = page.trigger();
    expect(page.container.querySelector('[data-ui="collapsible.trigger"]')).toBeNull();
    expect(own.parentElement?.tagName).toBe("H3");
    expect(own.parentElement?.parentElement).toBe(page.root());
    expect(own.getAttribute("aria-expanded")).toBe("false");
    await userEvent.click(own);
    expect(own.textContent).toBe("Hide");
    expect(byId(own.getAttribute("aria-controls"))).toBe(page.content());
    page.field().focus();
    page.set(false);
    await expect.poll(() => document.activeElement).toBe(own);
  });

  it("says on the page's own trigger that it is disabled, and refuses its press", async () => {
    const page = await collapsiblePage({ trigger: "own", collapsible: { disabled: true } });
    expect(page.trigger().getAttribute("aria-disabled")).toBe("true");
    await userEvent.click(page.trigger(), { force: true });
    expect(page.content()).toBeNull();
    expect(page.value()).toBe("false");
  });

  it.for([
    ["none", "no trigger"],
    ["unspread", "did not spread its props"],
  ] as const)("says so when the trigger is %s", async ([trigger, message]) => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    await collapsiblePage({ trigger });
    await expect.poll(() => warn.mock.calls.flat().join(" ")).toContain(message);
  });
});
