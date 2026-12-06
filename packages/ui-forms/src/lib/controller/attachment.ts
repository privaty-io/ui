import type { Attachment } from "svelte/attachments";

function isAttachment(value: unknown): value is Attachment<HTMLElement> {
  return typeof value === "function";
}

/**
 * The attachment in the props of `form.field` and its siblings, for a control that is wired by
 * hand and takes the props apart: `<input {@attach attachmentOf(color)} … />`. With it the form
 * knows where the control is, counts it as mounted only while it is in the page, and can move
 * focus to it. A control that is handed the props by spread needs nothing of this.
 */
export function attachmentOf(wiring: object): Attachment<HTMLElement> {
  for (const key of Object.getOwnPropertySymbols(wiring)) {
    const found: unknown = Reflect.get(wiring, key);
    if (isAttachment(found)) return found;
  }
  throw new TypeError("Form: these are no props of the wiring, and hold no attachment.");
}
