import { vi } from "vitest";

/**
 * A visual viewport a test can make smaller and pan, as an on-screen keyboard and the browser
 * under it do. No test browser has a keyboard.
 */
export class FakeViewport extends EventTarget {
  width = window.innerWidth;
  height = window.innerHeight;
  offsetTop = 0;
  offsetLeft = 0;
  pageTop = 0;
  pageLeft = 0;
  scale = 1;

  /** The keyboard comes or goes: so much can be seen, and the browser has panned so far. */
  resize(height: number, offsetTop = 0): void {
    this.height = height;
    this.offsetTop = offsetTop;
    this.dispatchEvent(new Event("resize"));
  }

  /** The browser, or a finger, pans what can be seen. */
  pan(offsetTop: number): void {
    this.offsetTop = offsetTop;
    this.dispatchEvent(new Event("scroll"));
  }
}

/**
 * Puts a fake visual viewport in the window's place. Call it before the modal opens, and
 * `vi.unstubAllGlobals()` in `afterEach`.
 */
export function fakeViewport(): FakeViewport {
  const fake = new FakeViewport();
  vi.stubGlobal("visualViewport", fake);
  return fake;
}

/**
 * Makes every element report its place as WebKit does once the page has been panned: counted
 * from the visual viewport, while `left` and `top` of a fixed element still count from the
 * layout viewport. `past` is how far iOS has panned beyond the end of the page, which its
 * `offsetTop` does not say. `vi.restoreAllMocks()` in `afterEach`.
 */
export function countFromVisual(view: FakeViewport, past = 0): void {
  // eslint-disable-next-line @typescript-eslint/unbound-method -- called with its element below
  const real = Element.prototype.getBoundingClientRect;
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function shifted(
    this: Element,
  ) {
    const rect = real.call(this);
    const y = rect.y - view.offsetTop - past;
    return new DOMRect(rect.x - view.offsetLeft, y, rect.width, rect.height);
  });
}

/** Makes the page say it is on iOS, where the page is kept from being panned for a field. */
export function onIos(): void {
  vi.spyOn(CSS, "supports").mockReturnValue(true);
}

/** What the root publishes of the visual viewport: its height and its top, or empty strings. */
export function published(): [string, string] {
  const { style } = document.documentElement;
  return [
    style.getPropertyValue("--ui-visual-viewport-height"),
    style.getPropertyValue("--ui-visual-viewport-top"),
  ];
}
