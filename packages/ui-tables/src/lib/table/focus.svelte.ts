import { flushSync, tick } from "svelte";

// Focus is never left on what is no longer there. A row that leaves with the focus in it,
// and a question about a row that is gone when it is answered, hand it to the scroller. An
// editor that closes hands it to the action that opened it.

function adrift(): boolean {
  const active = document.activeElement;
  return active === null || active === document.body;
}

/**
 * For a press on a button that closes what it stands in. Safari focuses nothing for a press
 * on a button and takes the focus from the field that had it: the focus would be on the page
 * as the editor goes, and nothing there would know to hand it on. Call it with what was
 * pressed, before it acts.
 */
export function takeFocus(pressed: EventTarget | null): void {
  if (pressed instanceof HTMLElement && adrift()) pressed.focus({ preventScroll: true });
}

const nothing: { tabindex?: number } = {};
const stop: { tabindex?: number } = { tabindex: -1 };

export class TableFocus {
  readonly #scroller: () => HTMLElement | null;
  #holding = $state(false);

  constructor(scroller: () => HTMLElement | null) {
    this.#scroller = scroller;
  }

  /**
   * What the scroller is given while it holds the focus: a tab index for that moment alone,
   * since with one of its own a press on its text would take the focus from a field. It is
   * state the table passes on, and no attribute set from outside: the scroller's component
   * writes its attributes again whenever one of them changes, and would take it away.
   */
  get attributes(): { tabindex?: number } {
    return this.#holding ? stop : nothing;
  }

  #hold(scroller: HTMLElement): void {
    // Held by state whatever the scroller has: a tab index of its own may go as its content
    // changes, and the focus with it.
    if (!this.#holding) {
      this.#holding = true;
      flushSync();
      const release = (): void => {
        this.#holding = false;
      };
      scroller.addEventListener("blur", release, { once: true });
    }
    scroller.focus({ preventScroll: true });
  }

  /** For the moment before the rows change: what has the focus in the table may be about to go. */
  follow(): void {
    const scroller = this.#scroller();
    const active = document.activeElement;
    if (!scroller || !(active instanceof HTMLElement) || !scroller.contains(active)) return;
    void tick().then(() => {
      if (!active.isConnected && adrift()) this.#hold(scroller);
    });
  }

  /**
   * For the moment before an editor leaves the page. Where the focus is in it, the focus goes
   * to the action that opened it, by its id, and to the scroller where that is gone as well.
   */
  after(opener: string): void {
    const scroller = this.#scroller();
    const active = document.activeElement;
    // The nearest scroller: an editor of a table inside a detail is that table's.
    const inside = active?.closest("tr[data-editing], [data-ui='table.scroll']");
    if (!scroller || !(inside instanceof HTMLTableRowElement) || !scroller.contains(inside)) return;
    // A control is left while it is still whole. Taken out of the page with the focus in
    // it, it would be told so after what it reads has gone: the arguments of the snippet it
    // was written in.
    if (active instanceof HTMLElement) active.blur();
    void tick().then(() => {
      if (!adrift()) return;
      const action = scroller.querySelector<HTMLElement>(`[id="${CSS.escape(opener)}"]`);
      if (action) action.focus();
      else this.#hold(scroller);
    });
  }

  /** For when a layer that was opened from `opener` has closed: the opener may be gone by now. */
  back(opener: HTMLElement | null): void {
    void tick().then(() => {
      const scroller = this.#scroller();
      if (scroller && opener?.isConnected === false && adrift()) this.#hold(scroller);
    });
  }
}
