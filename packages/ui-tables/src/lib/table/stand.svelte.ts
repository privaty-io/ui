import { untrack } from "svelte";
import type { FormController } from "@privaty/ui-forms";
import type { TableController } from "../controller/controller.svelte.js";
import { attach } from "../controller/link.js";
import { revealColumn, startAt, type Anchor } from "./scroll.js";

export interface StandOptions {
  scroller: () => HTMLElement | null;
  table: () => HTMLTableElement | null;
  initialColumn: () => string | undefined;
  loading: () => boolean;
  controller: () => TableController | undefined;
  /** The form of the editor that is open, which the controller hands on. */
  form: () => FormController | null;
  /** The controller drives another table already. */
  refused: () => void;
}

/**
 * Where a table stands sideways: at its `initialColumn` when it first shows, and wherever its
 * controller sends it. For a component's script: it takes hold of the controller in an effect,
 * and lets go in its cleanup.
 */
export function standing(given: StandOptions): void {
  let anchor: Anchor | undefined;
  let settled = false;

  $effect((): (() => void) | undefined => {
    const area = given.scroller();
    const grid = given.table();
    const field = untrack(given.initialColumn);
    if (!area || !grid || field === undefined) return undefined;
    const hold = startAt(area, grid, field);
    anchor = hold;
    return hold.stop;
  });

  // Rows that come after the table did change how wide its columns are.
  $effect(() => {
    if (given.loading() || settled) return;
    settled = true;
    anchor?.again();
  });

  $effect((): (() => void) | undefined => {
    const area = given.scroller();
    const grid = given.table();
    const controller = given.controller();
    if (!area || !grid || !controller) return undefined;
    const attached = controller[attach]({
      form: given.form,
      reveal(field, behavior) {
        // Where the table stands is the caller's from here on.
        anchor?.stop();
        const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
        revealColumn(area, grid, field, still ? "instant" : behavior);
      },
    });
    if (!attached) {
      given.refused();
      return undefined;
    }
    // Asked for before there was a table: it starts there, as at its `initialColumn`.
    if (attached.wanted !== undefined) {
      anchor?.stop();
      anchor = startAt(area, grid, attached.wanted);
    }
    return () => {
      anchor?.stop();
      attached.release();
    };
  });
}
