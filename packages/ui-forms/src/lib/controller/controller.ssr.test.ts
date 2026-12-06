import { render } from "svelte/server";
import { describe, expect, it, vi } from "vitest";
import { rules } from "../backend/schema.fixture.js";
import { createForm } from "../create-form.js";
import type { FormController } from "./controller.js";
import type { Person } from "./host.fixture.js";
import Host from "./host.fixture.svelte";

// What a server sends for a form made with `createForm`: the values and the names, and controls
// that take nothing until a script is there to hear them.

function nothing(): void {
  // A server never submits.
}

function person(name: string, id?: string): FormController<Person> {
  return createForm<Person>({ initialValues: { name, email: "" }, id, submit: nothing });
}

function tagOf(html: string, start: string): string {
  return new RegExp(`<${start}[^>]*>`, "u").exec(html)?.[0] ?? "";
}

describe("a form on a server", () => {
  it("renders the values and the names, with the id on the form and on every control", () => {
    const form = person("Ada", "signup");
    const { body } = render(Host, { props: { form } });
    const element = tagOf(body, "form");
    expect(element).toContain('id="signup"');
    expect(element).toContain('method="post"');
    expect(element).toContain("novalidate");
    const name = tagOf(body, 'input[^>]*name="name"');
    expect(name).toContain('value="Ada"');
    expect(name).toContain('form="signup"');
    expect(tagOf(body, 'input[^>]*name="email"')).toContain('form="signup"');
  });

  it("checks nothing and sends nothing", () => {
    const judge = vi.fn<(values: Person) => []>(() => []);
    const submit = vi.fn<(values: Person) => void>();
    const form = createForm({
      initialValues: { name: "", email: "" },
      schema: rules<Person>(judge),
      submit,
    });
    const { body } = render(Host, { props: { form } });
    expect(body).toContain("<form");
    expect([judge.mock.calls, submit.mock.calls, form.valid]).toEqual([[], [], true]);
  });

  it("is not ready, and its controls are read-only until it is", () => {
    const form = person("Ada");
    const { body } = render(Host, { props: { form } });
    expect([form.ready, form.submitting]).toEqual([false, false]);
    expect(tagOf(body, 'input[^>]*name="name"')).toContain("readonly");
    expect(form.id).toMatch(/^ui-form-s\d+$/u);
    expect(tagOf(body, "form")).toContain(`id="${form.id}"`);
  });

  it("keeps two forms apart, on one page or in two requests", () => {
    const [first, second] = [person("Ada"), person("Grace")];
    second.setValue("email", "grace@example.com");
    expect(first.id).not.toBe(second.id);
    expect(
      tagOf(render(Host, { props: { form: first } }).body, 'input[^>]*name="email"'),
    ).not.toContain("grace");
    expect(
      tagOf(render(Host, { props: { form: second } }).body, 'input[^>]*name="name"'),
    ).toContain('value="Grace"');
    expect(first.values).toEqual({ name: "Ada", email: "" });
  });
});
