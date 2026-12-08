import { afterEach, describe, expect, it, vi } from "vitest";
import { userEvent } from "vitest/browser";
import { cleanup, render } from "vitest-browser-svelte";
import { pointerAway } from "../testing/page.fixture.js";
import Page from "./nested.fixture.svelte";
import type { PieceSaved, WholeSaved } from "./nested.fixture.js";

// A table in the detail of a row is a table of its own: its editor is another session, with
// another form, beside the one of the row it stands under.

afterEach(async () => {
  cleanup();
  await pointerAway();
});

const editors = (): HTMLElement[] => [
  ...document.querySelectorAll<HTMLElement>('tr[data-ui="table.row"][data-editing]'),
];

function inside(row: HTMLElement | undefined, selector: string): HTMLInputElement {
  const found = row?.querySelector<HTMLInputElement>(selector);
  if (!found) throw new Error(`no ${selector} in that editor`);
  return found;
}

const text = (row: HTMLElement | undefined): HTMLInputElement =>
  inside(row, 'input:not([type="hidden"])');
const save = (row: HTMLElement | undefined): HTMLInputElement =>
  inside(row, '[data-action="save"]');

describe("the editor of a table inside the detail of a row that is edited", () => {
  it("is open beside the row's own, and each saves what is its own", async () => {
    const [whole, piece] = [vi.fn<WholeSaved>(), vi.fn<PieceSaved>()];
    await render(Page, { onwhole: whole, onpiece: piece });
    await expect
      .poll(() => editors().map((row) => row.querySelector("form")?.dataset.ready))
      .toEqual(["", ""]);
    const [outer, inner] = editors();
    expect([text(outer).value, text(inner).value]).toEqual(["Anvil", "Horn"]);
    // Two forms, and each control belongs to the one of its own row.
    expect(text(outer).form === text(inner).form).toBe(false);

    await userEvent.fill(text(outer), "Hammer");
    await userEvent.fill(text(inner), "Grip");
    await expect.poll(() => save(inner).disabled).toBe(false);
    await userEvent.click(save(inner));
    await expect.poll(() => piece.mock.calls.length).toBe(1);
    expect(piece.mock.lastCall?.at(0)).toEqual({ name: "Grip" });
    await expect.poll(() => editors().length).toBe(1);
    // The row's own editor is as it was, with what was typed into it.
    expect([whole.mock.calls.length, text(editors().at(0)).value]).toEqual([0, "Hammer"]);

    text(editors().at(0)).focus();
    await userEvent.keyboard("{Enter}");
    await expect.poll(() => whole.mock.calls.length).toBe(1);
    expect(whole.mock.lastCall?.at(0)).toEqual({ name: "Hammer" });
    expect(piece.mock.calls.length).toBe(1);
  });
});
