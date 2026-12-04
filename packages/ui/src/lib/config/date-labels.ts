// The labels of the date and time controls, and their defaults. They are a file of their own
// for the lint's 300 lines; `UiLabels` takes them in.

export interface DateLabels {
  calendar: {
    previousMonth: string;
    nextMonth: string;
    previousYear: string;
    nextYear: string;
    /** The names of the two selects in the header. */
    month: string;
    year: string;
    /** The header of the week-number column. */
    week: string;
    /** A week in running text and in announcements: "Week 10, 2026". */
    weekOf: (week: number, year: number) => string;
    /** Added to the name of the day a range starts or ends on. */
    rangeStart: string;
    rangeEnd: string;
    /** Announced when a range is complete. The dates are written out. */
    rangeSelected: (start: string, end: string) => string;
  };
  dateInput: {
    /** What an empty segment shows. */
    day: string;
    month: string;
    year: string;
    /** The names of the segments. */
    dayLabel: string;
    monthLabel: string;
    yearLabel: string;
    /** What an empty segment says its value is. */
    empty: string;
    clear: string;
    /** Announced when a day was lowered to fit its month. The date is written out. */
    corrected: (date: string) => string;
  };
  datePicker: {
    open: string;
    today: string;
    /** The name of the clear button in the box, and the text of the Clear action in a sheet. */
    clear: string;
  };
  dateRangePicker: {
    /** The names of the two dates. */
    start: string;
    end: string;
    /** What stands between the two dates in the box. */
    separator: string;
    open: string;
    clear: string;
    /** The name of the group of presets. */
    presets: string;
  };
  monthPicker: {
    open: string;
    today: string;
    clear: string;
  };
  timeInput: {
    hour: string;
    minute: string;
    second: string;
    dayPeriod: string;
    hourLabel: string;
    minuteLabel: string;
    secondLabel: string;
    dayPeriodLabel: string;
    empty: string;
    clear: string;
  };
  timePicker: {
    open: string;
    clear: string;
  };
  weekPicker: {
    /**
     * Lays out the field: where the two segments stand, and the text between them. The order
     * of `{week}` and `{year}` is the order of the segments.
     */
    pattern: string;
    /** What an empty week segment shows. */
    week: string;
    weekLabel: string;
    open: string;
    today: string;
    clear: string;
    /** Announced when week 53 was lowered in a year that has 52. */
    corrected: (week: number, year: number) => string;
  };
}

export const dateLabels: DateLabels = {
  calendar: {
    previousMonth: "Previous month",
    nextMonth: "Next month",
    previousYear: "Previous year",
    nextYear: "Next year",
    month: "Month",
    year: "Year",
    week: "Wk",
    weekOf: (week, year) => `Week ${String(week)}, ${String(year)}`,
    rangeStart: "Start of range",
    rangeEnd: "End of range",
    rangeSelected: (start, end) => `Selected ${start} to ${end}`,
  },
  dateInput: {
    day: "dd",
    month: "mm",
    year: "yyyy",
    dayLabel: "Day",
    monthLabel: "Month",
    yearLabel: "Year",
    empty: "Empty",
    clear: "Clear",
    corrected: (date) => `Changed to ${date}`,
  },
  datePicker: { open: "Open calendar", today: "Today", clear: "Clear" },
  dateRangePicker: {
    start: "Start date",
    end: "End date",
    separator: "\u2013",
    open: "Open calendar",
    clear: "Clear",
    presets: "Presets",
  },
  monthPicker: { open: "Open month picker", today: "This month", clear: "Clear" },
  timeInput: {
    hour: "hh",
    minute: "mm",
    second: "ss",
    dayPeriod: "--",
    hourLabel: "Hour",
    minuteLabel: "Minute",
    secondLabel: "Second",
    dayPeriodLabel: "AM/PM",
    empty: "Empty",
    clear: "Clear",
  },
  timePicker: { open: "Open time list", clear: "Clear" },
  weekPicker: {
    pattern: "Week {week}, {year}",
    week: "ww",
    weekLabel: "Week",
    open: "Open week picker",
    today: "This week",
    clear: "Clear",
    corrected: (week, year) => `Changed to week ${String(week)}, ${String(year)}`,
  },
};
