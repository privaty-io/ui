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
    keys: ["Enter", "ArrowDown", "Space", "ArrowDown", "Space", "Escape"],
  },
  {
    name: "tags-input",
    path: "/tags-input",
    start: part("tags-input.input"),
    keys: ["type:alpha", "Enter", "type:beta", "Enter", "Shift+Tab", "Tab", "Backspace"],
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
    keys: ["ArrowUp", "ArrowUp", "Tab", "ArrowUp", "Tab", "ArrowUp"],
  },
  {
    name: "time-input",
    path: "/time-input",
    start: part("time-input.segment"),
    keys: ["ArrowUp", "Tab", "ArrowUp", "Tab"],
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
  },
  {
    name: "pagination",
    path: "/pagination",
    start: part("pagination.item"),
    keys: ["Tab", "Enter", "wait:1200", "Tab"],
  },
  { name: "truncate", path: "/truncate", start: 'main button[data-ui="button"]', keys: ["Tab"] },
  {
    name: "dialog",
    path: "/dialog",
    start: 'main button[aria-haspopup="dialog"]',
    keys: ["Enter", "Tab", "Tab", "Escape"],
  },
];
