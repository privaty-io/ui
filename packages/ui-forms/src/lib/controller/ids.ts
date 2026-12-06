import { BROWSER } from "esm-env";

let count = 0;

/**
 * The id of a form that was given none. A server counts for every response it renders and a
 * browser for its page, so the two are told apart: an id a server made is never one the browser
 * goes on to make.
 */
export function nextFormId(): string {
  count += 1;
  return `ui-form-${BROWSER ? "" : "s"}${count}`;
}
