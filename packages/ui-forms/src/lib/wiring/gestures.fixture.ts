import type { Component } from "svelte";
import { expect } from "vitest";
import type { Wired } from "./sheet.fixture.js";

// What a user does to a control, as short as it goes. Each ends with the value committed.
// The browser's hands are fetched when a gesture is made: a server test reads the table of
// controls, and `vitest/browser` cannot be imported there.

async function hands() {
  const { userEvent } = await import("vitest/browser");
  return userEvent;
}

export type Loose = Wired["component"];

/** A component of core, whose own props type is a generic one. */
export function loose(component: unknown): Loose {
  return component as Component<Record<string, unknown>>;
}

export function one(root: ParentNode, selector: string, at = 0): HTMLElement {
  const found = [...root.querySelectorAll<HTMLElement>(selector)].at(at);
  if (!found) throw new Error(`nothing matches ${selector} at ${at}`);
  return found;
}

/** Leaves the control for the form's button, which settles what was typed. */
export function leave(): void {
  one(document, 'button[type="submit"]').focus();
}

/** Types into the control's input and leaves it. */
export { hands };

export function typed(selector: string, text: string): Wired["edit"] {
  return async (root) => {
    const user = await hands();
    await user.fill(one(root, selector), text);
    leave();
  };
}

/** Presses the control's part: the second box, radio or segment. */
export function pressed(selector: string, at = 0): Wired["edit"] {
  return async (root) => {
    const user = await hands();
    await user.click(one(root, selector, at));
  };
}

async function open(root: HTMLElement, trigger: string): Promise<void> {
  // At its corner: a press in the middle of a box with tags can land on a tag's button.
  const user = await hands();
  await user.click(one(root, trigger), { position: { x: 4, y: 4 } });
  await expect.poll(() => root.querySelector('[role="option"]')).toBeInstanceOf(HTMLElement);
}

/** Opens the list of a chooser and presses its second option. */
export function chosen(trigger: string): Wired["edit"] {
  return async (root) => {
    const user = await hands();
    await open(root, trigger);
    await user.click(one(root, '[role="option"]', 1));
    await user.keyboard("{Escape}");
  };
}

/** One step up in a part of a date or a time, and out of the control. */
export function stepped(part: string, at = 0): Wired["edit"] {
  return async (root) => {
    const segment = one(root, `[data-segment="${part}"]`, at);
    // A segment is typed into once the page has mounted.
    await expect.poll(() => segment.isContentEditable).toBe(true);
    segment.focus();
    const user = await hands();
    await user.keyboard("{ArrowUp}");
    leave();
  };
}

/** Presses these days of a calendar, one after the other. */
export function picked(...days: string[]): Wired["edit"] {
  return async (root) => {
    const user = await hands();
    await days.reduce(
      (before, day) => before.then(() => user.click(one(root, `[data-unit="${day}"]`))),
      Promise.resolve(),
    );
  };
}
