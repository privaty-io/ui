import { DEV } from "esm-env";
import { getContext, setContext } from "svelte";
import type { FormController } from "../controller/controller.js";

const contextKey = Symbol("privaty-ui.form");

/** For `Form`: the controller of everything inside it. */
export function setForm<Values, Result>(form: FormController<Values, Result>): void {
  setContext(contextKey, form);
}

/**
 * The controller of the nearest `Form` around the calling component, or `undefined` where there
 * is none. Call it while the component initializes. It is how a piece of a project's own (a
 * save indicator, a submit control) finds its form.
 */
export function getForm<Values = unknown, Result = unknown>():
  | FormController<Values, Result>
  | undefined {
  return getContext<FormController<Values, Result> | undefined>(contextKey);
}

/**
 * The form of a piece of this package: its `form` prop, or the `Form` around it. `null` is a
 * form that is not there at the moment, and no mistake. A piece with neither warns in
 * development and goes on without one.
 */
export function formOf<Values = unknown>(
  name: string,
  given: () => FormController<Values> | null | undefined,
): () => FormController<Values> | null {
  const around = getForm<Values>();
  if (DEV && given() === undefined && around === undefined) {
    console.warn(
      `[@privaty/ui-forms] ${name}: no form. Render it inside a Form, or give it the controller as \`form\`.`,
    );
  }
  return () => {
    const own = given();
    return own === undefined ? (around ?? null) : own;
  };
}
