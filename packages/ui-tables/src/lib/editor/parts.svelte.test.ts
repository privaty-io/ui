import { defaultUiConfig } from "@privaty/ui";
import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";
import { cleanup } from "vitest-browser-svelte";
import { tableIcons } from "../config.js";
import { part, pointerAway, silence } from "../testing/page.fixture.js";
import { action, edit, editorCell, editorRow, input } from "./editor-page.fixture.js";
import type { Created, Updated } from "./editor.fixture.js";

// What a project decides of the parts that editing adds: their names, their icons and their
// classes.

const create: Created = silence;
const update: Updated = silence;
const named = (name: string): string | null => action(name).getAttribute("aria-label");
const drawn = (name: string): string => action(name).querySelector("svg")?.innerHTML ?? "nothing";
const has = (element: Element | null, name: string): boolean =>
  element?.classList.contains(name) ?? false;

afterEach(async () => {
  cleanup();
  await pointerAway();
});

describe("the actions that editing adds", () => {
  it("are named by the labels of the config", async () => {
    const table = { add: "Ny", edit: "Ret", save: "Gem", reset: "Nulstil", cancel: "Fortryd" };
    await edit({ oncreate: create, onupdate: update, config: { labels: { table } } });
    expect([named("add"), named("edit")]).toEqual(["Ny", "Ret"]);
    await userEvent.click(action("edit"));
    expect([named("save"), named("reset"), named("cancel")]).toEqual(["Gem", "Nulstil", "Fortryd"]);
    await userEvent.click(action("cancel"));
    await userEvent.click(action("add"));
    // What saves a new row is named as what opened it.
    expect(named("save")).toBe("Ny");
  });

  it("are drawn with the icons of the config", async () => {
    const own = tableIcons(defaultUiConfig);
    await edit({
      onupdate: update,
      ondelete: silence,
      editing: { mode: "edit", key: 1 },
      config: { icons: { edit: own.delete, reset: own.delete } },
    });
    expect([
      drawn("delete") === "nothing",
      drawn("edit") === drawn("delete"),
      drawn("reset") === drawn("delete"),
    ]).toEqual([false, true, true]);
  });
});

describe("the parts that editing adds", () => {
  it("take the classes the table is given", async () => {
    const classes = {
      row: "its-row",
      cell: "its-cell",
      actions: "its-actions",
      headerLabel: "its-label",
      messageRow: "its-message",
    };
    await edit({
      onupdate: () => Promise.reject(new Error("offline")),
      classes,
      editing: { mode: "edit", key: 1 },
    });
    expect([
      has(editorRow(), "its-row"),
      has(editorCell("name"), "its-cell"),
      has(part("table.actions", editorRow()), "its-actions"),
      has(part("table.header-label"), "its-label"),
    ]).toEqual([true, true, true, true]);
    await userEvent.fill(input("name"), "Hammer");
    await expect.poll(() => action("save").disabled).toBe(false);
    await userEvent.click(action("save"));
    await expect
      .poll(() => has(document.querySelector('[data-ui="table.message-row"]'), "its-message"))
      .toBe(true);
  });
});
