import { createRawSnippet } from "svelte";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import {
  announced,
  announcerReady,
  clearAnnouncements,
  piecesPage,
  silence,
} from "../form/page.fixture.js";
import { backends, staged } from "../form/pieces.fixture.js";
import type { FormErrorArgs } from "./types.js";

beforeAll(announcerReady);

afterEach(() => {
  vi.restoreAllMocks();
  cleanup();
  clearAnnouncements();
});

const always = { enabledWhen: "always" } as const;

describe.for(backends)("a FormError on %s", (backend) => {
  it("is not there before an attempt, and then says what the rules hold against the form", async () => {
    const { form } = staged(backend, { ruled: true });
    const page = await piecesPage({ form, submit: always });
    await page.enter("Name", "nobody");
    await expect.poll(() => form.valid).toBe(false);
    expect([page.alert(), announced()]).toEqual([null, []]);
    await page.press(page.submit());
    await expect.poll(() => page.said()).toEqual(["Nobody cannot be saved."]);
    const alert = page.alert();
    expect([
      alert?.dataset.tone,
      alert?.getAttribute("role"),
      alert?.getAttribute("aria-live"),
    ]).toEqual(["critical", null, null]);
    expect(alert?.querySelector("ul")).toBeNull();
    // It was said as it appeared, and focus is where the press left it.
    expect([announced(), document.activeElement]).toEqual([
      ["Nobody cannot be saved."],
      page.submit(),
    ]);
  });

  it("says a message that changes while it shows, once", async () => {
    const { form } = staged(backend, { ruled: true });
    const page = await piecesPage({ form, submit: always });
    await page.enter("Name", "nobody");
    await page.press(page.submit());
    await expect.poll(() => page.said().length).toBe(1);
    await page.enter("Email", "none");
    await expect.poll(() => page.said().length).toBe(2);
    expect(page.alert()?.querySelector("ul")).toBeInstanceOf(HTMLUListElement);
    await page.rerender({ error: { title: "Not saved" } });
    expect(announced()).toEqual([
      "Nobody cannot be saved.",
      "Nobody cannot be saved. No address cannot be saved.",
    ]);
  });
});

describe.for(backends)("a FormError on %s after a submission", (backend) => {
  it("says the general message for a submission that failed, until the next attempt or a reset", async () => {
    const { form, sent, next, release } = staged(backend, { initial: { name: "Ada" } });
    next.fail = new Error("ECONNRESET 10.0.0.1");
    const config = { labels: { formError: { general: "Could not save." } } };
    const page = await piecesPage({ form, config, submit: always, outside: true });
    await page.press(page.submit());
    await expect.poll(() => sent.length).toBe(1);
    release();
    await expect.poll(() => page.said()).toEqual(["Could not save."]);
    expect(page.alert()?.textContent).not.toContain("ECONNRESET");
    await page.press(page.submit());
    await expect.poll(() => sent.length).toBe(2);
    expect(page.alert()).toBeNull();
    release();
    await expect.poll(() => page.said()).toEqual(["Could not save."]);
    form.reset();
    await expect.poll(() => page.alert()).toBeNull();
  });

  it("lists what the server refused that no field in the page shows", async () => {
    const { form, sent, next, release } = staged(backend, { ruled: true });
    next.refuse = { "": "The team is full.", email: "This address is taken.", name: "Too short." };
    const page = await piecesPage({ form, submit: always, shown: false });
    await page.enter("Name", "Ada");
    await page.press(page.submit());
    await expect.poll(() => sent.length).toBe(1);
    release();
    await expect.poll(() => page.said()).toEqual(["The team is full.", "This address is taken."]);
    expect(announced()).toEqual(["The team is full. This address is taken."]);
    // An attempt the rules block leaves it. One that is sent takes it away.
    await page.enter("Name", "");
    await page.press(page.submit());
    await expect.poll(() => form.errors("name")).toEqual(["name is required"]);
    expect(page.said()).toContain("The team is full.");
    await page.enter("Name", "Grace");
    await page.press(page.submit());
    await expect.poll(() => sent.length).toBe(2);
    expect(page.alert()).toBeNull();
    release();
  });
});

describe.for(backends)("a FormError on %s, drawn by the page", (backend) => {
  it("hands its messages and what was thrown to a snippet of the page's", async () => {
    const down = new Error("down");
    const { form, sent, next, release } = staged(backend, { initial: { name: "Ada" } });
    next.fail = down;
    const children = createRawSnippet<[FormErrorArgs]>((args) => ({
      render: () => `<p data-test="own">${args().messages.join("|")} / ${String(args().error)}</p>`,
    }));
    const error = { children, title: "Not saved", "data-test": "problem", tone: "info" };
    const page = await piecesPage({
      form,
      submit: always,
      error,
    });
    await page.press(page.submit());
    await expect.poll(() => sent.length).toBe(1);
    release();
    await expect.poll(() => page.alert()?.dataset.test).toBe("problem");
    const alert = page.alert();
    expect(alert?.querySelector('[data-test="own"]')?.textContent).toBe(
      "Something went wrong. Please try again. / Error: down",
    );
    expect([
      alert?.dataset.tone,
      alert?.querySelector('[data-ui="alert.title"]')?.textContent.trim(),
    ]).toEqual(["critical", "Not saved"]);
  });
});

describe("a FormError on a remote form that came back refused", () => {
  it("says what the server said without an attempt", async () => {
    const { form } = staged("remoteForm", { came: "The team is full." });
    const page = await piecesPage({ form });
    await expect.poll(() => page.said()).toEqual(["The team is full."]);
    expect(form.submitAttempted).toBe(false);
  });
});

describe("a FormError without a form", () => {
  it("is not there, and says so in development, where nothing gives it one", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const { form } = staged("createForm");
    const page = await piecesPage({ form, outside: "lost", submit: false, reset: false });
    expect(page.alert()).toBeNull();
    expect(warn.mock.calls.map(([message]) => String(message))).toEqual([
      expect.stringContaining("FormError: no form"),
    ]);
  });
});
