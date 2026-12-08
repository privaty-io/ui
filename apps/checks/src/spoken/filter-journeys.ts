// The journeys through the filter bar of the playground's `/filter-bar`.
import type { Journey } from "./journey.ts";

const add = 'main [data-test="bar"] [data-ui="filter-bar.add"]';
// The table under the bar says its page as its rows change, in the moment the focus lands
// on Filter.
const page = /Page \d+ of \d+/u;

export const filterJourneys: readonly Journey[] = [
  {
    name: "filter-bar",
    path: "/filter-bar",
    start: add,
    keys: ["Enter", "type:aff", "Enter", "Shift+Tab", "Shift+Tab", "Enter", "Escape", "Escape"],
    // Filter opens the editor of a new condition, which starts in its value: a text field
    // named after the field it is a value of, under a floating label. `Enter` there
    // applies it, and the focus is back on Filter, not on the body, which NVDA calls
    // "blank". The condition is a chip in a list with a name of its own: its remove button
    // says what it takes away, and the chip opens its editor again. Escape twice: NVDA
    // takes the first for itself where it is in its focus mode.
    heard: [
      { at: -1, on: /^button\b.*Filter/u, says: /Filter/u, never: /clickable/iu },
      { at: 0, on: /^input\b.*Customer/u, says: /Customer/u, never: /clickable/iu },
      {
        at: 2,
        on: /^button\b.*Filter/u,
        says: /Filter/u,
        never: /blank|clickable/iu,
        beside: page,
      },
      { at: 3, on: /^button\b.*Remove/u, says: /Remove/u, never: /clickable/iu },
      { at: 3, on: /^button\b.*Remove/u, says: /Customer contains aff/u },
      { at: 4, on: /Customer contains aff/u, says: /Customer contains aff/u, never: /clickable/iu },
    ],
  },
  {
    name: "filter-bar-remove",
    path: "/filter-bar",
    start: add,
    keys: ["Enter", "type:aff", "Enter", "Shift+Tab", "Shift+Tab", "Backspace"],
    // A chip is taken away with a key as well, and the focus goes to Filter then: the chip
    // that had it is gone.
    heard: [
      { at: 4, on: /Customer contains aff/u, says: /Customer contains aff/u },
      {
        at: 5,
        on: /^button\b.*Filter/u,
        says: /Filter/u,
        never: /blank|clickable/iu,
        beside: page,
      },
    ],
  },
];
