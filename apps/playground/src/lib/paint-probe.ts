// A check for a phone, and no part of the library. iOS draws the page under its toolbar and
// around its keyboard, and nothing that is `position: fixed` below the end of the layout
// viewport. Two blocks that are not fixed stand across that end: one in the page, one in the
// top layer. A screenshot with the page panned for a field shows which of them is drawn there.

const tall = 264;
const above = 24;

function block(label: string, left: string, color: string): HTMLDivElement {
  const element = document.createElement("div");
  element.textContent = label;
  element.setAttribute("aria-hidden", "true");
  element.style.cssText =
    `position:absolute;inset:auto;left:${left};width:50%;height:${String(tall)}px;margin:0;` +
    `border:0;padding:4px 8px;box-sizing:border-box;overflow:visible;background:${color};` +
    "color:#000;font:600 12px/16px system-ui;pointer-events:none;z-index:2147483647";
  document.body.append(element);
  return element;
}

/** Shows the two blocks and keeps them at the end of the layout viewport. Returns what ends it. */
export function paintProbe(): () => void {
  const root = document.documentElement;
  const blocks = [block("in the page", "0", "#ff4fd8"), block("top layer", "50%", "#3fd0ff")];
  blocks[1]?.setAttribute("popover", "manual");
  blocks[1]?.showPopover();

  // How tall the page is without them: they are never placed past its end, or the page
  // would grow under every scroll.
  let natural = 0;
  const measure = (): void => {
    for (const element of blocks) element.style.display = "none";
    natural = root.scrollHeight;
    for (const element of blocks) element.style.display = "block";
  };
  const place = (): void => {
    const end = Math.min(window.scrollY + window.innerHeight, natural);
    for (const element of blocks) element.style.top = `${String(end - above)}px`;
  };
  const again = (): void => {
    measure();
    place();
  };
  again();

  const controller = new AbortController();
  const { signal } = controller;
  window.addEventListener("scroll", place, { passive: true, signal });
  window.addEventListener("resize", again, { signal });
  window.visualViewport?.addEventListener("resize", place, { signal });
  window.visualViewport?.addEventListener("scroll", place, { signal });
  return () => {
    controller.abort();
    for (const element of blocks) element.remove();
  };
}
