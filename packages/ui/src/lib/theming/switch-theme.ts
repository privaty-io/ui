/**
 * Runs a restyle of the whole page as one change.
 *
 * Elements carry transitions for their own interaction states. A theme switch would otherwise
 * animate each of them on its own duration, so borders lag behind backgrounds and the page
 * passes through a half-switched frame. Here the change lands with element transitions
 * suppressed, and where the View Transitions API exists the page crossfades as one snapshot.
 * With reduced motion requested the change is instant.
 *
 * `ThemeProvider` sends its changes through this. Call it yourself for a restyle of your own:
 *
 *     switchTheme(() => {
 *       document.documentElement.dataset.brand = next;
 *     });
 */
function ignore(): void {
  // Nothing to do: see where it is used.
}

export function switchTheme(apply: () => void): void {
  if (typeof document === "undefined") {
    apply();
    return;
  }

  // Also inside a view transition: its incoming side is rendered live, so an element transition
  // would still be half-way when the snapshot is taken.
  const applyAtOnce = (): void => {
    const suppressor = document.createElement("style");
    suppressor.textContent = "*, *::before, *::after { transition: none !important; }";
    document.head.append(suppressor);
    try {
      apply();
    } finally {
      // Force the styles to be computed while transitions are off, then let a frame paint
      // before they come back.
      void document.documentElement.offsetWidth;
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          suppressor.remove();
        });
      });
    }
  };

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduceMotion && typeof document.startViewTransition === "function") {
    const transition = document.startViewTransition(applyAtOnce);
    // A second switch before the first has finished skips the first one's crossfade. The change
    // itself still lands, so the rejection that reports the skip is not an error.
    transition.ready.catch(ignore);
    transition.finished.catch(ignore);
    transition.updateCallbackDone.catch(ignore);
    return;
  }
  applyAtOnce();
}
