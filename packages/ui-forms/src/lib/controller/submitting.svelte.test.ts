import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { refusal } from "../backend/schema.fixture.js";
import { createForm } from "../create-form.js";
import {
  hostPage,
  nobody,
  personRules,
  silence,
  type HostPage,
  type Person,
} from "./host.fixture.js";
import { coreOf } from "./internals.js";

type Submit = (values: Person) => Promise<string>;
type Heard = (value: unknown) => void;

const ada: Person = { name: "Ada", email: "ada@example.com" };

afterEach(() => {
  vi.restoreAllMocks();
  cleanup();
});

// A form that holds nothing wrong, with one field edited so that a reset can be told.
async function filled(submit: Submit, connection: HostPage["connection"] = {}) {
  const form = createForm({ initialValues: { ...ada, name: "" }, schema: personRules, submit });
  const page = await hostPage({ form, connection });
  await page.enter("Name", "Ada");
  await expect.poll(() => form.valid).toBe(true);
  return page;
}

describe("a form, a submit that goes through", () => {
  it("sends a copy of the values once, is read-only on the way and starts over", async () => {
    const sent = Promise.withResolvers<string>();
    const submit = vi.fn<Submit>(() => sent.promise);
    const onsuccess = vi.fn<Heard>();
    const page = await filled(submit, { onsuccess });
    await page.save();
    await expect.poll(() => page.form.submitting).toBe(true);
    expect(page.input("Name").readOnly).toBe(true);
    await page.save();
    page.form.submit();
    expect(submit.mock.calls).toEqual([[ada]]);
    expect(submit.mock.calls.at(0)?.at(0)).not.toBe(page.form.values);

    sent.resolve("created");
    await expect.poll(() => page.form.submitting).toBe(false);
    expect(onsuccess.mock.calls).toEqual([["created"]]);
    expect(page.form.values).toEqual({ ...ada, name: "" });
    expect([page.form.dirty, page.form.submitAttempted]).toEqual([false, false]);
    await expect.poll(() => page.input("Name").value).toBe("");
    expect(page.input("Name").readOnly).toBe(false);
  });

  it("keeps the values when it is told not to start over", async () => {
    const page = await filled(vi.fn<Submit>().mockResolvedValue("created"), {
      resetOnSuccess: false,
    });
    await page.save();
    await expect.poll(() => page.form.submitAttempted).toBe(true);
    await expect.poll(() => page.form.submitting).toBe(false);
    expect(page.form.values).toEqual(ada);
  });

  it("waits for what follows a success, and takes a throw there for a failure", async () => {
    const after = Promise.withResolvers<undefined>();
    const onfailure = vi.fn<Heard>();
    const page = await filled(vi.fn<Submit>().mockResolvedValue("created"), {
      onsuccess: () => after.promise,
      onfailure,
    });
    await page.save();
    await expect.poll(() => page.form.submitting).toBe(true);
    const lost = new Error("no way to the list");
    after.reject(lost);
    await expect.poll(() => page.form.submitError).toBe(lost);
    expect(onfailure.mock.calls).toEqual([[lost]]);
    expect([page.form.submitting, page.form.values.name]).toEqual([false, "Ada"]);
  });
});

describe("a form, a submit the controller asks for", () => {
  it("is a press on the button, and nothing without a form in the page", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(silence);
    const submit = vi.fn<Submit>().mockResolvedValue("created");
    const form = createForm({ initialValues: ada, submit });
    form.submit();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("submit() does nothing"));
    const page = await hostPage({ form });
    coreOf(form).gates.add(() => false);
    form.submit();
    await page.save();
    expect(submit).not.toHaveBeenCalled();
    coreOf(form).gates.add(() => true);
    form.submit();
    await expect.poll(() => submit.mock.calls).toEqual([[ada]]);
  });
});

describe("a form, a submit the API refuses", () => {
  it("shows what was refused at its field, and lets go of it when the field is edited", async () => {
    const taken = refusal({ email: "Taken", plan: "Not on offer" });
    const page = await filled(vi.fn<Submit>().mockRejectedValue(taken));
    await page.save();
    await expect.poll(() => page.error("Email")).toBe("Taken");
    expect(document.activeElement).toBe(page.input("Email"));
    expect(page.form.formErrors).toEqual(["Not on offer"]);
    expect([page.form.valid, page.form.submitting]).toEqual([true, false]);
    expect(page.form.submitError).toBeUndefined();
    expect(page.form.values).toEqual(ada);

    await userEvent.fill(page.input("Email"), "countess@example.com");
    await expect.poll(() => page.error("Email")).toBeUndefined();
    expect(page.form.formErrors).toEqual(["Not on offer"]);
  });

  it("keeps what failed another way, and forgets it at the next attempt", async () => {
    const down = new Error("offline");
    const onfailure = vi.fn<Heard>();
    const submit = vi.fn<Submit>().mockRejectedValueOnce(down).mockResolvedValue("created");
    const page = await filled(submit, { onfailure, resetOnSuccess: false });
    await page.save();
    await expect.poll(() => page.form.submitError).toBe(down);
    expect(onfailure.mock.calls).toEqual([[down]]);
    expect([page.form.submitting, page.form.values.name]).toEqual([false, "Ada"]);
    await page.save();
    await expect.poll(() => page.form.submitError).toBeUndefined();
    await expect.poll(() => submit.mock.calls).toHaveLength(2);
  });
});

describe("a form, what a submit sends and what holds it back", () => {
  it("sends the value of a field that is not in the page", async () => {
    const submit = vi.fn<Submit>().mockResolvedValue("created");
    const form = createForm({ initialValues: ada, schema: personRules, submit });
    const page = await hostPage({ form, shown: false });
    await page.save();
    await expect.poll(() => submit.mock.calls).toEqual([[ada]]);
  });

  it("reaches the function whatever the values hold, where nothing checks them", async () => {
    const submit = vi.fn<Submit>().mockResolvedValue("created");
    const page = await hostPage({ form: createForm({ initialValues: nobody, submit }) });
    await page.save();
    expect(page.form.valid).toBe(true);
    await expect.poll(() => submit.mock.calls).toEqual([[nobody]]);
  });

  it("is not held back by what was refused, which stays through an attempt the rules block", async () => {
    const submit = vi.fn<Submit>().mockRejectedValue(refusal({ plan: "Not on offer" }));
    const page = await filled(submit);
    await page.save();
    await expect.poll(() => page.form.formErrors).toEqual(["Not on offer"]);
    await page.save();
    await expect.poll(() => submit.mock.calls).toHaveLength(2);
    await expect
      .poll(() => [page.form.submitting, page.form.formErrors.length])
      .toEqual([false, 1]);
    await page.enter("Email", "ada");
    await page.save();
    await expect.poll(() => page.error("Email")).toBe("email is no address");
    expect([submit.mock.calls.length, page.form.formErrors]).toEqual([2, ["Not on offer"]]);
  });
});

describe("a form, a submission that outlives it", () => {
  it("is let go of when the form leaves the page, and still says how it ended", async () => {
    const sent = Promise.withResolvers<string>();
    const onsuccess = vi.fn<Heard>();
    const page = await filled(() => sent.promise, { onsuccess });
    await page.save();
    await expect.poll(() => page.form.submitting).toBe(true);
    await page.unmount();
    expect([page.form.submitting, page.form.ready]).toEqual([false, false]);
    sent.resolve("late");
    await expect.poll(() => onsuccess.mock.calls).toEqual([["late"]]);
    expect(page.form.values.name).toBe("Ada");
  });

  it("is let go of at a reset, and a refusal that finds no form is a failure", async () => {
    const sent = Promise.withResolvers<string>();
    const onfailure = vi.fn<Heard>();
    const page = await filled(() => sent.promise, { onfailure });
    await page.save();
    await expect.poll(() => page.form.submitting).toBe(true);
    page.form.reset();
    expect(page.form.submitting).toBe(false);
    const taken = refusal({ email: "Taken" });
    sent.reject(taken);
    await expect.poll(() => onfailure.mock.calls).toEqual([[taken]]);
    expect(page.error("Email")).toBeUndefined();
    expect([page.form.formErrors, page.form.submitError]).toEqual([[], undefined]);
  });
});
