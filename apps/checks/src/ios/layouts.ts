// The frame of the layouts on a phone, at the playground's `/layouts`: it is as tall as what
// Safari shows, with its footer in view, a finger scrolls the content of the page inside it,
// and the whole page where a page scrolls as one. A field of a centered card stays in view
// above the keyboard. No test browser has Safari's bars, which
// are what "as tall as the screen" goes by there.
import { pause } from "../in-turn.ts";
import { numberAt, textAt } from "../json.ts";
import { focusOn } from "./page.ts";
import type { Frame, Point, Safari } from "./safari.ts";
import { bottom, closeTip, laidOut, one, out, press, say, section, tally } from "./steps.ts";

// Where the frame, its bars and its page stand, and what scrolls.
export const FRAME = `
  const rect = (selector) => {
    const found = document.querySelector(selector);
    return found ? found.getBoundingClientRect() : { top: -1, bottom: -1, height: -1 };
  };
  const page = document.querySelector('[data-ui="page"]');
  const header = document.querySelector('[data-ui="header"]');
  const seen = window.visualViewport.height;
  const root = document.documentElement;
  return {
    frame: Math.round(rect('[data-ui="frame"]').height),
    seen: Math.round(seen),
    inner: window.innerHeight,
    header: Math.round(rect('[data-ui="header"]').top),
    footer: Math.round(seen - rect('[role="contentinfo"]').bottom),
    scrolled: page ? Math.round(page.scrollTop) : -1,
    more: page ? Math.round(page.scrollHeight - page.clientHeight) : -1,
    pageY: Math.round(window.scrollY),
    tall: root.scrollHeight,
    wider: root.scrollWidth - root.clientWidth,
    form: header ? header.dataset.form ?? "" : "",
    mains: document.querySelectorAll('main, [role="main"]').length,
    stop: page && "scrollStop" in page.dataset ? 1 : 0,
  };`;

// Where the page has a text of its main area, and the middle of it.
export const placeOf = (text: string): string => `
  const all = [...document.querySelectorAll('[role="main"] span, [role="main"] h2')];
  const found = all.find((each) => each.textContent.trim() === ${JSON.stringify(text)});
  if (!found) return {};
  const range = document.createRange();
  range.selectNodeContents(found);
  const at = range.getBoundingClientRect();
  return { x: at.left, y: at.top, middleX: at.left + at.width / 2, middleY: at.top + at.height / 2 };`;

// Where the card of a centered page stands in the space it has.
export const CARD = `
  const root = document.querySelector('[data-ui="centered-page"]').getBoundingClientRect();
  const card = document.querySelector('[data-ui="centered-page.card"]').getBoundingClientRect();
  return {
    left: Math.round(card.left - root.left),
    right: Math.round(root.right - card.right),
    above: Math.round(card.top - root.top),
    below: Math.round(root.bottom - card.bottom),
    wider: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };`;

/**
 * The middle of a text on the screen. The page counts from its own corner and the phone from
 * the screen's: the frame the phone gives the text says how far the two are apart.
 */
export async function pointOf(
  safari: Safari,
  text: string,
  place: (text: string) => string = placeOf,
): Promise<Point> {
  const page = await safari.page(place(text));
  const [x, y] = [numberAt(page, "x"), numberAt(page, "y")];
  if (Number.isNaN(x)) {
    tally.note(`the page has no "${text}" where it was looked for: the finger goes to the middle`);
    return { x: 195, y: 420 };
  }
  const middle = { x: numberAt(page, "middleX"), y: numberAt(page, "middleY") };
  const away = (frame: Frame): number => Math.abs(frame.x - x) + Math.abs(frame.y - y);
  const frames = await safari.frames({ label: text });
  const frame = frames.toSorted((first, other) => away(first) - away(other)).at(0);
  if (frame === undefined) {
    tally.note(`the phone has no "${text}" on its screen: the finger goes by the page's own count`);
    return { x: middle.x, y: middle.y + 60 };
  }
  return { x: middle.x + frame.x - x, y: middle.y + frame.y - y };
}

// A page pinned to its space: the frame is the screen, and the content scrolls in it.
async function pinned(safari: Safari): Promise<void> {
  const before = await safari.page(FRAME);
  const footer = await one(safari, { label: "Fromage HQ, back office", where: "visible == 1" });
  await safari.screenshot(`${out}layouts-1-frame.png`);
  say("the layouts, a frame with a page", JSON.stringify({ before, footer }));
  tally.check(
    "the frame is as tall as what Safari shows, and nothing of the page is beyond it",
    Math.abs(numberAt(before, "frame") - numberAt(before, "seen")) <= 1 &&
      numberAt(before, "tall") <= numberAt(before, "seen") + 1 &&
      numberAt(before, "wider") <= 0,
    before,
  );
  tally.check(
    "the footer is in view at the end of the screen, and the phone calls it visible",
    numberAt(before, "footer") >= 0 && numberAt(before, "footer") < 40 && footer !== null,
    { before, footer },
  );
  tally.check(
    "the header has given what stands in its middle a row of its own, and there is one main area",
    textAt(before, "form") === "wrapped" && numberAt(before, "mains") === 1,
    before,
  );
  const at = await pointOf(safari, "Roquefort");
  await safari.slide({ x: at.x, y: at.y + 90 }, { x: at.x, y: at.y - 110 });
  await pause(1500);
  const after = await safari.page(FRAME);
  await safari.screenshot(`${out}layouts-2-scrolled.png`);
  say("the layouts, the page dragged up", JSON.stringify({ at, after }));
  tally.check(
    "a finger dragged up on the page scrolls its content inside it",
    numberAt(before, "more") > 100 &&
      numberAt(after, "scrolled") > numberAt(before, "scrolled") + 60,
    { before, after },
  );
  tally.check(
    "the bars stay where they are, and the page behind them stays still",
    numberAt(after, "header") === numberAt(before, "header") &&
      numberAt(after, "footer") === numberAt(before, "footer") &&
      Math.abs(numberAt(after, "pageY")) < 2,
    { before, after },
  );
}

// A page that scrolls as a whole: the frame grows with it, and the bars go with the page.
async function whole(safari: Safari, playground: string): Promise<void> {
  await safari.go(`${playground}/layouts/document`);
  await pause(3000);
  await laidOut(safari);
  await closeTip(safari);
  const before = await safari.page(FRAME);
  const at = await pointOf(safari, "Version 1.14");
  await safari.slide({ x: at.x, y: at.y + 120 }, { x: at.x, y: at.y - 120 });
  await pause(1500);
  const after = await safari.page(FRAME);
  await safari.screenshot(`${out}layouts-3-document.png`);
  say("the layouts, a page that scrolls as a whole", JSON.stringify({ at, before, after }));
  tally.check(
    "a page that scrolls as a whole makes the frame taller than the screen, and is no scroller",
    numberAt(before, "frame") > numberAt(before, "seen") + 200 &&
      numberAt(before, "more") === 0 &&
      numberAt(before, "stop") === 0,
    before,
  );
  tally.check(
    "a finger dragged up scrolls the page, and the header goes with it",
    numberAt(after, "pageY") > 60 && numberAt(after, "header") < numberAt(before, "header") - 60,
    { before, after },
  );
  tally.check("the page is no wider than the screen", numberAt(after, "wider") <= 0, after);
}

// A centered page with a form in its card: the keyboard takes half the screen.
async function signingIn(safari: Safari, playground: string): Promise<void> {
  await safari.go(`${playground}/layouts/sign-in`);
  await pause(3000);
  await laidOut(safari);
  await closeTip(safari);
  const card = await safari.page(CARD);
  const how = await press(safari, { type: "TextField", label: "Email" }, focusOn("Email"));
  const keyboard = await one(safari, { type: "Keyboard" });
  const field = await one(safari, { type: "TextField", label: "Email", where: "visible == 1" });
  await safari.screenshot(`${out}layouts-4-sign-in.png`);
  say("the layouts, a centered page", JSON.stringify({ card, how, keyboard, field }));
  tally.check(
    "the card of a centered page stands in the middle of the screen, inside its edges",
    Math.abs(numberAt(card, "left") - numberAt(card, "right")) <= 1 &&
      numberAt(card, "left") >= 0 &&
      numberAt(card, "above") >= 0 &&
      numberAt(card, "below") >= 0 &&
      numberAt(card, "wider") <= 0,
    card,
  );
  tally.check(
    "a finger on a field of the card brings the keyboard, and the field stays in view above it",
    how !== "nothing" && keyboard !== null && field !== null && bottom(field) <= keyboard.y + 1,
    { how, keyboard, field },
  );
  await safari.page("document.activeElement.blur(); window.scrollTo(0, 0);");
  await pause(1200);
}

export async function onTheLayouts(safari: Safari, playground: string): Promise<void> {
  const from = tally.said.length;
  await safari.go(`${playground}/layouts`);
  await pause(3000);
  await laidOut(safari);
  await closeTip(safari);
  await pinned(safari);
  await whole(safari, playground);
  await signingIn(safari, playground);
  section("the layouts", from);
}
