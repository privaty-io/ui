import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import { piecesPage } from "../form/page.fixture.js";
import type { Member } from "../form/pieces.fixture.js";
import { fakeForm, type FakeAnswer } from "./fake-form.js";
import Page from "./fake.fixture.svelte";
import { booked, start, type Booking } from "./fake.fixture.js";

const likes = ["function", "sveltekit"] as const;
const blank = { name: "", email: "" };
const always = { enabledWhen: "always" } as const;

function refused(): FakeAnswer<string> {
  return {
    issues: [
      { path: "name", message: "Taken" },
      { path: null, message: "Closed" },
    ],
  };
}

afterEach(() => {
  cleanup();
});

describe.for(likes)("a fake form like %s, in a page", (like) => {
  it("sends what a control of each wiring method holds, and what a hidden input carries", async () => {
    const fake = fakeForm<Booking, string>({ like, initialValues: start, onsubmit: () => "saved" });
    const screen = await render(Page, { form: fake.form });
    await userEvent.fill(screen.getByRole("textbox", { name: "Name", exact: true }), "Ada");
    await userEvent.click(screen.getByRole("button", { name: "Submit", exact: true }));
    await expect.poll(() => fake.submissions.length).toBe(1);
    // The values as the controller holds them, or read back from what the controls wrote.
    expect(fake.submissions.at(0)).toEqual(booked);
  });

  it("finds what onvalidate says, and sends nothing while it finds something", async () => {
    const fake = fakeForm<Member, string>({
      like,
      initialValues: blank,
      onvalidate: (_scope, values) =>
        (values.name ?? "") === "" ? [{ path: "name", message: "Required" }] : [],
    });
    const page = await piecesPage({ form: fake.form, submit: always });
    await page.press(page.submit());
    await expect.poll(() => fake.form.errors("name")).toEqual(["Required"]);
    expect([fake.submissions, fake.form.valid]).toEqual([[], false]);
    expect(fake.validations).toContain("client");
    await page.enter("Name", "Ada");
    await expect.poll(() => fake.form.valid).toBe(true);
    // An edit from a script is judged as the page holds it once it has caught up.
    fake.form.setValue("name", "");
    await expect.poll(() => fake.form.errors("name")).toEqual(["Required"]);
  });
});

describe.for(likes)("a fake form like %s, answering a submission", (like) => {
  it("refuses with the issues onsubmit returns, and fails with what it throws", async () => {
    const down = new Error("offline");
    let answer = refused;
    const fake = fakeForm<Member, string>({
      like,
      initialValues: { ...blank, name: "Ada" },
      onsubmit: () => answer(),
    });
    const page = await piecesPage({ form: fake.form, submit: always });
    await page.press(page.submit());
    await expect.poll(() => fake.form.errors("name")).toEqual(["Taken"]);
    expect([page.said(), fake.form.valid, fake.form.submitError]).toEqual([
      ["Closed"],
      true,
      undefined,
    ]);
    answer = () => {
      throw down;
    };
    await page.press(page.submit());
    await expect.poll(() => fake.form.submitError).toBe(down);
    expect([fake.submissions.length, fake.form.values.name]).toEqual([2, "Ada"]);
  });

  it("takes a server's issues, which fail no rule and leave as they do on that backend", async () => {
    const fake = fakeForm<Member>({ like, initialValues: { ...blank, name: "Ada" } });
    const page = await piecesPage({ form: fake.form });
    fake.setServerIssues([{ path: "name", message: "Taken" }]);
    await expect.poll(() => fake.form.errors("name")).toEqual(["Taken"]);
    expect(fake.form.valid).toBe(true);
    await userEvent.fill(page.input("Name"), "Ada L");
    await expect.poll(() => fake.form.errors("name")).toEqual([]);
    // A function has no server to ask: the edit took the issue away. A remote form asked.
    expect(fake.validations.includes("full")).toBe(like === "sveltekit");
  });
});

describe.for(likes)("a fake form like %s, holding its validations", (like) => {
  it("opens no gate before the validation is released, and releases the oldest first", async () => {
    const fake = fakeForm<Member>({
      like,
      holdValidation: true,
      initialValues: blank,
      onvalidate: (_scope, values) =>
        values.name === "A" ? [{ path: "name", message: "Too short" }] : [],
    });
    const page = await piecesPage({ form: fake.form });
    // A form validates as it goes live.
    await expect.poll(() => fake.validations.length).toBe(1);
    fake.releaseValidation();
    await page.enter("Name", "A");
    expect(fake.form.errors("name")).toEqual([]);
    fake.releaseValidation();
    await expect.poll(() => fake.form.errors("name")).toEqual(["Too short"]);
    const order: string[] = [];
    void fake.form.validate().then(() => order.push("first"));
    fake.form.setValue("name", "Ada");
    void fake.form.validate().then(() => order.push("second"));
    fake.releaseValidation();
    await expect.poll(() => order).toEqual(["first"]);
    // A function was handed the values as they were. A remote form judges what the page
    // holds once it has caught up, and the name had changed by then.
    expect(fake.form.errors("name")).toEqual(like === "function" ? ["Too short"] : []);
    fake.releaseValidation();
    await expect.poll(() => order).toEqual(["first", "second"]);
    expect(fake.form.errors("name")).toEqual([]);
  });
});
