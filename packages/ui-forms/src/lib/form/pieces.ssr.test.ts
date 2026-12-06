import type { Component } from "svelte";
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import { coreOf } from "../controller/internals.js";
import { backends, staged, type PiecesPage } from "./pieces.fixture.js";
import Page from "./pieces.fixture.svelte";

// What a server writes of a form and its pieces: all a page has until its script runs.

const PageOf = Page as unknown as Component<PiecesPage>;

/** The opening tag that holds `marker`, without its classes, which name the states they go by. */
function tagOf(html: string, marker: string): string {
  // A class may hold a `>`, so a tag ends at the first one outside its quotes.
  const tags = html.match(/<[a-z]+\b(?:[^>"]|"[^"]*")*>/gu) ?? [];
  return (tags.find((tag) => tag.includes(marker)) ?? "").replace(/ class="[^"]*"/u, "");
}

describe.for(backends)("a form on %s and its pieces, rendered on a server", (backend) => {
  it("is a form that posts, with its values and with what it carries hidden", () => {
    const { form } = staged(backend, { initial: { name: "Ada" } });
    const { body } = render(PageOf, { props: { form, hidden: 7 } });
    const root = tagOf(body, 'data-ui="form"');
    expect(root).toContain(` id="${form.id}"`);
    expect([root.includes(' method="post"'), root.includes(" novalidate")]).toEqual([true, true]);
    expect(tagOf(body, 'value="Ada"')).toContain("<input");
    const hidden = tagOf(body, 'type="hidden"');
    expect(hidden).toContain(` name="${coreOf(form).backend.fieldName("id", "number")}"`);
    expect([hidden.includes(' value="7"'), hidden.includes(` form="${form.id}"`)]).toEqual([
      true,
      true,
    ]);
    expect(form.values.id).toBe(7);
  });

  // A form made with `createForm` does nothing until its script runs, and says so. A remote
  // form posts without one.
  it("holds its submit button back only where a submit would do nothing yet", () => {
    const { form } = staged(backend);
    const props = { form, submit: { enabledWhen: "always" } } as const;
    const { body } = render(PageOf, { props });
    const waits = backend === "createForm";
    expect(tagOf(body, 'data-ui="form"').includes("data-ready")).toBe(!waits);
    const submit = tagOf(body, 'data-ui="submit-button"');
    expect([submit.includes(' type="submit"'), / disabled\b/u.test(submit)]).toEqual([true, waits]);
    expect(submit).toContain(` form="${form.id}"`);
    expect(/ disabled\b/u.test(tagOf(body, 'data-ui="reset-button"'))).toBe(true);
    expect(body).not.toContain('data-ui="form-error"');
  });
});

describe("a remote form that came back refused, rendered on a server", () => {
  it("says what the server said of the form, in an alert", () => {
    const { form } = staged("remoteForm", { came: "The team is full." });
    const { body } = render(PageOf, { props: { form } });
    expect(tagOf(body, 'data-ui="form-error"')).toContain('data-tone="critical"');
    expect(body).toContain("The team is full.");
  });
});
