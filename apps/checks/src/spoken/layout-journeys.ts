// The journeys through the frame of the layouts, at the playground's `/layouts`.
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
];
