import { focusQuietly } from "@privaty/ui";

// Where the focus goes as a scaffold takes what held it out of the page.

/**
 * Gives the focus to `first` if it is still in the page, else to the pane. A pane that is no
 * tab stop takes the focus from a script for as long as it holds it, and is none afterwards.
 * The ring shows after a key and not after a press: the component that calls this calls core's
 * `watchModality()` in an effect.
 */
export function focusPane(pane: HTMLElement | null | undefined, first?: HTMLElement | null): void {
  if (first?.isConnected === true) {
    focusQuietly(first);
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
  focusQuietly(pane);
}
