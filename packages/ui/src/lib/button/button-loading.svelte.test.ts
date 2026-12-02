import Plus from "@lucide/svelte/icons/plus";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import {
  announced,
  announcerReady,
  clearAnnouncements,
  part,
  parts,
  pointerAway,
  stage,
  text,
  wait,
} from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Button from "./button.svelte";
import type { ButtonProps } from "./types.js";

// A short spinner delay keeps these tests fast; the token is read where the button stands.
const quick = "--ui-delay-spinner: 40ms";

async function button(props: Partial<ButtonProps> = {}): Promise<HTMLElement> {
  const { container } = await stage(Button, [{ children: text("Save"), style: quick, ...props }]);
  return part(container, "button");
}

function deferred(): PromiseWithResolvers<void> {
  return Promise.withResolvers<void>();
}

beforeAll(announcerReady);

beforeEach(() => {
  clearAnnouncements();
});

afterEach(async () => {
  vi.restoreAllMocks();
  await pointerAway();
});

describe("a loading Button", () => {
  it("says it is busy, stays focusable, and keeps its name", async () => {
    const element = await button({ loading: true });
    expect(element.getAttribute("aria-busy")).toBe("true");
    expect(element.getAttribute("aria-disabled")).toBe("true");
    expect(element.dataset.loading).toBe("");
    expect(element.matches(":disabled")).toBe(false);
    element.focus();
    expect(document.activeElement).toBe(element);
    expect(part(element, "button.label").textContent.trim()).toBe("Save");
  });

  it("ignores presses from the pointer and the keyboard", async () => {
    const onclick = vi.fn();
    const element = await button({ loading: true, onclick });
    // Forced: the browser driver would otherwise wait for the button to stop being disabled.
    await userEvent.click(element, { force: true });
    element.focus();
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard(" ");
    expect(onclick).not.toHaveBeenCalled();
  });

  it("does not submit a form", async () => {
    const onsubmit = vi.fn((event: Event) => {
      event.preventDefault();
    });
    const { container } = await stage(Button, [
      { children: text("Send"), type: "submit" as const, loading: true, form: "target" },
      { children: text("Send"), type: "submit" as const, form: "target" },
    ]);
    const form = document.createElement("form");
    form.id = "target";
    form.addEventListener("submit", onsubmit);
    container.append(form);
    const [loading, ready] = parts(container, "button");

    loading.click();
    expect(onsubmit).not.toHaveBeenCalled();
    ready.click();
    expect(onsubmit).toHaveBeenCalledTimes(1);
  });
});

describe("a loading Button and its spinner", () => {
  it("keeps its width, with the spinner over a label that is still there", async () => {
    const { container, rerender } = await stage(Button, [{ children: text("Save changes") }]);
    const element = part(container, "button");
    const width = element.getBoundingClientRect().width;

    await rerender({ instances: [{ children: text("Save changes"), loading: true }] });
    const spinner = part(element, "button.spinner");
    expect(element.getBoundingClientRect().width).toBe(width);
    expect(spinner.dataset.centered).toBe("");
    expect(getComputedStyle(part(element, "button.label")).opacity).toBe("0");
    expect(spinner.querySelector('[data-ui="spinner"]')?.getAttribute("aria-hidden")).toBe("true");
    expect(spinner.querySelector('[data-ui="spinner.label"]')).toBeNull();
  });

  it("puts the spinner in the leading icon's place when there is one", async () => {
    const element = await button({ loading: true, icon: Plus });
    expect(part(element, "button.spinner").dataset.centered).toBeUndefined();
    expect(element.querySelector('[data-ui="button.icon"]')).toBeNull();
    expect(getComputedStyle(part(element, "button.label")).opacity).toBe("1");
  });
});

describe("a loading Button and the announcer", () => {
  it("is announced with its name once the spinner delay has passed", async () => {
    await button({ loading: true });
    await expect.poll(() => announced()).toEqual(["Save: Loading"]);
  });

  it("still knows its own name after the props spread onto it have changed", async () => {
    const { rerender } = await stage(Button, [{ children: text("Save"), style: quick }]);
    await rerender({ instances: [{ children: text("Save"), style: quick, loading: true }] });
    await expect.poll(() => announced()).toEqual(["Save: Loading"]);
  });

  it("is announced by its aria-label, and in the words of config", async () => {
    const { container } = await stage(
      Button,
      [{ children: text("+"), "aria-label": "Add row", loading: true, style: quick }],
      { config: { labels: { button: { loading: "Arbejder" } } } },
    );
    expect(part(container, "button")).toBeTruthy();
    await expect.poll(() => announced()).toEqual(["Add row: Arbejder"]);
  });
});

describe("a Button whose handler returns a promise", () => {
  it("is busy from the first moment and ignores a second press", async () => {
    const action = deferred();
    const onclick = vi.fn(() => action.promise);
    const element = await button({ onclick });

    element.click();
    element.click();
    await expect.poll(() => element.getAttribute("aria-busy")).toBe("true");
    expect(onclick).toHaveBeenCalledTimes(1);
    expect(element.getAttribute("aria-disabled")).toBe("true");
    // Busy, and not yet worth a spinner.
    expect(element.querySelector('[data-ui="button.spinner"]')).toBeNull();
    expect(getComputedStyle(element).opacity).toBe("1");

    action.resolve();
    await expect.poll(() => element.hasAttribute("aria-busy")).toBe(false);
    element.click();
    expect(onclick).toHaveBeenCalledTimes(2);
  });

  it("shows the spinner and announces only when the action outlasts the delay", async () => {
    const slow = deferred();
    const element = await button({ onclick: () => slow.promise });
    element.click();
    await expect.poll(() => element.querySelector('[data-ui="button.spinner"]')).not.toBeNull();
    await expect.poll(() => announced()).toEqual(["Save: Loading"]);
    slow.resolve();
    await expect.poll(() => element.querySelector('[data-ui="button.spinner"]')).toBeNull();
  });

  it("shows and announces nothing for an action that finishes sooner", async () => {
    const element = await button({ onclick: () => Promise.resolve() });
    element.click();
    await wait(120);
    expect(element.querySelector('[data-ui="button.spinner"]')).toBeNull();
    expect(element.hasAttribute("aria-busy")).toBe(false);
    expect(announced()).toEqual([]);
  });
});

describe("a Button whose handler fails or is loading too", () => {
  it("returns to normal when the promise rejects, and the rejection reaches the page", async () => {
    const failure = new Error("could not save");
    const reasons: unknown[] = [];
    const listener = (event: PromiseRejectionEvent): void => {
      reasons.push(event.reason);
      // Seen here, so the test run does not report it as its own failure.
      event.preventDefault();
      event.stopImmediatePropagation();
    };
    window.addEventListener("unhandledrejection", listener, { capture: true });
    const action = deferred();
    const element = await button({ onclick: () => action.promise });

    element.click();
    await expect.poll(() => element.getAttribute("aria-busy")).toBe("true");
    action.reject(failure);

    await expect.poll(() => reasons).toEqual([failure]);
    expect(element.hasAttribute("aria-busy")).toBe(false);
    window.removeEventListener("unhandledrejection", listener, { capture: true });
  });

  it("shows the spinner at once when loading is set as well", async () => {
    const action = deferred();
    const element = await button({ loading: true, onclick: () => action.promise });
    expect(element.querySelector('[data-ui="button.spinner"]')).not.toBeNull();
    action.resolve();
    await action.promise;
  });
});
