// The journeys through the tables of the playground's `/table`.
import type { Journey } from "./journey.ts";

export const tableJourneys: readonly Journey[] = [
  {
    name: "table",
    path: "/table",
    start: 'main [data-test="short"] tbody a',
    keys: ["Tab", "Tab"],
    // A link in a row header: heard with the row it is in. The table's name is the scroller's
    // too, where it is a group, and no third thing says it. Safari's `Tab` stops at no link.
    heard: [
      { at: -1, on: /^a\b/u, says: /Nordlys/u, never: /clickable/iu },
      {
        at: 0,
        on: /^a\b/u,
        says: /Hav/u,
        never: /clickable|first suppliers.*first suppliers/isu,
      },
    ],
  },
  {
    name: "table-clipped",
    path: "/table",
    start: 'main [data-test="tall"] tbody [data-ui="truncate"][tabindex="0"]',
    keys: ["Tab", "Tab"],
    // A cell whose text is clipped is a tab stop, and is read whole, once. NVDA spells an
    // address out ("at example dot com"): the word is asked for, and not the address.
    heard: [{ at: -1, says: /example/iu, never: /clickable|example.*example/isu }],
  },
  {
    name: "table-sorted",
    path: "/table",
    start: 'main [data-test="sorted"] thead button',
    keys: ["Enter", "Tab"],
    // The table starts sorted by name, ascending. The press turns that round, and the table
    // says so through the announcer: the header alone would leave it to be looked for.
    heard: [{ at: 0, says: /descending/iu, never: /clickable/iu }],
  },
  {
    name: "table-details",
    path: "/table",
    start: 'main [data-test="detail"] tbody [data-ui="table.toggle"]',
    keys: ["Enter", "Tab", "Shift+Tab"],
    // The toggle of a row says what it opens and whether that is open. VoiceOver says nothing
    // for the press itself, so the state is asked for when the focus comes back.
    heard: [
      { at: -1, says: /Details/u, never: /clickable/iu },
      { at: 2, on: /Details/u, says: /expanded/iu, never: /clickable/iu },
    ],
  },
  {
    name: "table-delete",
    path: "/table",
    start: 'main [data-test="deletable"] tbody [data-action="delete"]',
    keys: ["Enter", "Tab", "Escape"],
    // The action is asked about before anything is deleted, and the question is heard. Left
    // with Escape, it gives the focus back to the action: the body was "blank" to NVDA. NVDA
    // with Chromium now and then reads the row there from its copy of the page, which has
    // not caught up with the dialog leaving, and stops in the middle of "Delete": the
    // action's column places the listener as well.
    heard: [
      { at: -1, says: /Delete/u, never: /clickable/iu },
      { at: 0, says: /Delete this row/u },
      { at: 2, on: /Delete/u, says: /Delete|Actions, column/u, never: /blank/iu },
    ],
  },
  {
    name: "table-edit",
    path: "/table",
    start: 'main [data-test="editable"] tbody [data-action="edit"]',
    keys: ["Enter", "type: 2", "Enter", "wait:1500", "Tab", "Shift+Tab"],
    // Edit puts the controls in the row's place and the focus in the first of them, which
    // is heard by its column's name. Enter in it saves, and the focus is on Edit again as
    // the editor leaves: the body was "blank" to NVDA.
    heard: [
      { at: -1, says: /Edit/u, never: /clickable/iu },
      { at: 0, on: /^input\b/u, says: /Name/u, never: /clickable|blank/iu },
      { at: 3, on: /Edit/u, never: /blank/iu },
      { at: 5, on: /Edit/u, says: /Edit/u, never: /clickable|blank/iu },
    ],
  },
  {
    name: "table-add",
    path: "/table",
    start: 'main [data-test="editable"] thead [data-action="add"]',
    keys: ["Enter", "Tab", "Tab", "Tab", "Tab", "Enter"],
    // Add opens a row for a new one. Its controls are heard by their columns' names, and
    // Cancel gives the focus back to Add. NVDA says "blank" of a text field that is empty,
    // as the name of a new row is: there the word is no sign of a focus on the page.
    heard: [
      { at: -1, says: /Add row/u, never: /clickable/iu },
      { at: 0, on: /^input\b/u, says: /Name/u, never: /clickable/iu },
      { at: 1, on: /City/u, says: /City/u, never: /clickable/iu },
      { at: 4, on: /Cancel/u, says: /Cancel/u, never: /clickable/iu },
      { at: 5, on: /Add row/u, never: /blank/iu },
    ],
  },
];
