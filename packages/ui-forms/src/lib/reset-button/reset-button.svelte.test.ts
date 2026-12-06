import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { piecesPage, silence } from "../form/page.fixture.js";
import { backends, staged } from "../form/pieces.fixture.js";

afterEach(() => {
  vi.restoreAllMocks();
  cleanup();
});

describe.for(backends)("a ResetButton on %s", (backend) => {
  it("is a Button of its form that resets, with the label of the config", async () => {
    const { form } = staged(backend);
    const config = { labels: { resetButton: { label: "Start over" } } };
    const page = await piecesPage({ form, config, reset: { "data-test": "back", size: "sm" } });
    const button = page.reset();
    expect([button?.type, button?.getAttribute("form"), button?.dataset.test]).toEqual([
      "reset",
      form.id,
      "back",
    ]);
    expect([button?.dataset.size, button?.textContent.trim()]).toEqual(["sm", "Start over"]);
  });

  it("is on while a field differs from where it started, and off while the form submits", async () => {
    const { form, sent, release } = staged(backend);
    const page = await piecesPage({ form, submit: { enabledWhen: "always" } });
    const on = (): boolean | undefined => page.on().at(1);
    await expect.poll(() => form.ready).toBe(true);
    const seen = [on()];
    await page.enter("Name", "Ada");
    seen.push(on());
    await page.enter("Name", "");
    seen.push(on());
    await page.enter("Name", "Ada");
    await page.press(page.submit());
    await expect.poll(() => sent.length).toBe(1);
    seen.push(on());
    expect(seen).toEqual([false, true, false, false]);
    release();
  });
});

describe.for(backends)("a press on a ResetButton on %s", (backend) => {
  it.for([false, true])(
    "puts the values back and closes the gates, standing beside the form: %s",
    async (outside) => {
      const { form } = staged(backend, { ruled: true, initial: { name: "Ada" } });
      const page = await piecesPage({ form, outside });
      await page.enter("Name", "");
      await expect.poll(() => form.errors("name")).toEqual(["name is required"]);
      await page.enter("Email", "ada@example.com");
      await page.press(page.reset());
      await expect.poll(() => form.dirty).toBe(false);
      expect([page.input("Name").value, page.input("Email").value]).toEqual(["Ada", ""]);
      expect([form.values.name, form.touched("name"), form.errors("name")]).toEqual([
        "Ada",
        false,
        [],
      ]);
    },
  );
});

describe("a ResetButton without a form", () => {
  it("is off, and says so in development, where nothing gives it one", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const { form } = staged("createForm");
    const page = await piecesPage({ form, outside: "lost", submit: false, error: false });
    expect(page.on().at(1)).toBe(false);
    expect(warn.mock.calls.map(([message]) => String(message))).toEqual([
      expect.stringContaining("ResetButton: no form"),
    ]);
  });

  it("is off without a word for a form that is not there yet", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const { form } = staged("createForm");
    const page = await piecesPage({ form, outside: null, submit: false, error: false });
    expect([page.on().at(1), warn.mock.calls]).toEqual([false, []]);
  });
});
