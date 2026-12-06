import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { rules } from "../backend/schema.fixture.js";
import { createForm } from "../create-form.js";
import { hostPage, nobody, personRules, type Person } from "./host.fixture.js";

afterEach(() => {
  cleanup();
});

function person(schema = personRules) {
  const submit = vi.fn<(values: Person) => Promise<void>>().mockResolvedValue();
  return { submit, form: createForm({ initialValues: nobody, schema, submit }) };
}

describe("a form, what it shows", () => {
  it("knows what is wrong from the start, and says nothing of it", async () => {
    const page = await hostPage(person());
    await expect.poll(() => page.form.valid).toBe(false);
    expect(page.error("Name")).toBeUndefined();
    expect(page.form.errors("name")).toEqual([]);
    expect(page.form.submitAttempted).toBe(false);
  });

  it("opens the gate of a field when the field is left, and of no other", async () => {
    const page = await hostPage(person());
    await userEvent.fill(page.input("Email"), "ada");
    expect(page.form.touched("email")).toBe(false);
    expect(page.error("Email")).toBeUndefined();
    page.input("Email").blur();
    await expect.poll(() => page.error("Email")).toBe("email is no address");
    expect(page.form.touched("email")).toBe(true);
    expect(page.form.errors("email")).toEqual(["email is no address"]);
    expect(page.error("Name")).toBeUndefined();
  });

  it("takes a message away as soon as the value passes, and shows it again at once", async () => {
    const page = await hostPage(person());
    await page.enter("Email", "ada");
    await expect.poll(() => page.error("Email")).toBe("email is no address");
    await userEvent.fill(page.input("Email"), "ada@example.com");
    await expect.poll(() => page.error("Email")).toBeUndefined();
    await userEvent.fill(page.input("Email"), "ada");
    await expect.poll(() => page.error("Email")).toBe("email is no address");
  });

  it("hands out the same list of messages while they are the same", async () => {
    const page = await hostPage(person());
    await page.enter("Email", "ada");
    await expect.poll(() => page.form.errors("email")).toHaveLength(1);
    const first = page.form.errors("email");
    await page.enter("Name", "Ada");
    expect(page.form.errors("email")).toBe(first);
  });
});

describe("a form, a submit that is blocked", () => {
  it("shows every message, focuses the first field with one and sends nothing", async () => {
    const { form, submit } = person();
    const page = await hostPage({ form });
    await userEvent.fill(page.input("Name"), "Ada");
    await page.save();
    await expect.poll(() => page.error("Email")).toBe("email is no address");
    expect(page.error("Name")).toBeUndefined();
    expect(document.activeElement).toBe(page.input("Email"));
    expect(form.submitAttempted).toBe(true);
    expect(form.submitting).toBe(false);
    expect(submit).not.toHaveBeenCalled();
  });

  it("leaves the focus where it is when it is told to", async () => {
    const page = await hostPage({ ...person(), connection: { focusOnError: false } });
    await page.save();
    await expect.poll(() => page.error("Name")).toBe("name is required");
    expect(document.activeElement).not.toBe(page.input("Name"));
  });

  it("gives the form what belongs to no field in the page", async () => {
    const schema = rules<Person>((values) =>
      values.name === ""
        ? []
        : [
            { path: null, message: "Nobody may register today" },
            { path: "address.city", message: "No city" },
            { path: "name.first", message: "Too short" },
          ],
    );
    const page = await hostPage(person(schema));
    await page.enter("Name", "Ada");
    await expect.poll(() => page.error("Name")).toBe("Too short");
    expect(page.form.formErrors).toEqual([]);
    await page.save();
    await expect.poll(() => page.form.formErrors).toEqual(["Nobody may register today", "No city"]);
  });
});

describe("a form, a field that leaves the page", () => {
  it("counts for nothing while it is gone, and keeps what was typed", async () => {
    const page = await hostPage(person());
    await page.enter("Email", "ada");
    expect(page.form.dirty).toBe(true);
    await page.show(false);
    expect(page.form.dirty).toBe(false);
    expect(page.form.values.email).toBe("ada");
    await page.show(true);
    expect(page.input("Email").value).toBe("ada");
    expect(page.form.dirty).toBe(true);
  });

  it("shows nothing when it comes back, and its issue is the form's while it is gone", async () => {
    const page = await hostPage(person());
    await page.enter("Email", "ada");
    await expect.poll(() => page.error("Email")).toBe("email is no address");
    await page.show(false);
    expect(page.form.touched("email")).toBe(false);
    await page.show(true);
    expect(page.error("Email")).toBeUndefined();
    await page.show(false);
    await page.save();
    await expect.poll(() => page.form.formErrors).toContain("email is no address");
  });
});
