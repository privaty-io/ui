import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import Host from "../controller/host.fixture.svelte";
import { remoteForm } from "../sveltekit.js";
import { idOfAction } from "./id.js";
import { fakeRemote } from "./remote.fixture.js";

// What a server sends for a form on a remote form: one the browser could submit as it stands.

// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
type Person = { name: string; email: string };

function tagOf(html: string, start: string): string {
  return new RegExp(`<${start}[^>]*>`, "u").exec(html)?.[0] ?? "";
}

describe("a form on a remote form, on a server", () => {
  it("carries the framework's action and names, and locks nothing", () => {
    const { remote, form } = fakeRemote<Person, string>(() => ({}));
    const controller = remoteForm(form, { initialValues: { name: "Ada" } });
    const { body } = render(Host, { props: { form: controller as never } });
    const element = tagOf(body, "form");
    expect(element).toContain('action="?/remote=h4sh%2FsavePerson"');
    expect(element).toContain('method="post"');
    expect(element).toContain(`id="${idOfAction("?/remote=h4sh/savePerson")}"`);
    const name = tagOf(body, 'input[^>]*name="name/h4sh/savePerson"');
    expect(name).toContain('value="Ada"');
    expect(name).toContain(`form="${controller.id}"`);
    expect(name).not.toContain("readonly");
    expect([controller.ready, remote.requests]).toEqual([true, []]);
  });

  it("renders the issues the remote form already holds, every gate open", () => {
    const { remote, form } = fakeRemote<Person, string>(() => ({}));
    remote.issues = [{ name: "email", path: ["email"], message: "Taken", server: true }];
    const { body } = render(Host, { props: { form: remoteForm(form) as never } });
    expect(body).toContain("Taken");
  });
});
