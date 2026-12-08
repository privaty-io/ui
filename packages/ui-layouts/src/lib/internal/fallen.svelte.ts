import { on } from "svelte/events";

type Place = () => HTMLElement | null | undefined;

const seen = (box: HTMLElement): boolean => box.checkVisibility({ visibilityProperty: true });

/**
 * Says whether a browser took the focus from `box` because a style hid the box, and nothing
 * has taken it since. Chromium does that the moment the style applies, a frame before the
 * viewport is known to have changed: whoever hands the focus on as the arrangement changes
 * finds it on the body by then. Call it while the component initializes. `take()` answers
 * once.
 */
export function fallenFrom(box: Place): { take: () => boolean } {
  let fell = false;
  const taken = (): void => {
    fell = false;
  };
  $effect(() => {
    const element = box();
    const stop = element
      ? on(element, "focusout", (event) => {
          if (event.relatedTarget !== null || seen(element)) return;
          fell = true;
          document.addEventListener("focusin", taken, { once: true, capture: true });
        })
      : undefined;
    return () => stop?.();
  });
  return {
    take: () => {
      const active = document.activeElement;
      const answer = fell && (active === null || active === document.body);
      fell = false;
      return answer;
    },
  };
}
