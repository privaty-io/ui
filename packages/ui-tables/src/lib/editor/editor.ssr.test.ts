import { fakeForm } from "@privaty/ui-forms/testing";
import type { Component } from "svelte";
import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import { every, items, type Created, type EditorPage, type Updated } from "./editor.fixture.js";
import Page from "./editor.fixture.svelte";

// What a server writes of a table that can be edited: an editor the page asked for is there
// before a script has run, with what it starts from.

const PageOf = Page as unknown as Component<EditorPage>;

function saved(): void {
  // A save that is never asked for on a server.
}
const create: Created = saved;
const update: Updated = saved;

/** The opening tags that hold `marker`, without their classes. A class may hold a `>`. */
function tags(html: string, marker: string): string[] {
  const all = html.match(/<[a-z]+\b(?:[^>"]|"[^"]*")*>/gu) ?? [];
  return all.filter((tag) => tag.includes(marker)).map((tag) => tag.replace(/ class="[^"]*"/u, ""));
}

const attribute = (tag: string, name: string): string | undefined =>
  new RegExp(` ${name}="([^"]*)"`, "u").exec(tag)?.[1];

function served(page: Partial<EditorPage>): string {
  return render(PageOf, { props: { rows: items, ...page } }).body;
}

/** The value a server wrote into the control of a form path. */
const written = (body: string, name: string): string | undefined =>
  attribute(tags(body, ` name="${name}"`).at(0) ?? "", "value");

describe("an editor the page asks for, rendered on a server", () => {
  it("stands in the row's place with what the row holds, and cannot be saved yet", () => {
    const body = served({ onupdate: update, editing: { mode: "edit", key: 2 } });
    const rows = tags(body, 'data-ui="table.row"');
    expect(rows.map((row) => attribute(row, "data-editing"))).toEqual([undefined, "", undefined]);
    expect(attribute(tags(body, 'data-ui="table"').at(0) ?? "", "data-editing")).toBe("");
    expect([written(body, "name"), tags(body, 'data-editor=""').length]).toEqual(["Bellows", 3]);
    // No script has run: the form of `createForm` would send nothing.
    const save = tags(body, 'data-action="save"').at(0) ?? "";
    expect([attribute(save, "type"), save.includes(" disabled")]).toEqual(["submit", true]);
    // Every control belongs to the form in the actions, whose id the session has.
    const form = attribute(tags(body, "<form").at(0) ?? "", "id");
    expect([form, attribute(tags(body, ' name="name"').at(0) ?? "", "form")]).toEqual([form, form]);
    expect(form).toMatch(/-editor-1$/u);
  });

  it("is a row for a new one above the first, from what the columns say", () => {
    const body = served({ columns: every, oncreate: create, editing: { mode: "create" } });
    const rows = tags(body, 'data-ui="table.row"');
    expect(rows.map((row) => attribute(row, "data-editing") ?? "none")).toEqual([
      "",
      ...items.map(() => "none"),
    ]);
    // The key of each entry of a group is the table's, in a hidden input.
    expect([written(body, "months.0.key"), written(body, "months.1.key")]).toEqual(["jan", "feb"]);
    expect(attribute(tags(body, 'data-action="save"').at(0) ?? "", "aria-label")).toBe("Add row");
  });

  it("is not there for what the table cannot honour", () => {
    const body = served({ onupdate: update, editing: { mode: "create" } });
    expect([tags(body, 'data-editor=""').length, body.includes('data-action="save"')]).toEqual([
      0,
      false,
    ]);
  });

  it("has the form of the page's where the page gives one, with the page's own values in it", () => {
    const { form } = fakeForm({ like: "sveltekit", id: "remote-editor" });
    const body = served({
      editorForm: () => form,
      content: true,
      editing: { mode: "edit", key: 1 },
    });
    expect(attribute(tags(body, "<form").at(0) ?? "", "id")).toBe("remote-editor");
    expect([written(body, "name"), written(body, "source")]).toEqual(["Anvil", "edit:Anvil"]);
  });
});

describe("the header of a table that can be edited, rendered on a server", () => {
  it("marks a required column, and has the Add action where rows can be created", () => {
    const body = served({ oncreate: create });
    const name = body.slice(
      body.indexOf('data-column="name"'),
      body.indexOf('data-column="price"'),
    );
    expect([
      /data-ui="field\.marker"/u.test(name),
      /data-ui="field\.required-text"/u.test(name),
      tags(body, 'data-action="add"').length,
      tags(body, 'data-action="edit"').length,
    ]).toEqual([true, true, 1, 0]);
  });
});

const given = (): { form: ReturnType<typeof fakeForm>["form"] } => fakeForm({ like: "function" });
/** How many Add and how many Edit actions a server wrote. */
function counted(page: Partial<EditorPage>): number[] {
  const body = served(page);
  return [tags(body, 'data-action="add"').length, tags(body, 'data-action="edit"').length];
}

describe("the actions of a table for writing, rendered on a server", () => {
  it.for([
    ["a function to add with", { oncreate: create }, [1, 0]],
    ["a function to change with", { onupdate: update }, [0, 3]],
    [
      "both, and adding switched off",
      { oncreate: create, onupdate: update, creatable: false },
      [0, 3],
    ],
    [
      "both, and changing switched off",
      { oncreate: create, onupdate: update, editable: false },
      [1, 0],
    ],
    ["nothing to save with", {}, [0, 0]],
  ] as const)("are there by what the page gives: %s", ([, page, expected]) => {
    expect(counted(page)).toEqual(expected);
  });

  it("are both there for a form of the page's", () => {
    expect(counted({ editorForm: () => given().form })).toEqual([1, 3]);
  });

  it("are not there for what is switched on with no way to save", () => {
    expect(counted({ onupdate: update, creatable: true })).toEqual([0, 3]);
    expect(counted({ oncreate: create, editable: true })).toEqual([1, 0]);
  });
});
