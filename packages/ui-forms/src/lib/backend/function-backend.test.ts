import { describe, expect, it, vi } from "vitest";
import { FunctionBackend } from "./function-backend.svelte.js";
import { refusal, rules } from "./schema.fixture.js";
import type { FormIssue } from "./types.js";

interface Person {
  name: string;
}

const short = { path: "name", message: "too short" };
const nameRules = rules<Person>((values) => (values.name.length < 2 ? [short] : []));

function backend(submit: (values: Person) => Promise<string>, schema = nameRules) {
  return new FunctionBackend<Person, string>({ submit, schema });
}

describe("the backend of createForm", () => {
  it("says what it can do: rules only with a schema, and no server to ask", () => {
    const plain = new FunctionBackend<Person, string>({ submit: () => "created" });
    expect([plain.clientValidation, backend(vi.fn()).clientValidation]).toEqual([false, true]);
    expect([plain.serverValidation, plain.keepsServerIssues, plain.submitsNatively]).toEqual([
      false,
      true,
      false,
    ]);
    expect(plain.fieldName("lines.0.sku")).toBe("lines.0.sku");
    expect(plain.formAttributes({ onsubmit: vi.fn() })).toMatchObject({ method: "post" });
  });

  it("keeps what the schema found, and says whether it passed", async () => {
    const form = backend(vi.fn());
    await form.validate("client", { name: "A" });
    expect([form.issues(), form.clientValid]).toEqual([[short], false]);
    expect(form.issues()).toBe(form.issues());
    await form.validate("client", { name: "Ada" });
    expect([form.issues(), form.clientValid]).toEqual([[], true]);
  });

  it("holds to the order validations were asked for in, whichever is done first", async () => {
    const slow = Promise.withResolvers<readonly FormIssue[]>();
    const find = vi.fn<() => Promise<readonly FormIssue[]>>();
    find.mockReturnValueOnce(slow.promise).mockResolvedValueOnce([]);
    const form = backend(vi.fn(), rules(find));
    const first = form.validate("client", { name: "A" });
    const second = form.validate("client", { name: "Ada" });
    slow.resolve([short]);
    await Promise.all([first, second]);
    expect(form.issues()).toEqual([]);
  });

  it("goes on after a schema that threw", async () => {
    const find = vi.fn<() => readonly FormIssue[]>();
    find.mockImplementationOnce(() => {
      throw new Error("broken rule");
    });
    find.mockReturnValue([short]);
    const form = backend(vi.fn(), rules(find));
    await expect(form.validate("client", { name: "A" })).rejects.toThrow("broken rule");
    await form.validate("client", { name: "A" });
    expect(form.issues()).toEqual([short]);
  });
});

describe("the backend of createForm, submitting", () => {
  it("answers with what the function resolved to", async () => {
    const submit = vi.fn<(values: Person) => Promise<string>>().mockResolvedValue("created");
    await expect(backend(submit).submit({ name: "Ada" })).resolves.toEqual({
      status: "success",
      result: "created",
    });
    expect(submit).toHaveBeenCalledWith({ name: "Ada" });
  });

  it("keeps what an API refused beside what the schema finds, and apart from it", async () => {
    const taken = refusal({ name: "Taken", "name.first": "Odd", plan: "Not on offer" });
    const form = backend(vi.fn().mockRejectedValue(taken));
    await form.validate("client", { name: "Ada" });
    await expect(form.submit({ name: "Ada" })).resolves.toEqual({
      status: "rejected",
      cause: taken,
    });
    expect(form.issues().map((issue) => issue.message)).toEqual(["Taken", "Odd", "Not on offer"]);
    expect(form.clientValid).toBe(true);
    form.dismissServerIssues("name");
    expect(form.issues()).toEqual([{ path: "plan", message: "Not on offer" }]);
    await form.validate("client", { name: "A" });
    expect(form.issues().map((issue) => issue.message)).toEqual(["too short", "Not on offer"]);
    form.reset();
    expect(form.issues()).toEqual([short]);
  });
});

describe("the backend of createForm, what it cannot read or comes too late", () => {
  it("lets what it cannot read as issues through, and forgets the old ones when it sends", async () => {
    const down = new Error("offline");
    const submit = vi
      .fn()
      .mockRejectedValueOnce(refusal({ name: "Taken" }))
      .mockRejectedValue(down);
    const form = backend(submit);
    await form.submit({ name: "Ada" });
    expect(form.issues()).toHaveLength(1);
    await expect(form.submit({ name: "Ada" })).rejects.toBe(down);
    expect(form.issues()).toEqual([]);
  });

  it("installs nothing of an answer that comes after a reset", async () => {
    const sent = Promise.withResolvers<string>();
    const form = backend(() => sent.promise);
    const answer = form.submit({ name: "Ada" });
    form.reset();
    const taken = refusal({ name: "Taken" });
    sent.reject(taken);
    await expect(answer).resolves.toEqual({ status: "rejected", cause: taken });
    expect(form.issues()).toEqual([]);
  });

  it("reads a refusal with its own mapper, then the config's, then the built-in one", async () => {
    const odd = { fields: { name: "Taken" } };
    const own = vi.fn(() => [{ path: "name", message: "own" }]);
    const fromConfig = vi.fn(() => [{ path: "name", message: "config" }]);
    const settings = { mapError: fromConfig, resolveMessage: (issue: FormIssue) => issue.message };
    const submit = vi.fn().mockRejectedValue(odd);
    const plain = new FunctionBackend<Person, string>({ submit });
    await expect(plain.submit({ name: "Ada" })).rejects.toBe(odd);
    plain.connect(settings);
    await plain.submit({ name: "Ada" });
    expect(plain.issues()).toEqual([{ path: "name", message: "config" }]);
    const mapped = new FunctionBackend<Person, string>({ submit, mapError: own });
    mapped.connect(settings);
    await mapped.submit({ name: "Ada" });
    expect(mapped.issues()).toEqual([{ path: "name", message: "own" }]);
  });
});
