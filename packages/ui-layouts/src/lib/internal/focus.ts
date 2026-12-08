// Where the focus goes as a scaffold takes what held it out of the page.

/**
 * Gives the focus to `first` if it is still in the page, else to the pane. A pane that is no
 * tab stop takes the focus from a script for as long as it holds it, and is none afterwards.
 */
export function focusPane(pane: HTMLElement | null | undefined, first?: HTMLElement | null): void {
  if (first?.isConnected === true) {
    first.focus();
    if (document.activeElement === first) return;
  }
  if (!pane) return;
  if (!pane.hasAttribute("tabindex")) {
    pane.setAttribute("tabindex", "-1");
    pane.addEventListener(
      "blur",
      () => {
        pane.removeAttribute("tabindex");
      },
      { once: true },
    );
  }
  pane.focus();
}
