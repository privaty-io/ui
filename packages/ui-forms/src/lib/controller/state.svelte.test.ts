import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { rules } from "../backend/schema.fixture.js";
import type { FormIssue } from "../backend/types.js";
import { createForm } from "../create-form.js";
import { hostPage, nobody, personRules, silence, type Person } from "./host.fixture.js";

afterEach(() => {
  vi.restoreAllMocks();
  cleanup();
});

function person(initialValues: Person = nobody) {
  return createForm({ initialValues, schema: personRules, submit: silence });
}

describe("a form, its values", () => {
  it("is dirty while a field in the page holds something else than it started with", async () => {
    const page = await hostPage({ form: person() });
    expect(page.form.dirty).toBe(false);
    await userEvent.fill(page.input("Name"), "A");
    expect([page.form.dirty, page.form.values.name]).toEqual([true, "A"]);
    await userEvent.fill(page.input("Name"), "");
    expect(page.form.dirty).toBe(false);
  });

  it("takes nothing, null and no text for the same value", async () => {
    const form = createForm<Partial<Person>>({ initialValues: {}, submit: silence });
    const page = await hostPage({ form: form as never });
    expect(page.input("Name").value).toBe("");
    await userEvent.fill(page.input("Name"), "A");
    await userEvent.fill(page.input("Name"), "");
    expect([form.dirty, form.values.name]).toEqual([false, ""]);
  });

  it("sets values as an edit would: the controls follow, one validation, no gate", async () => {
    const find = vi.fn<(values: Person) => []>(() => []);
    const form = createForm({ initialValues: nobody, schema: rules(find), submit: silence });
    const page = await hostPage({ form });
    await expect.poll(() => find.mock.calls).toHaveLength(1);
    form.setValue("name", "Ada");
    await expect.poll(() => page.input("Name").value).toBe("Ada");
    form.setValues({ name: "Grace", email: "grace@example.com" });
    await expect.poll(() => page.input("Email").value).toBe("grace@example.com");
    expect(find.mock.calls.map(([values]) => values.name)).toEqual(["", "Ada", "Grace"]);
    expect([form.touched("name"), form.value("name"), form.dirty]).toEqual([false, "Grace", true]);
  });

  it("validates when it is asked to, and opens no gate for it", async () => {
    const page = await hostPage({ form: person() });
    await expect(page.form.validate()).resolves.toBe(false);
    expect([page.error("Name"), page.form.touched("name")]).toEqual([undefined, false]);
    page.form.setValues({ name: "Ada", email: "ada@example.com" });
    await expect(page.form.validate()).resolves.toBe(true);
  });
});

describe("a form, a reset", () => {
  it("brings back what every field started with, and closes every gate", async () => {
    const page = await hostPage({ form: person({ name: "Ada", email: "ada@example.com" }) });
    await page.enter("Email", "ada");
    await page.save();
    await expect.poll(() => page.error("Email")).toBe("email is no address");
    page.form.reset();
    await expect.poll(() => page.input("Email").value).toBe("ada@example.com");
    expect(page.error("Email")).toBeUndefined();
    expect([page.form.dirty, page.form.submitAttempted]).toEqual([false, false]);
    expect(page.form.touched("email")).toBe(false);
  });

  it("starts from other values when it is given some, for the paths it is given", async () => {
    const page = await hostPage({ form: person({ name: "Ada", email: "ada@example.com" }) });
    page.form.reset({ name: "Grace" });
    await expect.poll(() => page.input("Name").value).toBe("Grace");
    expect([page.form.dirty, page.form.values.email]).toEqual([false, "ada@example.com"]);
    await userEvent.fill(page.input("Name"), "Ada");
    expect(page.form.dirty).toBe(true);
    page.form.reset();
    await expect.poll(() => page.input("Name").value).toBe("Grace");
  });

  it("is what a reset button of the form does", async () => {
    const page = await hostPage({ form: person() });
    await page.enter("Email", "ada");
    await expect.poll(() => page.error("Email")).toBe("email is no address");
    await page.clear();
    await expect.poll(() => page.form.values.email).toBe("");
    await expect.poll(() => page.error("Email")).toBeUndefined();
    expect([page.input("Email").value, page.form.touched("email")]).toEqual(["", false]);
  });

  it("gives a clean form before anything is in the page", async () => {
    const form = person();
    form.setValue("email", "ada");
    form.reset({ name: "Grace" });
    const page = await hostPage({ form });
    expect([page.input("Name").value, page.input("Email").value]).toEqual(["Grace", ""]);
    expect([form.dirty, page.error("Email")]).toEqual([false, undefined]);
  });
});

describe("a form, after a reset", () => {
  it("checks what it started with again, and says nothing of it", async () => {
    const page = await hostPage({ form: person() });
    await expect.poll(() => page.form.valid).toBe(false);
    await page.enter("Name", "Ada");
    await page.enter("Email", "ada@example.com");
    await expect.poll(() => page.form.valid).toBe(true);
    page.form.reset();
    await expect.poll(() => page.form.valid).toBe(false);
    expect([page.error("Name"), page.error("Email")]).toEqual([undefined, undefined]);
  });
});

describe("a form, what belongs to it as a whole and what comes too late", () => {
  it("keeps what its rules say of the whole form until a submit is tried", async () => {
    const whole = rules<Person>(() => [{ path: null, message: "Nothing to save" }]);
    const form = createForm({ initialValues: nobody, schema: whole, submit: silence });
    const page = await hostPage({ form });
    await page.enter("Name", "Ada");
    await expect.poll(() => form.valid).toBe(false);
    expect(form.formErrors).toEqual([]);
    await page.save();
    await expect.poll(() => form.formErrors).toEqual(["Nothing to save"]);
  });

  it("leaves the page in the middle of a check without an error", async () => {
    const slow = Promise.withResolvers<readonly FormIssue[]>();
    const error = vi.spyOn(console, "error").mockImplementation(silence);
    const schema = rules<Person>(() => slow.promise);
    const form = createForm({ initialValues: nobody, schema, submit: silence });
    const page = await hostPage({ form });
    await page.unmount();
    slow.resolve([{ path: "name", message: "late" }]);
    await slow.promise;
    await new Promise((done) => {
      setTimeout(done);
    });
    expect([form.ready, form.errors("name"), error.mock.calls]).toEqual([false, [], []]);
  });
});

describe("a form, what it warns of", () => {
  it("is ready while a form in the page renders it, and warns of a second", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const form = person();
    expect(form.ready).toBe(false);
    const page = await hostPage({ form });
    expect([form.ready, page.input("Name").readOnly]).toEqual([true, false]);
    expect(warn).not.toHaveBeenCalled();
    cleanup();
    expect(form.ready).toBe(false);
    await hostPage({ form, second: true });
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("rendered by two forms"));
  });

  it("warns of a path with two controls and of one with two kinds", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const form = person();
    await hostPage({ form, twice: true });
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('"name" is wired to two controls'));
    form.checked("name" as never);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("as string and as boolean"));
  });
});
