import { afterEach, describe, expect, it } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { rules } from "../backend/schema.fixture.js";
import { createForm } from "../create-form.js";
import { hostPage, nobody, type Person } from "./host.fixture.js";

afterEach(() => {
  cleanup();
});

// Rules that answer late: each validation has its verdict and waits until it is let go.
function slow() {
  const waiting: (() => void)[] = [];
  const schema = rules<Person>(async (values) => {
    const found = values.email.includes("@") ? [] : [{ path: "email", message: "no address" }];
    await new Promise<void>((resolve) => {
      waiting.push(resolve);
    });
    return found;
  });
  const form = createForm({ initialValues: nobody, schema, submit: () => Promise.resolve() });
  return { form, waiting, answer: (): void => waiting.shift()?.() };
}

describe("a form whose rules answer late", () => {
  it("opens the gate of a field that was left once its validation has answered", async () => {
    const { form, waiting, answer } = slow();
    const page = await hostPage({ form });
    // A form validates as it goes live.
    await expect.poll(() => waiting.length).toBe(1);
    answer();
    await page.enter("Email", "ada");
    await expect.poll(() => waiting.length).toBe(1);
    expect([form.touched("email"), page.error("Email")]).toEqual([false, undefined]);
    answer();
    await expect.poll(() => page.error("Email")).toBe("no address");
    expect(form.touched("email")).toBe(true);
  });

  it("shows nothing of what was found before the value changed", async () => {
    const { form, waiting, answer } = slow();
    const page = await hostPage({ form });
    await expect.poll(() => waiting.length).toBe(1);
    answer();
    // What the empty field was found to lack is known, and the field says nothing of it.
    await expect.poll(() => form.valid).toBe(false);
    await page.enter("Email", "ada@example.com");
    await expect.poll(() => waiting.length).toBe(1);
    expect([form.touched("email"), page.error("Email")]).toEqual([false, undefined]);
    answer();
    await expect.poll(() => form.touched("email")).toBe(true);
    expect([page.error("Email"), form.valid]).toEqual([undefined, true]);
  });
});
