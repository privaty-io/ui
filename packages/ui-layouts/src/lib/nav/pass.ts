import { getContext, setContext } from "svelte";
import type { NavRoster } from "./roster.svelte.js";

// A `NavList` renders what it holds twice. Which entry is current depends on all of them, and
// on a server an entry is written before the ones after it exist: so the list goes through
// them once to learn which there are, and draws them after that.

export interface NavPass {
  /** `survey`: an entry says what it is and draws nothing. `draw`: it is drawn. */
  readonly kind: "survey" | "draw";
  readonly roster: NavRoster;
  /** The variant of the list, which its entries are drawn in. */
  readonly variant: string;
}

const key = Symbol("@privaty/ui-layouts.nav-pass");

/** For `NavPass`: everything rendered inside it belongs to this run. */
export function setPass(pass: NavPass): void {
  setContext(key, pass);
}

/** The run an entry is rendered in. `undefined` outside a `NavList`. */
export function usePass(): NavPass | undefined {
  return getContext<NavPass | undefined>(key);
}
