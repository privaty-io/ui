// The journeys a screen reader is taken on. A new one is a row here: the page, the control
// to start at, and the keys.
import type { Journey } from "./journey.ts";

const part = (name: string): string => `main [data-ui="${name}"]`;

export const journeys: readonly Journey[] = [
  {
    name: "checkbox-group",
    path: "/checkbox-group",
    start: part("checkbox-group.input"),
    keys: ["Tab", "Space", "Tab", "Tab", "Tab", "Tab"],
    // No label is around a box: NVDA with Firefox said "clickable" before one that was.
    heard: [
      { at: -1, never: /clickable/iu },
      { at: 0, says: /Text message/u, never: /clickable/iu },
      { at: 2, never: /clickable/iu },
      { at: 4, never: /clickable/iu },
      { at: 5, never: /clickable/iu },
    ],
  },
  {
    name: "radio-group",
    path: "/radio-group",
    start: part("radio-group.input"),
    keys: ["ArrowDown", "ArrowDown", "Tab"],
  },
  { name: "switch", path: "/switch", start: part("switch.input"), keys: ["Space", "Space", "Tab"] },
  {
    name: "select",
    path: "/select",
    start: part("select.trigger"),
    keys: ["Enter", "ArrowDown", "ArrowDown", "Enter", "Tab", "Tab", "Tab"],
    // VoiceOver read the value of a button with the combobox role cut short, after a comma:
    // ", Sele Fruit".
    heard: [{ at: -1, says: /Fruit/u, never: /^\s*,|\bSele\b/u }],
  },
  {
    name: "select-searchable",
    path: "/select",
    start: `${part("select.trigger")}[aria-haspopup="dialog"]`,
    keys: ["Enter", "type:de", "ArrowDown", "Enter"],
  },
  {
    name: "combobox",
    path: "/combobox",
    start: part("combobox.input"),
    keys: ["type:a", "ArrowDown", "ArrowDown", "Enter", "Tab"],
  },
  {
    name: "multi-select",
    path: "/multi-select",
    start: part("multi-select.trigger"),
    // Escape twice: NVDA takes the first for itself, to leave its focus mode. Backspace then
    // takes the last of the chosen away, which is said.
    keys: ["Enter", "ArrowDown", "Space", "ArrowDown", "Space", "Escape", "Escape", "Backspace"],
    heard: [{ at: -1, says: /Fruit/u, never: /^\s*,|\bBanan\b/u }],
  },
  {
    name: "tags-input",
    path: "/tags-input",
    start: part("tags-input.input"),
    keys: ["type:alpha", "Enter", "type:beta", "Enter", "Shift+Tab", "Tab", "Backspace"],
    heard: [
      { at: 1, says: /alpha added/iu },
      { at: 3, says: /beta added/iu },
      { at: 6, says: /beta removed/iu },
    ],
  },
  {
    name: "menu",
    path: "/menu",
    start: 'main button[aria-haspopup="menu"]',
    keys: ["Enter", "ArrowDown", "ArrowDown", "ArrowDown", "Escape"],
  },
  {
    name: "segmented-control",
    path: "/segmented-control",
    start: part("segmented-control.segment"),
    keys: ["ArrowRight", "ArrowRight", "Tab"],
  },
  { name: "tabs", path: "/tabs", start: part("tab"), keys: ["ArrowRight", "ArrowRight", "Tab"] },
  {
    name: "date-input",
    path: "/date-input",
    start: part("date-input.segment"),
    keys: ["ArrowUp", "ArrowUp", "ArrowRight", "ArrowUp", "ArrowRight", "type:2027", "Tab"],
    heard: [{ at: 0, says: /\S/u, never: /%/u }],
  },
  {
    name: "time-input",
    path: "/time-input",
    start: part("time-input.segment"),
    keys: ["ArrowUp", "ArrowRight", "ArrowUp", "ArrowRight", "ArrowUp", "Tab", "ArrowUp"],
    // VoiceOver made a percentage of an hour that said no more than its number: "54.5%".
    heard: [
      { at: 0, says: /\d/u, never: /%/u },
      { at: 2, never: /%/u },
      { at: 6, says: /\d/u, never: /%/u },
    ],
  },
  {
    name: "date-picker",
    path: "/date-picker",
    start: part("date-picker.button"),
    keys: ["Enter", "ArrowRight", "ArrowDown", "Enter"],
  },
  {
    name: "calendar",
    path: "/calendar",
    start: `${part("calendar.cell")}[tabindex="0"]`,
    keys: ["ArrowRight", "ArrowDown", "ArrowLeft", "Enter"],
    // VoiceOver reads what a cell holds after its label: the number once more, or "blank".
    heard: [{ at: 0, says: /March 8/u, never: /blank|2026,? 8\b/iu }],
  },
  {
    name: "time-picker",
    path: "/time-picker",
    start: part("time-picker.button"),
    keys: ["Enter", "ArrowDown", "ArrowDown", "Enter"],
  },
  {
    name: "date-range-picker",
    path: "/date-range-picker",
    start: part("date-range-picker.segment"),
    keys: ["Tab", "Tab", "Tab", "Tab"],
  },
  {
    name: "number-input",
    path: "/number-input",
    start: part("number-input.input"),
    keys: ["ArrowUp", "ArrowUp", "type:5", "Tab"],
  },
  { name: "fieldset", path: "/fieldset", start: part("text-input.input"), keys: ["Tab", "Tab"] },
  {
    name: "toast",
    path: "/toast",
    start: part("button"),
    keys: ["Enter", "wait:1500", "Tab", "Enter", "wait:1500"],
    heard: [
      { at: 0, says: /Saved/u },
      { at: 3, says: /Link copied.*Anyone with the link can view the report/isu },
    ],
  },
  {
    name: "pagination",
    path: "/pagination",
    start: part("pagination.item"),
    keys: ["Tab", "Enter", "wait:1200", "Tab"],
    heard: [
      { at: -1, says: /Page 1.*current page/isu },
      { at: 1, says: /Page 2 of 20/iu },
    ],
  },
  {
    name: "truncate",
    path: "/truncate",
    start: 'main button[data-ui="button"]',
    keys: ["Tab"],
    // The bubble with the whole text stands inside the button, and was read as its name
    // too. NVDA says "clickable" of text that listens for a click.
    heard: [{ at: -1, says: /Copenhagen/u, never: /Copenhagen.*Copenhagen|clickable/iu }],
  },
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
    // with Escape, it gives the focus back to the action: the body was "blank" to NVDA.
    heard: [
      { at: -1, says: /Delete/u, never: /clickable/iu },
      { at: 0, says: /Delete this row/u },
      { at: 2, on: /Delete/u, says: /Delete/u, never: /blank/iu },
    ],
  },
  {
    name: "dialog",
    path: "/dialog",
    start: 'main button[aria-haspopup="dialog"]',
    keys: ["Enter", "Tab", "Tab", "Escape"],
    // Focus that waited on the body for the dialog to leave was "blank" to NVDA.
    heard: [{ at: 3, says: /Invite/u, never: /blank/iu }],
  },
  {
    name: "confirm-dialog",
    path: "/confirm-dialog",
    start: 'main button[aria-haspopup="dialog"]',
    keys: ["Enter", "Tab", "Escape"],
  },
  {
    name: "sheet",
    path: "/sheet",
    start: 'main button[aria-haspopup="dialog"]',
    keys: ["Enter", "Tab", "Tab", "Escape"],
  },
  {
    name: "popover",
    path: "/popover",
    start: 'main button[aria-haspopup="dialog"]',
    keys: ["Enter", "Tab", "Tab", "Escape"],
  },
  {
    name: "drawer",
    path: "/drawer",
    start: 'main button[aria-haspopup="dialog"]',
    keys: ["Enter", "Tab", "Tab", "Escape"],
  },
  {
    name: "tooltip",
    path: "/tooltip",
    start: part("button"),
    keys: ["Tab", "Tab"],
    // The attachment on the second button once had its parent listened on for a click.
    heard: [{ at: -1, says: /Save/u, never: /clickable/iu }],
  },
  { name: "icon-button", path: "/icon-button", start: part("icon-button"), keys: ["Tab", "Tab"] },
  {
    name: "collapsible",
    path: "/collapsible",
    start: part("collapsible.trigger"),
    keys: ["Enter", "Tab", "Shift+Tab", "Enter"],
  },
];
