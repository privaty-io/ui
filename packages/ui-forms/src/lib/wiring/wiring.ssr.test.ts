import type { Component } from "svelte";
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import { coreOf } from "../controller/internals.js";
import { controls } from "./controls.fixture.js";
import Every from "./every.fixture.svelte";
import {
  asSent,
  backends,
  made,
  pathsOf,
  type EveryPage,
  type Wired,
  type WiredPage,
} from "./sheet.fixture.js";
import Page from "./wired.fixture.svelte";

// What a server writes for a wired control: the backend's name and the starting value, on an
// input that says which form it belongs to. That is all a page has until its script runs.

const PageOf = Page as unknown as Component<WiredPage>;
const EveryOf = Every as unknown as Component<EveryPage>;
const first = controls.at(0) as Wired;

/** The inputs of the markup that carry `name`, as their tags. */
function named(html: string, name: string): string[] {
  // A class may hold a `>`, so a tag ends at the first one outside its quotes.
  return (html.match(/<(?:input|textarea|select)\b(?:[^>"]|"[^"]*")*>/gu) ?? []).filter((tag) =>
    tag.includes(` name="${name}"`),
  );
}

/** What those inputs would send: a box only where it is checked. */
function sending(html: string, tags: string[]): string[] {
  return tags
    .filter((tag) => !tag.includes('type="checkbox"') || / checked\b/u.test(tag))
    .map((tag) => {
      const value = / value="([^"]*)"/u.exec(tag)?.[1];
      if (value !== undefined) return value;
      // A textarea holds its text between its tags.
      const from = html.indexOf(tag) + tag.length;
      return tag.startsWith("<textarea")
        ? html.slice(from, html.indexOf("</textarea>", from))
        : "on";
    });
}

describe.for(backends)("%s, rendered on a server", (backend) => {
  it.for(controls)("$id carries its name, its value and its form", (wired) => {
    const { form } = made(backend, wired);
    const html = render(PageOf, { props: { form, wired, outside: true } }).body;
    const core = coreOf(form);
    const sent = Object.fromEntries(
      pathsOf(wired).map((path) => {
        const field = core.fields.get(path);
        const tags = named(html, field ? core.nameOf(field) : "");
        expect(tags.every((tag) => tag.includes(` form="${form.id}"`))).toBe(true);
        return [path, sending(html, tags)];
      }),
    );
    expect(sent).toEqual(asSent(wired.start));
  });

  it("locks the controls of a form that only a script can submit", () => {
    const { form } = made(backend, first);
    const html = render(PageOf, { props: { form, wired: first } }).body;
    // A remote form has an action: what is typed before the script runs is sent all the same.
    const locked = / (?:readonly=""|aria-readonly="true")/u.test(html);
    expect([form.ready, locked]).toEqual(backend === "createForm" ? [false, true] : [true, false]);
    // Locked for the moment: the control is drawn as it will be once the form is live.
    expect(html).not.toContain('data-readonly=""');
  });
});

describe("one page of every control", () => {
  it("is the same markup for either backend: only the names are the backend's", () => {
    const [plain, remote] = backends.map((backend) => {
      const { form } = made(backend, first);
      const html = render(EveryOf, { props: { form } }).body;
      const own = (html.match(/<(?:input|textarea)\b(?:[^>"]|"[^"]*")*>/gu) ?? []).filter(
        (tag) => tag.includes(` form="${form.id}"`) && / name="[^"]+"/u.test(tag),
      );
      return { inputs: own.length, numbers: own.filter((tag) => tag.includes('name="n:')).length };
    });
    expect(plain?.inputs).toBe(remote?.inputs);
    // A list that holds nothing has no input to name.
    expect(plain?.inputs).toBeGreaterThan(20);
    // A remote form says the kind of a value in its name, and a function's form has no need to.
    expect([plain?.numbers, (remote?.numbers ?? 0) > 0]).toEqual([0, true]);
  });
});
