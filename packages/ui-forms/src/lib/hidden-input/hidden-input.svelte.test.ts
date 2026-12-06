import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { coreOf } from "../controller/internals.js";
import { piecesPage, silence } from "../form/page.fixture.js";
import { backends, staged } from "../form/pieces.fixture.js";

afterEach(() => {
  vi.restoreAllMocks();
  cleanup();
});

const always = { enabledWhen: "always" } as const;

describe.for(backends)("a HiddenInput on %s", (backend) => {
  it.for([false, true])(
    "carries its value under the backend's name, and it is sent in its own type, beside the form: %s",
    async (outside) => {
      const { form, sent, release } = staged(backend, { initial: { name: "Ada" } });
      const page = await piecesPage({ form, hidden: 7, outside, submit: always });
      const input = page.hidden();
      expect([input?.type, input?.name, input?.value, input?.getAttribute("form")]).toEqual([
        "hidden",
        coreOf(form).backend.fieldName("id", "number"),
        "7",
        form.id,
      ]);
      expect([form.values.id, form.dirty]).toEqual([7, false]);
      await page.press(page.submit());
      await expect.poll(() => sent.length).toBe(1);
      expect(sent.at(0)?.id).toBe(7);
      release();
    },
  );
});

describe.for(backends)("the value of a HiddenInput on %s", (backend) => {
  it("follows its value without a dirty form or an open gate, and a reset leaves it", async () => {
    const { form, sent, release } = staged(backend, { initial: { name: "Ada" } });
    const page = await piecesPage({
      form,
      hidden: 7,
      submit: always,
      host: { resetOnSuccess: false },
    });
    await page.rerender({ hidden: 1e21 });
    expect([page.hidden()?.value, form.values.id]).toEqual(["1000000000000000000000", 1e21]);
    await page.rerender({ hidden: "m-8" });
    const input = page.hidden();
    expect([input?.name, input?.value, form.values.id]).toEqual([
      coreOf(form).backend.fieldName("id", "string"),
      "m-8",
      "m-8",
    ]);
    expect([form.dirty, form.touched("id"), form.submitAttempted]).toEqual([false, false, false]);
    await page.enter("Name", "Grace");
    await page.press(page.reset());
    await expect.poll(() => form.dirty).toBe(false);
    expect([page.hidden()?.value, form.values.id, form.values.name]).toEqual(["m-8", "m-8", "Ada"]);
    await page.press(page.submit());
    await expect.poll(() => sent.length).toBe(1);
    expect(sent.at(0)?.id).toBe("m-8");
    release();
  });

  it("is what `valid` goes by, and what is held against it is the form's to show", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const { form } = staged(backend, { ruled: true, initial: { name: "Ada" } });
    const page = await piecesPage({ form, hidden: 0, submit: always });
    await expect.poll(() => form.valid).toBe(false);
    await page.press(page.submit());
    await expect.poll(() => page.said()).toEqual(["id is missing"]);
    expect(warn.mock.calls.map(([message]) => String(message))).toEqual([
      expect.stringContaining('HiddenInput: "id" was refused: id is missing'),
    ]);
    await page.rerender({ hidden: 7 });
    await expect.poll(() => form.valid).toBe(true);
    expect(page.alert()).toBeNull();
  });
});

describe("a HiddenInput without a form", () => {
  it("is not there, and says so in development, where nothing gives it one", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const { form } = staged("createForm");
    const lost = { outside: "lost", submit: false, reset: false, error: false } as const;
    const page = await piecesPage({ form, hidden: 7, ...lost });
    expect([page.hidden(), form.values.id]).toEqual([null, undefined]);
    expect(warn.mock.calls.map(([message]) => String(message))).toEqual([
      expect.stringContaining("HiddenInput: no form"),
    ]);
  });

  it("is not there, without a word, for a form that is not there yet", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const { form } = staged("createForm");
    const page = await piecesPage({ form, hidden: 7, outside: null });
    expect([page.hidden(), warn.mock.calls]).toEqual([null, []]);
    await page.rerender({ outside: true });
    expect([page.hidden()?.value, form.values.id]).toEqual(["7", 7]);
  });
});
