import { DEV } from "esm-env";
import { tick } from "svelte";
import { warn } from "../internal/warn.js";

function nameOf(landmark: Element): string {
  const ids = landmark.getAttribute("aria-labelledby");
  if (ids !== null) {
    const texts = ids
      .split(/\s+/u)
      .map((id) => document.querySelector(`#${CSS.escape(id)}`)?.textContent ?? "");
    return texts.join(" ").trim();
  }
  return landmark.getAttribute("aria-label")?.trim() ?? "";
}

/**
 * For a navigation landmark: says so, in development, where the page has another and the two
 * cannot be told apart, having one name or none. `element` and `name` are asked for as the
 * effect runs, so a name that changes is looked at again.
 */
export function warnOfNavs(element: () => Element | null, name: () => unknown): void {
  if (!DEV) return;
  $effect(() => {
    const own = element();
    // The name is read from the page. This says when to read it again.
    void name();
    let gone = false;
    // After whatever else the page renders with this one.
    void tick().then(() => {
      if (gone || !own) return;
      // One in a part of the page that takes no input is not there for the moment: a
      // drawer that is leaving still holds the list the sidebar beside it shows again.
      const others = [...document.querySelectorAll('nav, [role="navigation"]')].filter(
        (other) => other !== own && other.closest("[inert]") === null,
      );
      const mine = nameOf(own);
      if (!others.some((other) => nameOf(other) === mine)) return;
      warn(
        "NavList",
        mine === ""
          ? "the page has more than one navigation landmark, and this one has no name. Give " +
              "each an aria-label."
          : `the page has more than one navigation landmark named ${JSON.stringify(mine)}.`,
      );
    });
    return () => {
      gone = true;
    };
  });
}
