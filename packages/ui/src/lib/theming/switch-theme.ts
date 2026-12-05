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

// One crossfade at a time. Starting a second one while the first is still running makes the
// browser drop the first, and a browser that is asked to do that in quick succession (a key
// held down on a theme toggle) can stop answering.
let crossfading = false;
// The changes waiting for the snapshot of the page as it was. Undefined once they have landed.
let waiting: (() => void)[] | undefined;

function applyAtOnce(apply: () => void): void {
  // A constructed sheet, not a style element: a content security policy without inline styles
  // refuses the element, and the page would fade piece by piece.
  const suppressor = new CSSStyleSheet();
  suppressor.replaceSync("*, *::before, *::after { transition: none !important; }");
  document.adoptedStyleSheets.push(suppressor);
  try {
    apply();
  } finally {
    // Force the styles to be computed while transitions are off, then let a frame paint
    // before they come back.
    void document.documentElement.offsetWidth;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.adoptedStyleSheets = document.adoptedStyleSheets.filter(
          (sheet) => sheet !== suppressor,
        );
      });
    });
  }
}

// The changes that wait together come from callers that know nothing of each other, so one that
// throws does not keep the rest from landing.
function runEach(changes: (() => void)[], from = 0): void {
  if (from >= changes.length) return;
  try {
    changes[from]();
  } finally {
    runEach(changes, from + 1);
  }
}

function applyWaiting(): void {
  const changes = waiting ?? [];
  waiting = undefined;
  // Also inside a view transition: its incoming side is rendered live, so an element transition
  // would still be half-way when the snapshot is taken.
  applyAtOnce(() => {
    runEach(changes);
  });
}

function crossfadeOver(): void {
  crossfading = false;
  // Only when the browser dropped the crossfade without ever asking for the changes.
  if (waiting) applyWaiting();
}

export function switchTheme(apply: () => void): void {
  if (typeof document === "undefined") {
    apply();
    return;
  }
  if (crossfading) {
    // A switch during a crossfade joins it. Before the snapshot it waits its turn, so changes
    // land in the order they were made; after it, the incoming side is live and shows it.
    if (waiting) waiting.push(apply);
    else applyAtOnce(apply);
    return;
  }
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion || typeof document.startViewTransition !== "function") {
    applyAtOnce(apply);
    return;
  }
  crossfading = true;
  waiting = [apply];
  const transition = document.startViewTransition(applyWaiting);
  void transition.finished.then(crossfadeOver, crossfadeOver);
  // A crossfade the browser skips (the page is hidden, or the project started a transition of
  // its own) still lands the change, so the rejection that reports the skip is not an error.
  transition.ready.catch(ignore);
  transition.updateCallbackDone.catch(ignore);
}
