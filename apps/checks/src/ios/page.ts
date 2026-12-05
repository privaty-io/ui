// What the simulator checks run in the page, as function bodies: a check has no DOM types.

/**
 * Notes every touch, press and focus the page is given, for `READ` to hand over, and every
 * move of the page and of what can be seen of it, for `MOVED`. A scroll inside a modal is no
 * move of the page: it does not reach the window.
 */
export const WATCH = `
  window.seen = [];
  window.moved = [];
  const moved = (what) => () => {
    const view = window.visualViewport;
    window.moved.push(what + " " + Math.round(window.scrollY) + " " + Math.round(view.pageTop) + " " + Math.round(view.offsetTop));
  };
  window.addEventListener("scroll", moved("page"));
  window.visualViewport.addEventListener("scroll", moved("visual"));
  window.shifted = [];
  const part = (target) => target?.dataset?.ui ?? target?.tagName ?? "document";
  const shifted = (what) => (event) => {
    const view = window.visualViewport;
    const detail = event.propertyName ?? Math.round(event.target?.scrollTop ?? view.height);
    if (window.shifted.length < 60) window.shifted.push(what + " " + part(event.target) + " " + detail);
  };
  window.visualViewport.addEventListener("resize", shifted("resized"));
  window.visualViewport.addEventListener("scroll", shifted("panned"));
  document.addEventListener("transitionend", shifted("transition"), true);
  document.addEventListener("scroll", shifted("scrolled"), true);
  const said = (element) =>
    element.tagName + " " + (element.labels?.[0]?.textContent ?? element.textContent ?? "").trim().slice(0, 24);
  for (const type of ["touchstart", "pointerdown", "click", "focusin"]) {
    document.addEventListener(type, (event) => {
      const point = event.touches?.[0] ?? event;
      const place = point.clientX === undefined ? "" : " " + Math.round(point.clientX) + "," + Math.round(point.clientY);
      window.seen.push(type + place + " " + said(event.target));
    }, true);
  }`;

/** What the browser reports of its viewports, and where the modal and the field stand. */
export const READ = `
  const view = window.visualViewport;
  const root = getComputedStyle(document.documentElement);
  const round = (value) => Math.round(value * 10) / 10;
  const frame = (element) => {
    if (!element) return null;
    const box = element.getBoundingClientRect();
    return { top: round(box.top), bottom: round(box.bottom), height: round(box.height) };
  };
  const focused = document.activeElement;
  return {
    inner: [window.innerWidth, window.innerHeight],
    visual: { height: round(view.height), top: round(view.offsetTop), pageTop: round(view.pageTop), scale: view.scale },
    scrollY: round(window.scrollY),
    published: [root.getPropertyValue("--ui-visual-viewport-top"), root.getPropertyValue("--ui-visual-viewport-height")],
    focused: focused ? focused.tagName + (focused.labels?.[0] ? " " + focused.labels[0].textContent.trim() : "") : null,
    field: focused && focused !== document.body ? frame(focused) : null,
    surface: frame(document.querySelector('[role="dialog"]')),
    seen: (window.seen ?? []).splice(0),
  };`;

/** Brings the field a label names, or the button with that text, into the middle of the page. */
export const reveal = (text: string): string => `
  const text = ${JSON.stringify(text)};
  const named = [...document.querySelectorAll("label")].find((entry) => entry.textContent.trim() === text);
  const control = named
    ? document.getElementById(named.htmlFor)
    : [...document.querySelectorAll("main button")].find((entry) => entry.textContent.trim() === text);
  control?.scrollIntoView({ block: "center" });
  return control ? control.tagName : null;`;

/** Whether the field a label names has the focus. */
export const focusOn = (label: string): string =>
  `document.activeElement?.labels?.[0]?.textContent.trim() === ${JSON.stringify(label)}`;

export const MODAL_OPEN = `document.querySelector('[role="dialog"]') !== null`;

/** How large the button with this text in the open modal is, as the page has it. */
export const sizeInModal = (text: string): string => `
  const button = [...document.querySelectorAll('[role="dialog"] button')].find(
    (entry) => entry.textContent.trim() === ${JSON.stringify(text)},
  );
  const box = button?.getBoundingClientRect();
  return box ? { width: box.width, height: box.height } : null;`;

/** The moves of the page since this was last asked. */
export const MOVED = "return (window.moved ?? []).splice(0);";

/** What scrolled, what the viewport did and which transitions ended since it was last asked. */
export const SHIFTED = "return (window.shifted ?? []).splice(0);";

/** How far each part of the open modal that scrolls is scrolled. */
export const SCROLLED = `
  const parts = [...document.querySelectorAll('[role="dialog"], [data-ui$=".backdrop"], [data-ui$=".body"]')];
  return parts.filter((part) => part.scrollHeight > part.clientHeight).map((part) => part.dataset.ui + " " + Math.round(part.scrollTop) + " of " + (part.scrollHeight - part.clientHeight));`;

/** Whether the page is loaded and laid out for the phone, as wide as its screen. */
export const LAID_OUT =
  'return document.readyState === "complete" && window.visualViewport.scale === 1 && window.innerWidth < 700;';

/** The box a dialog scrolls in as a whole: how far it is scrolled, and what room it has. */
export const BACKDROP = `
  const veil = document.querySelector('[data-ui="dialog.backdrop"]');
  if (!veil) return null;
  const style = getComputedStyle(veil);
  const box = veil.getBoundingClientRect();
  return {
    scrolled: Math.round(veil.scrollTop),
    content: veil.scrollHeight,
    room: veil.clientHeight,
    box: [Math.round(box.top), Math.round(box.height)],
    padding: [style.paddingTop, style.paddingBottom],
    overflow: style.overflowY,
    display: style.display,
  };`;

/** Sets the switch a label names the other way, and gives what it says then. */
export const toggle = (label: string): string => `
  const named = [...document.querySelectorAll("label")].find(
    (entry) => entry.textContent.trim() === ${JSON.stringify(label)},
  );
  const control = named ? document.getElementById(named.htmlFor) : null;
  control?.click();
  return control ? control.checked : null;`;
