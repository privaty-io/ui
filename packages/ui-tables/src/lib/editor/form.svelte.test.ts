import "../testing/tailwind.fixture.css";
import { createForm } from "@privaty/ui-forms";
import { fakeForm, type FakeForm } from "@privaty/ui-forms/testing";
import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { cleanup } from "vitest-browser-svelte";
import { pointerAway, silence } from "../testing/page.fixture.js";
import { action, edit, editorCell, input, isOpen, ready } from "./editor-page.fixture.js";
import {
  editingOf,
  every,
  items,
  type Changed,
  type Made,
  type Updated,
} from "./editor.fixture.js";

// The other way to save: the page gives each editor a form of its own. One that sends what
// the page holds, as a remote form does, shows that every control belongs to it.

afterEach(async () => {
  cleanup();
  await pointerAway();
});

type Answer = NonNullable<Parameters<typeof fakeForm>[0]>["onsubmit"];

/** A form like a remote one for each editor, and the fakes behind them in the order they were made. */
function remote(onsubmit?: Answer): { made: Made; fakes: FakeForm<Record<string, unknown>>[] } {
  const fakes: FakeForm<Record<string, unknown>>[] = [];
  const made: Made = () => {
    const fake = fakeForm({ like: "sveltekit", id: `remote-${String(fakes.length)}`, onsubmit });
    fakes.push(fake);
    return fake.form;
  };
  return { made, fakes };
}

describe("a form of the page's", () => {
  it("is asked for once as an editor opens, with the row, or with nothing for a new one", async () => {
    const { made } = remote();
    const asked = vi.fn<Made>(made);
    await edit({ editorForm: asked });
    // It is a way to save both, so both can be done.
    await userEvent.click(action("edit", 1));
    await userEvent.fill(input("name"), "Hammer");
    expect(asked.mock.calls).toEqual([[items.at(1)]]);
    await userEvent.click(action("cancel"));
    await userEvent.click(action("add"));
    expect(asked.mock.calls).toEqual([[items.at(1)], [undefined]]);
  });

  it("starts from what the columns say, and sends what the page holds with the table's own values", async () => {
    const { made, fakes } = remote();
    const changed = vi.fn<Changed>();
    await edit({
      columns: every,
      editorForm: made,
      content: true,
      editing: { mode: "edit", key: 1 },
      oneditingchange: changed,
    });
    await ready();
    await userEvent.fill(input("name"), "Hammer");
    await expect.poll(() => action("save").disabled).toBe(false);
    await userEvent.click(action("save"));
    await expect.poll(() => fakes.at(0)?.submissions.length).toBe(1);
    expect(fakes.at(0)?.submissions.at(0)).toEqual({
      name: "Hammer",
      price: 40,
      active: true,
      tags: ["heavy"],
      from: "2027-01-01",
      to: "2027-03-31",
      // The key of each entry is the table's, in a hidden input, and the page's own is beside it.
      months: [
        { key: "jan", value: 3 },
        { key: "feb", value: 5 },
      ],
      source: "edit:Anvil",
    });
    await expect.poll(isOpen).toBe(false);
    expect([editingOf(), changed.mock.calls]).toEqual([null, [[null, { reason: "success" }]]]);
  });
});

describe("what the page's form answers", () => {
  it("shows under a control what its server refused, and stays open", async () => {
    const { made } = remote(() => ({ issues: [{ path: "name", message: "Taken." }] }));
    await edit({ editorForm: made, editing: { mode: "create" } });
    await ready();
    await userEvent.fill(input("name"), "Anvil");
    await expect.poll(() => action("save").disabled).toBe(false);
    await userEvent.click(action("save"));
    await expect
      .poll(() => editorCell("name").querySelector('[data-ui="field.error"]')?.textContent.trim())
      .toBe("Taken.");
    expect([isOpen(), input("name").value]).toEqual([true, "Anvil"]);
  });

  it("closes the editor where it is one made with `createForm`, whose submit is handed the values", async () => {
    const sent = vi.fn<(values: Record<string, unknown>) => void>();
    const made: Made = () => createForm({ initialValues: {}, submit: sent });
    await edit({ editorForm: made, editing: { mode: "edit", key: 3 } });
    await ready();
    await userEvent.fill(input("price"), "13");
    await expect.poll(() => action("save").disabled).toBe(false);
    await userEvent.click(action("save"));
    await expect.poll(() => sent.mock.calls.length).toBe(1);
    expect(sent.mock.lastCall).toEqual([{ name: "Chisel", price: 13, active: true }]);
    await expect.poll(isOpen).toBe(false);
  });
});

describe("a form of the page's beside a function to save with", () => {
  it("is the one that saves: the function is warned of, and never called", async () => {
    const warned = vi.spyOn(console, "warn").mockImplementation(silence);
    const updated = vi.fn<Updated>();
    const { made, fakes } = remote();
    await edit({ editorForm: made, onupdate: updated, editing: { mode: "edit", key: 1 } });
    await ready();
    await userEvent.fill(input("name"), "Hammer");
    await expect.poll(() => action("save").disabled).toBe(false);
    await userEvent.click(action("save"));
    await expect.poll(() => fakes.at(0)?.submissions.length).toBe(1);
    await expect.poll(isOpen).toBe(false);
    expect(updated).not.toHaveBeenCalled();
    expect(warned.mock.calls.map(([first]) => String(first)).join(" ")).toContain("editorForm");
    warned.mockRestore();
  });
});

describe("a form the page hands out a second time", () => {
  it("starts from the row again, and not from what was typed into it before", async () => {
    const { form } = fakeForm({ like: "function", id: "kept" });
    await edit({ editorForm: () => form });
    await userEvent.click(action("edit", 1));
    await ready();
    await userEvent.fill(input("name"), "Hammer");
    await userEvent.click(action("cancel"));
    await userEvent.click(action("edit", 1));
    await ready();
    expect([input("name").value, action("reset").disabled]).toEqual(["Bellows", true]);
    // And from another row's values for another row.
    await userEvent.click(action("cancel"));
    await userEvent.click(action("edit", 2));
    await expect.poll(() => input("name").value).toBe("Chisel");
  });
});
