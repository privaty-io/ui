import { DEV } from "esm-env";
import { tick } from "svelte";
import { warn } from "./warn.js";

/**
 * For a component that renders a main landmark: says so, in development, where the page has
 * another. Call it while the component initializes. A component that renders one only sometimes
 * says when (`renders`).
 */
export function warnOfMains(component: string, renders: () => boolean = () => true): void {
  if (!DEV) return;
  $effect(() => {
    // Read here, so that the effect runs again when the answer changes.
    const one = renders();
    let gone = false;
    // After whatever else the page renders with this one.
    void tick().then(() => {
      if (gone || !one || document.querySelectorAll('main, [role="main"]').length < 2) return;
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
