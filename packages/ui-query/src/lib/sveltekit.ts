/// <reference types="@sveltejs/kit" preserve="true" />
// Public module of `@privaty/ui-query/sveltekit`: the address bar of a SvelteKit app as the
// place a query state keeps its view. The main entry imports nothing of SvelteKit's.
import { goto } from "$app/navigation";
import { page } from "$app/state";
import type { QueryUrlBinding } from "./state/types.js";
import { paramBinding, type QueryParamOptions } from "./sveltekit/param.js";

export type { QueryParamOptions } from "./sveltekit/param.js";

/**
 * The search parameter `name` of the page's address, for `url` of `createQueryState`:
 *
 * ```ts
 * const list = createQueryState({ definition, url: queryParam() });
 * ```
 *
 * A change navigates to the same page with the parameter set, and every other parameter, the
 * scroll position and the focus as they are. It navigates, and does not only rewrite the
 * address, so that the page's `load` runs again for the new value. The view a page starts
 * with has no parameter.
 */
export function queryParam(name = "q", options: QueryParamOptions = {}): QueryUrlBinding {
  return paramBinding(name, options, {
    url: () => page.url,
    go: (url, replace) => goto(url, { replace, reset: false }),
  });
}
