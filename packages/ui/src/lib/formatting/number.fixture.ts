import type { FormatNumberOptions } from "./number.js";

/**
 * Numbers and the text they are written as. The same table is checked in Node and in every
 * browser, which is what lets a server render the text a browser will show.
 */
export const written: [number, FormatNumberOptions, string][] = [
  [1234567.5, { locale: "da" }, "1.234.567,5"],
  [1234567.5, { locale: "en-US" }, "1,234,567.5"],
  [1234567.5, { locale: "de" }, "1.234.567,5"],
  [1234567.5, { locale: "fr" }, "1\u202F234\u202F567,5"],
  [12345678.9, { locale: "en-IN" }, "1,23,45,678.9"],
  [0.125, { locale: "da", style: "percent", maximumFractionDigits: 1 }, "12,5\u00A0%"],
  [0.125, { locale: "en-US", style: "percent", maximumFractionDigits: 1 }, "12.5%"],
  [0.125, { locale: "de", style: "percent", maximumFractionDigits: 1 }, "12,5\u00A0%"],
  [0.125, { locale: "fr", style: "percent", maximumFractionDigits: 1 }, "12,5\u00A0%"],
  [-1234.5, { locale: "da", style: "currency", currency: "DKK" }, "-1.234,50\u00A0kr."],
  [-1234.5, { locale: "en-US", style: "currency", currency: "USD" }, "-$1,234.50"],
  [-1234.5, { locale: "de", style: "currency", currency: "EUR" }, "-1.234,50\u00A0€"],
  [-1234.5, { locale: "fr", style: "currency", currency: "EUR" }, "-1\u202F234,50\u00A0€"],
  [-1234.5, { locale: "en-IN", style: "currency", currency: "INR" }, "-₹1,234.50"],
  [1.005, { locale: "da", minimumFractionDigits: 2, maximumFractionDigits: 2 }, "1,01"],
];
