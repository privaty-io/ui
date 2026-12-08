import { DEV } from "esm-env";
import { tick } from "svelte";
import { warn } from "./warn.js";

/**
 * For a component that renders a main landmark: says so, in development, where the page has
 * another. Call it while the component initializes.
 */
export function warnOfMains(component: string): void {
  if (!DEV) return;
  $effect(() => {
    let gone = false;
    // After whatever else the page renders with this one.
    void tick().then(() => {
      if (gone || document.querySelectorAll('main, [role="main"]').length < 2) return;
      warn(
        component,
        "the page has more than one main landmark. A scaffold placed in another takes the " +
          "main area of a SidebarPage with `bare`.",
      );
    });
    return () => {
      gone = true;
    };
  });
}
