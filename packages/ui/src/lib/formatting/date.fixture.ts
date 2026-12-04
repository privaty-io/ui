import { formatDate, formatDateTime, formatMonth, formatTime } from "./date.js";
import { dateSegments, dayPeriods, monthSegments, timeSegments } from "./segments.js";

// What the date functions give for a fixed locale, as Node gives it. A browser gives the same,
// or a page a server rendered would change under the reader as it hydrates.

const layout = (parts: ReturnType<typeof dateSegments>): string =>
  parts.map((part) => (part.kind === "literal" ? part.text : `{${part.kind}}`)).join("");

type Written = readonly [what: string, write: () => string, text: string];

const perLocale = (
  [
    ["da", "7.3.2026", "{day}.{month}.{year}", "14.30", "{hour}.{minute}", "marts 2026"],
    [
      "en-US",
      "3/7/2026",
      "{month}/{day}/{year}",
      "2:30 PM",
      "{hour}:{minute} {dayPeriod}",
      "March 2026",
    ],
    ["en-GB", "07/03/2026", "{day}/{month}/{year}", "14:30", "{hour}:{minute}", "March 2026"],
    ["de", "7.3.2026", "{day}.{month}.{year}", "14:30", "{hour}:{minute}", "März 2026"],
    ["sv", "2026-03-07", "{year}-{month}-{day}", "14:30", "{hour}:{minute}", "mars 2026"],
    ["ja", "2026/3/7", "{year}/{month}/{day}", "14:30", "{hour}:{minute}", "2026年3月"],
  ] as const
).flatMap(([locale, date, order, time, clock, month]): Written[] => [
  [`a date in ${locale}`, () => formatDate("2026-03-07", { locale }), date],
  [`the segments of a date in ${locale}`, () => layout(dateSegments(locale)), order],
  [`a time in ${locale}`, () => formatTime("14:30", { locale }), time],
  [`the segments of a time in ${locale}`, () => layout(timeSegments({ locale })), clock],
  [`a month in ${locale}`, () => formatMonth("2026-03", { locale }), month],
]);

export const written: readonly Written[] = [
  ...perLocale,
  [
    "a long date",
    () => formatDate("2026-03-07", { locale: "en-GB", dateStyle: "long" }),
    "7 March 2026",
  ],
  [
    "a date with its time",
    () => formatDateTime("2026-03-07T14:30", { locale: "en-US" }),
    "3/7/2026, 2:30 PM",
  ],
  [
    "a time on twelve hours",
    () => formatTime("14:30", { locale: "en-GB", hourCycle: 12 }),
    "2:30 pm",
  ],
  ["a time with seconds", () => formatTime("14:30:05", { locale: "da" }), "14.30.05"],
  ["the segments of a month in sv", () => layout(monthSegments("sv")), "{year}-{month}"],
  ["the day periods in en-GB", () => dayPeriods("en-GB").join(" "), "am pm"],
  ["the day periods in sv", () => dayPeriods("sv").join(" "), "fm em"],
  ["the day periods in ja", () => dayPeriods("ja").join(" "), "午前 午後"],
];
