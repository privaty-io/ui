import {
  Calendar,
  DateInput,
  DatePicker,
  DateRangePicker,
  MonthPicker,
  TimeInput,
  TimePicker,
  WeekPicker,
} from "@privaty/ui";
import { loose, picked, stepped, type Loose } from "./gestures.fixture.js";
import type { Wired } from "./sheet.fixture.js";

const today = "2026-05-20";

/** A control that holds a date or a time as one text, and is typed in parts. */
function parts(
  id: string,
  component: Loose,
  values: [start: string, next: string, third: string],
  part = "year",
): Wired {
  const [start, next, third] = values;
  return {
    id,
    component,
    given: { today },
    wire: (form, heard) => form.field("text", heard),
    start: { text: start },
    next: { text: next },
    third: { text: third },
    edit: stepped(part),
  };
}

const range = {
  wire: (form, heard) => form.range("from", "to", heard),
  start: { from: "2026-05-10", to: "2026-05-12" },
  third: { from: "2026-05-03", to: "2026-05-04" },
} satisfies Partial<Wired>;

/** The controls that hold a date, a time or two dates. */
export const datedControls: Wired[] = [
  parts("DateInput", loose(DateInput), ["2026-05-20", "2027-05-20", "2026-05-04"]),
  parts("DatePicker", loose(DatePicker), ["2026-05-20", "2027-05-20", "2026-05-04"]),
  parts("MonthPicker", loose(MonthPicker), ["2026-05", "2027-05", "2026-02"]),
  parts("WeekPicker", loose(WeekPicker), ["2026-W21", "2027-W21", "2026-W08"]),
  parts("TimeInput", loose(TimeInput), ["09:30", "10:30", "14:05"], "hour"),
  parts("TimePicker", loose(TimePicker), ["09:30", "10:30", "14:00"], "hour"),
  {
    id: "Calendar",
    component: loose(Calendar),
    given: { today },
    wire: (form, heard) => form.field("text", heard),
    start: { text: "2026-05-20" },
    next: { text: "2026-05-21" },
    third: { text: "2026-05-04" },
    edit: picked("2026-05-21"),
  },
  {
    ...range,
    id: "Calendar of a range",
    component: loose(Calendar),
    given: { today, mode: "range" },
    next: { from: "2026-05-20", to: "2026-05-22" },
    edit: picked("2026-05-20", "2026-05-22"),
  },
  {
    ...range,
    id: "DateRangePicker",
    component: loose(DateRangePicker),
    given: { today },
    next: { from: "2026-05-10", to: "2027-05-12" },
    edit: stepped("year", 1),
  },
];
