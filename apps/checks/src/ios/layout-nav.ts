// The navigation of a header on a phone, at the playground's `/layouts`: a row of its own
// that a finger scrolls sideways while the page stays where it is, and an entry that is
// followed is the current one on the page it leads to.
import { pause } from "../in-turn.ts";
import { numberAt, textAt } from "../json.ts";
import { pointOf } from "./layouts.ts";
import type { Safari } from "./safari.ts";
import { closeTip, laidOut, out, press, say, section, tally } from "./steps.ts";

// What the navigation of the header is, where its row stands and which entry is current.
export const NAV = `
  const nav = document.querySelector('[data-ui="header"] [data-ui="nav-list"]');
  if (!nav) return {};
  const scroller = nav.querySelector('[data-ui="nav-list.scroller"]');
  const current = nav.querySelector("[aria-current]");
  const box = scroller.getBoundingClientRect();
  const at = current ? current.getBoundingClientRect() : null;
  const root = document.documentElement;
  return {
    path: location.pathname,
    orientation: nav.dataset.orientation ?? "",
    entries: nav.querySelectorAll('[data-ui="nav-item"]').length,
    lists: nav.querySelectorAll("ul:not([hidden])").length,
    current: current ? current.textContent.trim() : "",
    says: current ? current.getAttribute("aria-current") : "",
    shown: at && at.left >= box.left - 1 && at.right <= box.right + 1 ? 1 : 0,
    high: at ? Math.round(at.height) : 0,
    coarse: matchMedia("(pointer: coarse)").matches ? 1 : 0,
    scrolled: Math.round(scroller.scrollLeft),
    more: Math.round(scroller.scrollWidth - scroller.clientWidth),
    pageX: Math.round(window.scrollX),
    pageY: Math.round(window.scrollY),
    wider: root.scrollWidth - root.clientWidth,
  };`;

// Where the page has the label of an entry of that navigation, and the middle of it.
export const entryAt = (text: string): string => `
  const all = [...document.querySelectorAll('[data-ui="header"] [data-ui="nav-item.label"]')];
  const found = all.find((each) => each.textContent.trim() === ${JSON.stringify(text)});
  if (!found) return {};
  const range = document.createRange();
  range.selectNodeContents(found);
  const at = range.getBoundingClientRect();
  return { x: at.left, y: at.top, middleX: at.left + at.width / 2, middleY: at.top + at.height / 2 };`;

// The row under the brand: a finger along it scrolls the row, and nothing else.
async function along(safari: Safari): Promise<void> {
  const before = await safari.page(NAV);
  tally.check(
    "the navigation of the header is one list in a row that scrolls sideways, with its page marked",
    textAt(before, "orientation") === "horizontal" &&
      numberAt(before, "lists") === 1 &&
      numberAt(before, "more") > 40 &&
      textAt(before, "current") === "Inventory" &&
      textAt(before, "says") === "page" &&
      numberAt(before, "shown") === 1,
    before,
  );
  tally.check(
    "under a finger an entry of the navigation is as tall as a finger needs",
    numberAt(before, "coarse") === 1 && numberAt(before, "high") >= 44,
    before,
  );
  const at = await pointOf(safari, "Dashboard", entryAt);
  await safari.slide({ x: 330, y: at.y }, { x: 70, y: at.y });
  await pause(1500);
  const after = await safari.page(NAV);
  await safari.screenshot(`${out}layouts-5-navigation.png`);
  say("the layouts, the navigation dragged along", JSON.stringify({ at, before, after }));
  tally.check(
    "a finger dragged along the row scrolls the row, and the page stays where it is",
    numberAt(after, "scrolled") > numberAt(before, "scrolled") + 60 &&
      numberAt(after, "pageX") === 0 &&
      Math.abs(numberAt(after, "pageY")) < 2 &&
      numberAt(after, "wider") <= 0,
    { before, after },
  );
}

// An entry that the drag brought into view: a tap follows it, and the page it leads to has
// it as the current one, in view.
async function followed(safari: Safari): Promise<void> {
  const how = await press(
    safari,
    { label: "Navigation", where: "visible == 1" },
    'location.pathname === "/layouts/navigation"',
  );
  await pause(2500);
  await laidOut(safari);
  const there = await safari.page(NAV);
  await safari.screenshot(`${out}layouts-6-navigated.png`);
  say("the layouts, an entry of the navigation followed", JSON.stringify({ how, there }));
  tally.check(
    "a finger on an entry goes to its page, where the entry is the current one and in view",
    how !== "nothing" &&
      textAt(there, "current") === "Navigation" &&
      textAt(there, "says") === "page" &&
      numberAt(there, "shown") === 1 &&
      numberAt(there, "wider") <= 0,
    { how, there },
  );
}

export async function onTheNavigation(safari: Safari, playground: string): Promise<void> {
  const from = tally.said.length;
  await safari.go(`${playground}/layouts`);
  await pause(3000);
  await laidOut(safari);
  await closeTip(safari);
  await along(safari);
  await followed(safari);
  section("the navigation of the layouts", from);
}
