import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import {
  announced,
  announcerReady,
  clearAnnouncements,
  pointerAway,
  stage,
  wait,
} from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Bound from "./switch-bound.fixture.svelte";
import { inputOf, shown, switches } from "./switch.fixture.js";
import Switch from "./switch.svelte";
import type { SwitchProps } from "./types.js";

type Change = NonNullable<SwitchProps["oncheckedchange"]>;

// A short spinner delay keeps these tests fast; the token is read where the switch stands.
const quick = "--ui-delay-spinner: 40ms";

function deferred(): PromiseWithResolvers<void> {
  return Promise.withResolvers<void>();
}

function spinnerOf(root: ParentNode): Element | null {
  return root.querySelector('[data-ui="switch.spinner"]');
}

// When the spinner came, by the clock. A press can take a busy browser longer than the delay,
// so "not yet" cannot be asked after one.
function spinnerSeen(root: Element): () => number | null {
  let at: number | null = null;
  const observer = new MutationObserver(() => {
    if (spinnerOf(root)) at ??= performance.now();
  });
  observer.observe(root, { childList: true, subtree: true });
  return () => at;
}

async function saving(control: Partial<SwitchProps> = {}, initial = false) {
  const save = deferred();
  const pressed: number[] = [];
  const oncheckedchange = vi.fn<Change>(() => {
    pressed.push(performance.now());
    return save.promise;
  });
  const screen = await render(Bound, {
    initial,
    control: { style: quick, oncheckedchange, ...control },
  });
  const input = inputOf(screen.container);
  return { save, oncheckedchange, input, container: screen.container, pressed };
}

/** Collects the rejections that reach the page, so that the test run does not report them. */
function rejections(): { reasons: unknown[]; stop: () => void } {
  const reasons: unknown[] = [];
  const listener = (event: PromiseRejectionEvent): void => {
    reasons.push(event.reason);
    event.preventDefault();
    event.stopImmediatePropagation();
  };
  window.addEventListener("unhandledrejection", listener, { capture: true });
  return {
    reasons,
    stop: () => {
      window.removeEventListener("unhandledrejection", listener, { capture: true });
    },
  };
}

beforeAll(announcerReady);

beforeEach(() => {
  clearAnnouncements();
});

afterEach(async () => {
  vi.restoreAllMocks();
  await pointerAway();
});

describe("a Switch whose handler returns a promise", () => {
  it("moves at once, and says it is busy until the promise settles", async () => {
    const { save, input, container } = await saving();
    await userEvent.click(input);
    expect(input.checked).toBe(true);
    expect(shown(container)).toBe("true");
    expect(input.getAttribute("aria-busy")).toBe("true");
    expect(input.getAttribute("aria-disabled")).toBe("true");
    expect(input.disabled).toBe(false);
    expect(input.closest<HTMLElement>('[data-ui="switch"]')?.dataset.loading).toBe("");
    save.resolve();
    await expect.poll(() => input.hasAttribute("aria-busy")).toBe(false);
    expect(input.hasAttribute("aria-disabled")).toBe(false);
    expect(input.checked).toBe(true);
  });

  it("keeps focus and takes no press while it is busy", async () => {
    const { save, oncheckedchange, input } = await saving();
    await userEvent.click(input);
    // Forced: the browser driver would otherwise wait for the switch to stop being disabled.
    await userEvent.click(input, { force: true });
    input.focus();
    await userEvent.keyboard(" ");
    expect(document.activeElement).toBe(input);
    expect(input.checked).toBe(true);
    expect(oncheckedchange).toHaveBeenCalledTimes(1);
    save.resolve();
    await expect.poll(() => input.hasAttribute("aria-busy")).toBe(false);
    await userEvent.keyboard(" ");
    expect(oncheckedchange).toHaveBeenCalledTimes(2);
  });

  it("shows the spinner only once the delay has passed, and not for a quick save", async () => {
    const slow = await saving();
    const seen = spinnerSeen(slow.container);
    await userEvent.click(slow.input);
    await expect.poll(seen).not.toBeNull();
    // The delay is 40 ms here; a browser's clock is coarser than that by a millisecond or two.
    expect((seen() ?? 0) - (slow.pressed[0] ?? 0)).toBeGreaterThanOrEqual(36);
    expect(spinnerOf(slow.container)?.querySelector("[aria-hidden=true]")).not.toBeNull();
    slow.save.resolve();
    await expect.poll(() => spinnerOf(slow.container)).toBeNull();

    const fast = await saving();
    await userEvent.click(fast.input);
    fast.save.resolve();
    await wait(80);
    expect(spinnerOf(fast.container)).toBeNull();
  });
});

describe("a Switch whose save fails", () => {
  it.for([
    [false, "not saved, still off"],
    [true, "not saved, still on"],
  ] as const)(
    "goes back to %s and says so, without reporting a change",
    async ([initial, said]) => {
      const seen = rejections();
      const failure = new Error("could not save");
      const { save, oncheckedchange, input, container } = await saving({}, initial);
      await userEvent.click(input);
      expect(input.checked).toBe(!initial);
      save.reject(failure);
      await expect.poll(() => seen.reasons).toEqual([failure]);
      expect(input.checked).toBe(initial);
      expect(shown(container)).toBe(String(initial));
      expect(input.hasAttribute("aria-busy")).toBe(false);
      expect(oncheckedchange).toHaveBeenCalledTimes(1);
      await expect.poll(() => announced()).toEqual([`Notify: ${said}`]);
      seen.stop();
    },
  );

  it("says the revert in the project's words, by the name the switch has", async () => {
    const seen = rejections();
    const save = deferred();
    const { container } = await stage(
      Switch,
      [{ checked: true, "aria-label": "Sync", oncheckedchange: () => save.promise }],
      { config: { labels: { switch: { revertedOn: "ikke gemt" } } } },
    );
    await userEvent.click(inputOf(container));
    save.reject(new Error("no"));
    await expect.poll(() => announced()).toEqual(["Sync: ikke gemt"]);
    await expect.poll(() => seen.reasons).toHaveLength(1);
    seen.stop();
  });
});

describe("a Switch that is told it is loading", () => {
  it("shows the spinner at once, says it is busy, and takes no press", async () => {
    const oncheckedchange = vi.fn<Change>();
    const [root] = await switches([{ loading: true, checked: true, oncheckedchange }]);
    const input = inputOf(root);
    expect(spinnerOf(root)).not.toBeNull();
    expect(input.getAttribute("aria-busy")).toBe("true");
    expect(root.dataset.loading).toBe("");
    await userEvent.click(input, { force: true });
    expect(input.checked).toBe(true);
    expect(oncheckedchange).not.toHaveBeenCalled();
  });

  it("is not busy for a handler that returns nothing", async () => {
    const [root] = await switches([{ oncheckedchange: vi.fn<Change>() }]);
    await userEvent.click(inputOf(root));
    expect(inputOf(root).hasAttribute("aria-busy")).toBe(false);
    expect(root.dataset.loading).toBeUndefined();
  });
});
