// A sidebar and a list with a detail on a phone, at the playground's `/layouts/sidebar`: the
// sidebar is a bar with a toggle, which opens it in a drawer under a finger. A finger drags
// the drawer away, an entry closes it on its way to its page, and an order of the list takes
// the list's place until the way back is pressed. Safari gives the focus to nothing for a
// press, so where the focus is after each step is what no test browser shows.
import { pause } from "../in-turn.ts";
import { numberAt, textAt } from "../json.ts";
import type { Safari } from "./safari.ts";
import { closeTip, laidOut, out, press, say, section, tally } from "./steps.ts";

// How the page with a sidebar is arranged, where its drawer stands and what has the focus.
export const SIDE = `
  const one = (name) => document.querySelector('[data-ui="' + name + '"]');
  const shown = (found) => {
    if (!found) return 0;
    const style = getComputedStyle(found);
    return style.display !== "none" && style.visibility === "visible" ? 1 : 0;
  };
  const drawer = one("sidebar-page.drawer");
  const at = drawer ? drawer.getBoundingClientRect() : null;
  const toggle = document.querySelector('[data-ui="sidebar-page.bar"] [data-ui="sidebar-toggle"]');
  const active = document.activeElement;
  const held = active && active !== document.body ? active : null;
  const current = [...document.querySelectorAll('[data-ui="nav-item.link"][aria-current="page"]')]
    .filter((link) => link.getClientRects().length > 0)
    .map((link) => link.querySelector('[data-ui="nav-item.label"]').textContent.trim());
  const root = document.documentElement;
  return {
    path: location.pathname,
    bar: shown(one("sidebar-page.bar")),
    sidebar: one("sidebar-page.sidebar") ? 1 : 0,
    toggle: toggle ? toggle.getAttribute("aria-label") + ", " + toggle.getAttribute("aria-expanded") : "",
    drawer: drawer ? 1 : 0,
    left: at ? Math.round(at.left) : -1,
    right: at ? Math.round(at.right) : -1,
    wide: Math.round(window.innerWidth),
    list: shown(one("list-detail-page.list")),
    detail: shown(one("list-detail-page.detail")),
    back: shown(one("list-detail-page.back")),
    focus: held ? held.dataset.ui ?? held.tagName : "body",
    ring: held && getComputedStyle(held).outlineStyle !== "none" ? 1 : 0,
    inList: held && one("list-detail-page.list") && one("list-detail-page.list").contains(held) ? 1 : 0,
    current: current.join(" | "),
    mains: document.querySelectorAll('main, [role="main"]').length,
    pageX: Math.round(window.scrollX),
    pageY: Math.round(window.scrollY),
    wider: root.scrollWidth - root.clientWidth,
  };`;

const opened = `document.querySelector('[data-ui="sidebar-page.drawer"]') !== null`;
const closed = `document.querySelector('[data-ui="sidebar-page.drawer"]') === null`;
const still = (read: unknown): boolean =>
  numberAt(read, "pageX") === 0 &&
  Math.abs(numberAt(read, "pageY")) < 2 &&
  numberAt(read, "wider") <= 0;

// The arrangement a phone gets: no sidebar in the flow, a bar with a toggle over the page.
async function arranged(safari: Safari): Promise<void> {
  const read = await safari.page(SIDE);
  await safari.screenshot(`${out}layouts-7-sidebar-bar.png`);
  say("the layouts, a page with a sidebar", JSON.stringify(read));
  tally.check(
    "on a phone the sidebar is a bar with a toggle that says it opens, and no sidebar stands in the flow",
    numberAt(read, "bar") === 1 &&
      numberAt(read, "sidebar") === 0 &&
      textAt(read, "toggle") === "Open navigation, false" &&
      numberAt(read, "drawer") === 0,
    read,
  );
  tally.check(
    "the page under the bar is one main area, the list alone, and no wider than the screen",
    numberAt(read, "mains") === 1 &&
      numberAt(read, "list") === 1 &&
      numberAt(read, "detail") === 0 &&
      still(read),
    read,
  );
}

// A finger on the toggle opens the drawer, and a finger dragged across the drawer takes it
// away again. The toggle has the focus back: it took it as it was pressed.
async function drawn(safari: Safari): Promise<void> {
  const how = await press(safari, { label: "Open navigation", where: "visible == 1" }, opened);
  await pause(1200);
  const open = await safari.page(SIDE);
  await safari.screenshot(`${out}layouts-8-sidebar-drawer.png`);
  say("the layouts, the sidebar in its drawer", JSON.stringify({ how, open }));
  tally.check(
    "a finger on the toggle opens the sidebar in a drawer at the left edge, narrower than the screen",
    how !== "nothing" &&
      numberAt(open, "left") === 0 &&
      numberAt(open, "right") > 200 &&
      numberAt(open, "right") < numberAt(open, "wide"),
    { how, open },
  );
  tally.check(
    "the drawer starts at the entry of the page, and the page behind it has not moved",
    textAt(open, "focus") === "nav-item.link" &&
      (textAt(open, "current") ?? "").includes("Orders") &&
      still(open),
    open,
  );
  await safari.slide({ x: 250, y: 560 }, { x: 20, y: 560 });
  await pause(1800);
  const after = await safari.page(SIDE);
  say("the layouts, the drawer dragged away", JSON.stringify(after));
  tally.check(
    "a finger dragged across the drawer to its edge closes it, and the toggle has the focus back",
    numberAt(after, "drawer") === 0 &&
      textAt(after, "toggle") === "Open navigation, false" &&
      textAt(after, "focus") === "sidebar-toggle" &&
      still(after),
    after,
  );
}

// An entry of the drawer: a finger on it goes to its page, and the drawer is gone there.
async function followed(safari: Safari): Promise<void> {
  const how = await press(safari, { label: "Open navigation", where: "visible == 1" }, opened);
  await pause(1200);
  const went = await press(
    safari,
    { label: "Suppliers", where: "visible == 1" },
    'location.pathname === "/layouts/sidebar/suppliers"',
  );
  await pause(1500);
  const there = await safari.page(SIDE);
  await safari.screenshot(`${out}layouts-9-sidebar-followed.png`);
  say("the layouts, an entry of the drawer followed", JSON.stringify({ how, went, there }));
  tally.check(
    "a finger on an entry of the drawer goes to its page and closes the drawer on the way",
    how !== "nothing" &&
      went !== "nothing" &&
      (await safari.page(`return ${closed};`)) === true &&
      numberAt(there, "bar") === 1 &&
      still(there),
    { how, went, there },
  );
}

// An order of the list: it takes the list's place, with a way back that is the list again.
async function visited(safari: Safari, playground: string): Promise<void> {
  await safari.go(`${playground}/layouts/sidebar/orders`);
  await pause(3000);
  await laidOut(safari);
  const how = await press(
    safari,
    { label: "4713, Chez Odile", where: "visible == 1" },
    'location.pathname === "/layouts/sidebar/orders/4713"',
  );
  await pause(1500);
  const order = await safari.page(SIDE);
  await safari.screenshot(`${out}layouts-10-order.png`);
  say("the layouts, an order of the list", JSON.stringify({ how, order }));
  tally.check(
    "a finger on an order shows the order in the list's place, with a way back, and gives it the focus",
    how !== "nothing" &&
      numberAt(order, "detail") === 1 &&
      numberAt(order, "list") === 0 &&
      numberAt(order, "back") === 1 &&
      textAt(order, "focus") === "list-detail-page.detail" &&
      still(order),
    { how, order },
  );
  tally.check(
    "the order that a finger opened shows no focus ring around it",
    numberAt(order, "ring") === 0,
    order,
  );
  const back = await press(
    safari,
    { label: "Back to list", where: "visible == 1" },
    'location.pathname === "/layouts/sidebar/orders"',
  );
  await pause(1500);
  const list = await safari.page(SIDE);
  say("the layouts, back at the list", JSON.stringify({ back, list }));
  tally.check(
    "a finger on the way back shows the list again, and the focus is in the list",
    back !== "nothing" &&
      numberAt(list, "list") === 1 &&
      numberAt(list, "detail") === 0 &&
      numberAt(list, "inList") === 1 &&
      still(list),
    { back, list },
  );
  tally.note(`after the way back the focus is on ${textAt(list, "focus")}`);
}

export async function onTheSidebar(safari: Safari, playground: string): Promise<void> {
  const from = tally.said.length;
  await safari.go(`${playground}/layouts/sidebar/orders`);
  await pause(3000);
  await laidOut(safari);
  await closeTip(safari);
  await arranged(safari);
  await drawn(safari);
  await followed(safari);
  await visited(safari, playground);
  section("the sidebar and the list of the layouts", from);
}
