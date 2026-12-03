import { untrack } from "svelte";

// Content that appears and disappears stays in the page for exactly as long as it can be seen:
// while it is open, and while its exit transition runs.

export interface PresenceOptions {
  open: () => boolean;
  /** The element that carries `data-state`, once it is in the page. */
  element: () => HTMLElement | null;
  /** The content has left: its exit transition is over, or it has none. */
  onexited?: () => void;
}

function ends(animation: Animation): boolean {
  const end = animation.effect?.getComputedTiming().endTime;
  return typeof end === "number" && Number.isFinite(end);
}

// What is still moving on the way out. Asking for the animations makes the browser apply the
// closed state first, so a transition that it starts is in the list. One that never ends (a
// spinner inside) is not waited for.
async function exited(element: HTMLElement | null): Promise<void> {
  const all = element?.getAnimations({ subtree: true }) ?? [];
  const running = all.filter((animation) => ends(animation));
  // One that is cancelled, by a turn back or by leaving the page, is over as well.
  await Promise.allSettled(
    running.map(async (animation) => {
      await animation.finished;
    }),
  );
}

/**
 * Render the content while `present`, with `data-state={state}` on its element, and make it
 * inert while `leaving`. The recipe animates from those: a starting style for the way in, and
 * `data-[state=closed]:` for the way out. Create it while the component initializes.
 */
export class Presence {
  /** In the page: open, or on its way out. Always false on a server. */
  present = $state(false);
  readonly #open: () => boolean;

  constructor(options: PresenceOptions) {
    this.#open = options.open;
    let turn = 0;
    // After the template has written the state, which is what starts a transition.
    $effect(() => {
      const open = options.open();
      const mine = ++turn;
      if (open) {
        this.present = true;
        return;
      }
      if (!untrack(() => this.present)) return;
      void exited(untrack(options.element)).then(() => {
        // Opened again meanwhile: the transition was reversed, and the content stays.
        if (mine !== turn) return;
        this.present = false;
        options.onexited?.();
      });
    });
  }

  get state(): "open" | "closed" {
    return this.#open() ? "open" : "closed";
  }

  /** Closed and still to be seen. It takes no focus and no presses. */
  get leaving(): boolean {
    return this.present && !this.#open();
  }
}
