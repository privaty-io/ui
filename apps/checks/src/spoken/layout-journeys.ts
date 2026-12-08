// The journeys through the scaffolds of the layouts, at the playground's `/layouts`.
import type { Journey } from "./journey.ts";

export const layoutJourneys: readonly Journey[] = [
  {
    name: "layouts-main",
    path: "/layouts",
    start: '[data-ui="page"] [data-ui="button"]',
    keys: ["Shift+Tab", "Tab"],
    // Out of the main area into the banner, and back. The landmarks are roles on tiles: a
    // reader that says "clickable" of what is in one has been told of a listener there.
    heard: [
      { at: -1, on: /^button\b.*Add item/u, says: /Add item/u, never: /clickable/iu },
      { at: 0, on: /^button\b/u, never: /clickable/iu },
      { at: 1, on: /^button\b.*Add item/u, says: /Add item/u, never: /clickable/iu },
    ],
  },
  {
    name: "layouts-skip-link",
    path: "/layouts",
    start: '[data-ui="header.brand"]',
    links: true,
    keys: ["Shift+Tab", "Enter", "Tab"],
    // The first stop of the page leads past the header: the main area takes the focus, is
    // said with the heading that names it, and the next key goes on from there.
    heard: [
      { at: -1, on: /^a\b.*Fromage HQ/u, says: /Fromage HQ/u },
      { at: 0, on: /^a\b.*Skip/u, says: /Skip to main content/iu },
      { at: 1, on: /\bmain Inventory/u, says: /Inventory/u, never: /clickable/iu },
      { at: 2, on: /^button\b.*Add item/u, says: /Add item/u },
    ],
  },
  {
    name: "layouts-navigation",
    path: "/layouts",
    start: '[data-ui="header.brand"]',
    links: true,
    keys: ["Tab", "Tab"],
    // Out of the brand into the navigation of the header: a landmark that holds a list, with
    // the entry of the page said to be the current one, and the next entry not.
    heard: [
      { at: 0, on: /^a\b.*Inventory/u, says: /Inventory/u, never: /clickable/iu },
      { at: 0, on: /^a\b.*Inventory/u, says: /navigation/iu },
      { at: 0, on: /^a\b.*Inventory/u, says: /\blist\b/iu },
      { at: 0, on: /^a\b.*Inventory/u, says: /current/iu },
      { at: 1, on: /^a\b.*Release notes/u, says: /Release notes/u, never: /current|clickable/iu },
    ],
  },
  {
    name: "navigation-button",
    path: "/layouts/navigation",
    start: 'button[data-ui="nav-item.link"]',
    keys: [],
    // An entry that is no link is a button, in the list of its group. It is the one entry
    // the `Tab` of macOS stops at.
    heard: [{ at: -1, on: /^button\b.*Sign out/u, says: /Sign out/u, never: /clickable/iu }],
  },
  {
    name: "sidebar-toggle",
    path: "/layouts/sidebar",
    start: '[data-ui="sidebar-page.toggle"]',
    keys: ["Enter", "Tab", "Shift+Tab"],
    // The toggle of a sidebar says what a press does and whether the sidebar is open. A
    // reader says nothing for the press itself, so the state is asked for when the focus
    // comes back. On the way the focus is on an entry of the rail, which shows an icon
    // alone and is said by its name still: the `Tab` of macOS passes over it.
    heard: [
      { at: -1, on: /^button\b.*Collapse navigation/u, says: /Collapse navigation/u },
      { at: -1, on: /^button\b.*Collapse navigation/u, says: /expanded/iu, never: /clickable/iu },
      { at: 1, on: /^a\b.*Stock/u, says: /Stock/u, never: /clickable/iu },
      { at: 2, on: /^button\b.*Expand navigation/u, says: /Expand navigation/u },
      { at: 2, on: /^button\b.*Expand navigation/u, says: /collapsed/iu, never: /clickable/iu },
    ],
  },
  {
    name: "sidebar-navigation",
    path: "/layouts/sidebar",
    start: '[data-ui="sidebar-page.toggle"]',
    links: true,
    keys: ["Tab", "Tab"],
    // Out of the toggle into the navigation of the sidebar: a landmark with a name of its
    // own, which holds a list, with the entry of the page said to be the current one.
    heard: [
      { at: 0, on: /^a\b.*Stock/u, says: /Stock/u, never: /clickable/iu },
      { at: 0, on: /^a\b.*Stock/u, says: /Cellar/u },
      { at: 0, on: /^a\b.*Stock/u, says: /\blist\b/iu },
      { at: 0, on: /^a\b.*Stock/u, says: /current/iu },
      { at: 1, on: /^a\b.*Orders/u, says: /Orders/u, never: /current|clickable/iu },
    ],
  },
  {
    name: "list-detail",
    path: "/layouts/list-detail",
    start: '[data-ui="list-detail-page.list"] button:last-of-type',
    keys: ["Enter", "Tab", "Tab"],
    // An entry of the list opens its detail beside the list, and the focus stays in the
    // list on a large screen. The detail is reached by going on: past the switch under the
    // list, into the pane that is named by the title of what is open.
    heard: [
      { at: -1, on: /^button\b.*4722/u, says: /4722/u, never: /clickable/iu },
      { at: 0, on: /^button\b.*4722/u, never: /clickable/iu },
      { at: 2, on: /^button\b.*Mark packed/u, says: /Mark packed/u, never: /clickable/iu },
    ],
  },
  {
    name: "sidebar-order",
    path: "/layouts/sidebar/orders",
    start: '[data-ui="list-detail-page.list"] li:last-child a',
    links: true,
    keys: ["Enter", "Tab"],
    // The same by routes: an entry is a link to the page of its order, and the focus stays
    // on it as the page is gone to. The pane of the order is a region with the order's name.
    heard: [
      { at: -1, on: /^a\b.*4722/u, says: /4722/u, never: /clickable/iu },
      { at: 1, on: /^button\b.*Mark packed/u, says: /Mark packed/u, never: /clickable/iu },
      { at: 1, on: /^button\b.*Mark packed/u, says: /Order 4722/u },
    ],
  },
];
