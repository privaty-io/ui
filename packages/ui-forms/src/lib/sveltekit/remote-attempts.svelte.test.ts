import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { hostPage, personRules } from "../controller/host.fixture.js";
import { remoteForm } from "../sveltekit.js";
import { ada, refused, remotePage, type PersonInput } from "./remote-form.fixture.js";
import { fakeRemote, type Server } from "./remote.fixture.js";

type Heard = (value: unknown) => void;

afterEach(() => {
  vi.restoreAllMocks();
  cleanup();
});

const schema = personRules as never;

describe("a form on a remote form, what holds a submit back", () => {
  it("is not what the server refused before: the next attempt asks it again", async () => {
    const page = await remotePage(() => refused({ email: "Taken" }), {
      schema,
      initialValues: ada,
    });
    await page.save();
    await expect.poll(() => page.error("Email")).toBe("Taken");
    await page.save();
    await expect
      .poll(() => page.remote.requests.filter((request) => !request.validateOnly))
      .toHaveLength(2);
  });

  it("is the server's judgement where no rules run in the browser", async () => {
    const server = vi.fn<Server>((data) =>
      data.name === "" ? refused({ name: "Required" }) : { result: "created" },
    );
    const page = await remotePage(server);
    await page.save();
    await expect.poll(() => page.error("Name")).toBe("Required");
    expect(page.remote.requests.map((request) => request.validateOnly)).toEqual([true]);
    expect(document.activeElement).toBe(page.input("Name"));
    expect([page.form.submitAttempted, page.form.submitting]).toEqual([true, false]);
  });

  it("is a failed submission when the server cannot be asked", async () => {
    const down = new Error("offline");
    const onfailure = vi.fn<Heard>();
    const page = await remotePage(() => Promise.reject(down), {}, { onfailure });
    await page.save();
    await expect.poll(() => page.form.submitError).toBe(down);
    expect([onfailure.mock.calls, page.remote.thrown]).toEqual([[[down]], []]);
    expect(page.form.submitting).toBe(false);
  });
});

describe("a form on a remote form, what the remote form holds as it comes into the page", () => {
  it("is shown at once, as what a server said of a submit", async () => {
    const { remote, form } = fakeRemote<PersonInput, string>(() => ({}));
    remote.issues = [{ name: "email", path: ["email"], message: "Taken", server: true }];
    const controller = remoteForm(form, { initialValues: ada });
    const page = await hostPage({ form: controller });
    expect(page.error("Email")).toBe("Taken");
    expect([controller.valid, controller.submitAttempted]).toEqual([false, false]);
  });
});
