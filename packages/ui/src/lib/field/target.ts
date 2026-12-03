import { BROWSER } from "esm-env";
import { focusableSelector } from "../internal/focusable.js";

// Finding a field's target element, and what a press on the parts of a field that are not the
// control does: it moves focus to the control, and nothing else.

/** The element that carries the field's id: inside `root`, or `root` itself for a group. */
export function targetOf(root: ParentNode | null, id: string): HTMLElement | null {
  if (root instanceof HTMLElement && root.id === id) return root;
  return root?.querySelector<HTMLElement>(`[id="${CSS.escape(id)}"]`) ?? null;
}

/**
 * The text the user has put into a field's input since the server rendered it: typed before the
 * page hydrated, or put back by the browser after a reload. Undefined while the input holds what
 * the server wrote, and on a page the server did not render. It can be read while the component
 * that will hydrate the input initializes, and nowhere later: hydration puts the component's own
 * text there.
 */
export function textTypedEarly(uid: string, id: string): string | undefined {
  if (!BROWSER) return undefined;
  const element = targetOf(document.querySelector(`[data-field="${CSS.escape(uid)}"]`), id);
  const holdsText = element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement;
  // Compared with the browser's own record of the markup, not with what the component would
  // write: a browser reads line breaks its own way, and a server that was given no locale writes
  // a number in its own.
  return holdsText && element.value !== element.defaultValue ? element.value : undefined;
}

/**
 * Whether the user has changed a checkbox or radio since the server rendered it: `true` or
 * `false` for the state they left it in, undefined while it is as the server wrote it. Like
 * `textTypedEarly`, it can be read only while the component initializes.
 */
export function checkedEarly(uid: string, id: string): boolean | undefined {
  if (!BROWSER) return undefined;
  const element = targetOf(document.querySelector(`[data-field="${CSS.escape(uid)}"]`), id);
  if (!(element instanceof HTMLInputElement)) return undefined;
  return element.checked === element.defaultChecked ? undefined : element.checked;
}

function pressedSomethingFocusable(event: Event, within: Element): boolean {
  if (!(event.target instanceof Element)) return false;
  const hit = event.target.closest(focusableSelector);
  return hit !== null && hit !== within && within.contains(hit);
}

/**
 * For `mousedown` on a box: a press on an empty part of it, or on content that is not
 * interactive, focuses the control. Focus is moved here, before the browser takes it away from
 * the control, so a control that already has it never sees a blur.
 */
export function pressBox(event: MouseEvent, box: HTMLElement, target: HTMLElement | null): void {
  if (!target || event.button !== 0 || event.defaultPrevented) return;
  if (pressedSomethingFocusable(event, box)) return;
  event.preventDefault();
  target.focus();
}

/**
 * For `click` on a field's label. A text control gets focus from the browser. A button would be
 * clicked by it, and anything else gets nothing, so for those the click is cancelled and the
 * control focused. A checkbox, radio or switch toggles, as its native counterpart does.
 */
export function pressLabel(
  event: MouseEvent,
  label: HTMLElement,
  target: HTMLElement | null,
): void {
  if (!target || event.defaultPrevented || pressedSomethingFocusable(event, label)) return;
  if (target.matches("input, textarea, select, [role=checkbox], [role=radio], [role=switch]"))
    return;
  event.preventDefault();
  target.focus();
}
