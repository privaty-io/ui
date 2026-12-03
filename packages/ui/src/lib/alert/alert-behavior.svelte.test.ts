import { beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import {
  announced,
  clearAnnouncements,
  part,
  stage,
  text,
  wait,
} from "../testing/stage.fixture.js";
import "../testing/tailwind.css";
import Bound from "./alert.fixture.svelte";
import Alert from "./alert.svelte";

type Rendered = Awaited<ReturnType<typeof render>>;

function marked(screen: Rendered, name: string): HTMLElement {
  const found = screen.container.querySelector<HTMLElement>(`[data-test="${name}"]`);
  if (!found) throw new Error(`nothing marked ${name}`);
  return found;
}

function alertIn(screen: Rendered): HTMLElement | null {
  return screen.container.querySelector<HTMLElement>('[data-ui="alert"]');
}

beforeEach(() => {
  clearAnnouncements();
});

describe("Alert and the announcer", () => {
  // First in the file on purpose: it needs a page that has only now been rendered.
  it("is read where it stands when it is there from the start", async () => {
    await stage(Alert, [{ title: "Your trial ends soon", tone: "critical" }]);
    await wait(250);
    expect(announced("polite")).toEqual([]);
    expect(announced("assertive")).toEqual([]);
  });

  it("is announced politely when it appears later", async () => {
    await stage(Alert, [{ title: "Saved", children: text("All changes are stored.") }]);
    await expect.poll(() => announced("polite")).toEqual(["Saved. All changes are stored."]);
    expect(announced("assertive")).toEqual([]);
  });

  it("interrupts when it is critical", async () => {
    await stage(Alert, [{ tone: "critical", title: "Could not save!", children: text("Retry.") }]);
    await expect.poll(() => announced("assertive")).toEqual(["Could not save! Retry."]);
    expect(announced("polite")).toEqual([]);
  });

  it("is announced the way politeness says, or not at all", async () => {
    await stage(Alert, [
      { title: "Now", politeness: "assertive" },
      { title: "Later", tone: "critical", politeness: "polite" },
      { title: "Never", politeness: "off" },
    ]);
    await expect.poll(() => announced("assertive")).toEqual(["Now"]);
    expect(announced("polite")).toEqual(["Later"]);
  });
});

describe("a dismissible Alert", () => {
  it("has a close button with a name, and leaves when it is pressed", async () => {
    const onopenchange = vi.fn();
    const screen = await stage(Alert, [{ title: "Tip", dismissible: true, onopenchange }]);
    const close = part(screen.container, "alert.close");
    expect(close.getAttribute("type")).toBe("button");
    await expect.element(screen.getByRole("button", { name: "Dismiss" })).toBeInTheDocument();
    close.click();
    await expect.poll(() => alertIn(screen)).toBeNull();
    expect(onopenchange.mock.calls).toEqual([[false, { reason: "close-button" }]]);
  });

  it("renders nothing while it is closed", async () => {
    const screen = await stage(Alert, [{ title: "Tip", open: false }]);
    expect(alertIn(screen)).toBeNull();
  });

  it("writes to what it is bound to, and comes back when that is set again", async () => {
    const screen = await render(Bound);
    const state = marked(screen, "state");
    expect(state.textContent).toBe("undefined");
    part(screen.container, "alert.close").click();
    await expect.poll(() => state.textContent).toBe("false");
    await expect.poll(() => alertIn(screen)).toBeNull();

    clearAnnouncements();
    marked(screen, "before").click();
    await expect.poll(() => alertIn(screen)).not.toBeNull();
    // Each time it appears after the page has loaded, it is announced.
    await expect.poll(() => announced("polite")).toEqual(["Tip. Paste a spreadsheet."]);
  });

  it("stays when the binding refuses the dismissal", async () => {
    const onopenchange = vi.fn();
    const screen = await render(Bound, { refuse: true, onopenchange });
    const close = part(screen.container, "alert.close");
    close.focus();
    close.click();
    await expect.poll(() => onopenchange.mock.calls.length).toBe(1);
    expect(alertIn(screen)).not.toBeNull();
    expect(document.activeElement).toBe(close);
  });
});

describe("a dismissed Alert and focus", () => {
  it("hands focus to what comes next when it had it", async () => {
    const screen = await render(Bound);
    const close = part(screen.container, "alert.close");
    close.focus();
    close.click();
    await expect.poll(() => alertIn(screen)).toBeNull();
    expect(document.activeElement).toBe(marked(screen, "after"));
  });

  it("hands focus to what came before when nothing follows", async () => {
    const screen = await render(Bound, { last: true });
    const close = part(screen.container, "alert.close");
    close.focus();
    close.click();
    await expect.poll(() => alertIn(screen)).toBeNull();
    expect(document.activeElement).toBe(marked(screen, "before"));
  });

  it("leaves focus alone when it did not have it", async () => {
    const screen = await render(Bound);
    const before = marked(screen, "before");
    before.focus();
    part(screen.container, "alert.close").click();
    await expect.poll(() => alertIn(screen)).toBeNull();
    expect(document.activeElement).toBe(before);
  });
});
