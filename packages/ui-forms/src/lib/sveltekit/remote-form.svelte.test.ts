import { tick } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup } from "vitest-browser-svelte";
import { userEvent } from "vitest/browser";
import type { FormIssue } from "../backend/types.js";
import { hostPage, personRules } from "../controller/host.fixture.js";
import { coreOf } from "../controller/internals.js";
import { remoteForm } from "../sveltekit.js";
import { idOfAction } from "./id.js";
import { ada, refused, remotePage } from "./remote-form.fixture.js";
import { fakeRemote, type Answer, type Server } from "./remote.fixture.js";

type Heard = (value: unknown) => void;

afterEach(() => {
  vi.restoreAllMocks();
  cleanup();
});

const schema = personRules as never;

const connected = {
  settings: { resolveMessage: (issue: FormIssue) => issue.message, mapError: () => null },
  validationDebounce: 20,
  resetOnSuccess: true,
  focusOnError: true,
};

describe("a form on a remote form, with rules for the browser", () => {
  it("is the framework's form: its action, its names, and ready from the start", async () => {
    const page = await remotePage(() => ({}), { schema, initialValues: ada });
    const element = page.input("Name").form;
    expect(element?.getAttribute("action")).toBe("?/remote=h4sh%2FsavePerson");
    expect([element?.method, element?.id]).toEqual([
      "post",
      idOfAction("?/remote=h4sh/savePerson"),
    ]);
    expect(page.input("Name").name).toBe("name/h4sh/savePerson");
    expect([page.input("Name").value, page.input("Name").readOnly]).toEqual(["Ada", false]);
    expect([page.form.ready, page.form.id]).toEqual([true, element?.id]);
  });

  it("checks every edit in the browser, and asks no server", async () => {
    const page = await remotePage(() => ({}), { schema, initialValues: ada });
    await expect.poll(() => page.form.valid).toBe(true);
    await page.enter("Email", "ada");
    await expect.poll(() => page.error("Email")).toBe("email is no address");
    expect(page.form.valid).toBe(false);
    await userEvent.fill(page.input("Email"), "ada@example.org");
    await expect.poll(() => page.error("Email")).toBeUndefined();
    expect([page.form.valid, page.remote.requests]).toEqual([true, []]);
  });

  it("blocks a submit its rules refuse, shows why, and sends nothing", async () => {
    const page = await remotePage(() => ({}), { schema });
    await page.save();
    await expect.poll(() => page.error("Name")).toBe("name is required");
    expect(page.error("Email")).toBe("email is no address");
    expect(document.activeElement).toBe(page.input("Name"));
    expect([page.form.submitAttempted, page.remote.requests]).toEqual([true, []]);
    expect([page.remote.pending, page.remote.thrown]).toEqual([0, []]);
  });
});

describe("a form on a remote form, a submit that is accepted", () => {
  it("sends what the document holds, hands the result on and starts over", async () => {
    const onsuccess = vi.fn<Heard>();
    const server = vi.fn<Server>(() => ({ result: "created" }));
    const page = await remotePage(
      server,
      { schema, initialValues: { email: ada.email } },
      { onsuccess },
    );
    await page.enter("Name", "Ada");
    await page.save();
    await expect.poll(() => onsuccess.mock.calls).toEqual([["created"]]);
    expect(page.remote.requests).toEqual([{ data: ada, validateOnly: false }]);
    await expect.poll(() => page.input("Name").value).toBe("");
    expect([page.form.dirty, page.form.submitting, page.remote.thrown]).toEqual([false, false, []]);
  });
});

describe("a form on a remote form, what its server refuses", () => {
  it("shows it at its field, stays valid, and asks the server again as the field is edited", async () => {
    const server = vi.fn<Server>((_data, validateOnly) =>
      validateOnly ? {} : refused({ email: "Taken" }),
    );
    const page = await remotePage(server, { schema, initialValues: ada });
    await page.save();
    await expect.poll(() => page.error("Email")).toBe("Taken");
    expect(document.activeElement).toBe(page.input("Email"));
    expect([page.form.valid, page.form.submitting]).toEqual([true, false]);

    await userEvent.fill(page.input("Email"), "countess@example.com");
    await expect.poll(() => page.error("Email")).toBeUndefined();
    expect(page.remote.requests.map((request) => request.validateOnly)).toEqual([false, true]);
    await userEvent.fill(page.input("Name"), "Ada L");
    await userEvent.fill(page.input("Name"), "Ada Lovelace");
    await expect(page.form.validate()).resolves.toBe(true);
    expect(page.remote.requests).toHaveLength(2);
  });

  it("lets go of it at a reset, and it does not come back with the next check", async () => {
    const page = await remotePage(() => refused({ email: "Taken" }), {
      schema,
      initialValues: ada,
    });
    await page.save();
    await expect.poll(() => page.error("Email")).toBe("Taken");
    page.form.reset();
    await expect.poll(() => page.error("Email")).toBeUndefined();
    await userEvent.fill(page.input("Name"), "Grace");
    await page.form.validate();
    expect([page.error("Email"), page.form.formErrors]).toEqual([undefined, []]);
    expect(page.remote.issues).toEqual([]);
  });

  it("takes a request that failed for a failed submission, and none of it for the framework's", async () => {
    const down = new Error("offline");
    const onfailure = vi.fn<Heard>();
    const page = await remotePage(
      () => Promise.reject(down),
      { schema, initialValues: ada },
      { onfailure },
    );
    await page.save();
    await expect.poll(() => page.form.submitError).toBe(down);
    expect([onfailure.mock.calls, page.remote.thrown]).toEqual([[[down]], []]);
    expect(page.form.values).toEqual(ada);
  });
});

describe("a form on a remote form, without rules for the browser", () => {
  it("asks the server after a pause, once for edits that follow each other", async () => {
    const server = vi.fn<Server>((data) => (data.name === "" ? refused({ name: "Required" }) : {}));
    const page = await remotePage(server);
    expect(page.form.valid).toBe(true);
    // In one go: two edits a user makes are apart by what the machine has to do.
    page.form.setValue("email", "a");
    page.form.setValue("email", "ada@example.com");
    await expect.poll(() => page.form.valid).toBe(false);
    expect(page.remote.requests).toEqual([
      { data: { name: "", email: "ada@example.com" }, validateOnly: true },
    ]);
    expect(page.error("Name")).toBeUndefined();
  });

  it("holds to the order validations were asked for in, whichever answer is first", async () => {
    const slow = Promise.withResolvers<Answer>();
    const server = vi.fn<Server>().mockReturnValueOnce(slow.promise).mockReturnValue({});
    const page = await remotePage(server);
    const { backend } = coreOf(page.form);
    const order: number[] = [];
    const first = backend.validate("full", page.form.values).then(() => order.push(1));
    const second = backend.validate("full", page.form.values).then(() => order.push(2));
    await expect.poll(() => server.mock.calls).toHaveLength(1);
    slow.resolve(refused({ name: "Required" }));
    await Promise.all([first, second]);
    expect([order, server.mock.calls.length, backend.issues()]).toEqual([[1, 2], 2, []]);
  });

  it("asks at once when a field is left, and shows the answer there", async () => {
    const server = vi.fn<Server>((data) =>
      data.name === "A" ? refused({ name: "Too short" }) : {},
    );
    const page = await remotePage(server, {}, { validationDebounce: 60_000 });
    await page.enter("Name", "A");
    await expect.poll(() => page.error("Name")).toBe("Too short");
    expect(page.remote.requests).toHaveLength(1);
  });
});

describe("a form on a remote form, what the framework keeps", () => {
  it("starts clean in a second form on a remote form that was refused before", async () => {
    const first = await remotePage(() => refused({ email: "Taken" }), {
      schema,
      initialValues: ada,
    });
    await first.save();
    await expect.poll(() => first.error("Email")).toBe("Taken");
    cleanup();
    const form = remoteForm(first.remoteForm, { schema, initialValues: { ...ada, email: "ada" } });
    const second = await hostPage({ form });
    // What the framework still held is no reason to show anything: every gate is closed.
    await expect.poll(() => form.valid).toBe(false);
    expect([second.error("Email"), form.formErrors]).toEqual([undefined, []]);
    await second.enter("Email", "ada@");
    await expect.poll(() => first.remote.issues).toEqual([]);
    expect([second.error("Email"), form.valid]).toEqual([undefined, true]);
  });

  it("keeps an attempt that is ignored from the framework", async () => {
    const page = await remotePage(() => ({}), { initialValues: ada });
    coreOf(page.form).gates.add(() => false);
    await page.save();
    page.form.submit();
    expect([page.remote.pending, page.remote.requests, page.remote.thrown]).toEqual([0, [], []]);
  });

  it("takes for an edit what the document held before the form was live", async () => {
    const form = remoteForm(fakeRemote<typeof ada, string>(() => ({})).form, { schema });
    vi.spyOn(coreOf(form).backend, "readInput").mockReturnValue({ name: "Typed early" });
    const page = await hostPage({ form });
    expect([form.values.name, form.dirty, form.touched("name")]).toEqual([
      "Typed early",
      true,
      false,
    ]);
    await expect.poll(() => page.input("Name").value).toBe("Typed early");
  });
});

describe("a form on a remote form, an answer that comes after a reset", () => {
  it("is let go of before anything shows it, and is a failure to whoever sent it", async () => {
    const answer = Promise.withResolvers<Answer>();
    const page = await remotePage(() => answer.promise, { schema, initialValues: ada });
    // What the form holds of the answer at the moment it hears of it.
    const onfailure = vi.fn<(error: unknown) => number>(
      () => coreOf(page.form).backend.issues().length,
    );
    coreOf(page.form).connection = () => ({ ...connected, onfailure });
    await page.save();
    await expect.poll(() => page.form.submitting).toBe(true);
    page.form.reset();
    expect(page.form.submitting).toBe(false);
    // The framework clears a tick after a reset: the answer comes when that is over.
    await tick();
    await tick();
    answer.resolve(refused({ email: "Taken" }));
    await expect.poll(() => onfailure.mock.results).toEqual([{ type: "return", value: 0 }]);
    await expect.poll(() => page.remote.issues).toEqual([]);
    expect([page.error("Email"), page.form.formErrors]).toEqual([undefined, []]);
    const [heard] = onfailure.mock.calls.at(0) ?? [];
    expect(heard).toBeInstanceOf(Error);
    expect((heard as Error).cause).toEqual([{ path: "email", message: "Taken" }]);
  });
});
