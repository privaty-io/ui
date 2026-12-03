import { contextLocale } from "./locale.js";

// Numbers as the user's locale writes them, and back. Everything comes from `Intl`: the
// separators, the digits and the symbols of a format are read off what `Intl` produces for it.

/** `Intl.NumberFormatOptions`, and the locale to format in. */
export interface FormatNumberOptions extends Intl.NumberFormatOptions {
  /**
   * A BCP 47 tag. Default: `locale` from config where a component is initializing or rendering,
   * and the runtime's own locale anywhere else.
   */
  locale?: string;
}

/** What a format is written with, for reading it back and for knowing what may be typed. */
export interface NumberSymbols {
  decimal: string;
  /** Empty where the locale groups with nothing. */
  group: string;
  /** Every sign that makes a number negative here, the ASCII hyphen included. */
  minus: readonly string[];
  /** The locale's digits, zero first. */
  digits: readonly string[];
  /** The currency, percent and unit strings of the format, lower case and without spaces. */
  affixes: readonly string[];
  /** Whether the format can show digits after the decimal separator. */
  fraction: boolean;
  /** `style: "percent"`: what is written is a hundred times the value. */
  percent: boolean;
  /** `currencySign: "accounting"`: parentheses make a number negative. */
  accounting: boolean;
}

interface Entry {
  format: Intl.NumberFormat;
  symbols?: NumberSymbols;
}

const cache = new Map<string, Entry>();
const cacheLimit = 200;

// Spaces of every kind, and the marks that set the direction of text.
const invisible = /[\s\u200E\u200F\u061C]/gu;
// What decides the symbols of a format. The digit and rounding options do not.
const symbolKeys = [
  "style",
  "currency",
  "currencyDisplay",
  "currencySign",
  "unit",
  "unitDisplay",
  "numberingSystem",
] as const;
const currencyDisplays = ["symbol", "narrowSymbol", "code", "name"] as const;
// One of each plural form most languages have, a fraction, and a number long enough to group.
const probes = [0, 1, 2, 5, 21, 1.5, -1234567.8];

function entryFor(options: FormatNumberOptions): Entry {
  const { locale = contextLocale(), ...rest } = options;
  const sorted = Object.entries(rest).toSorted(([a], [b]) => (a < b ? -1 : 1));
  const key = JSON.stringify([locale, sorted]);
  let entry = cache.get(key);
  if (!entry) {
    if (cache.size >= cacheLimit) cache.clear();
    entry = { format: new Intl.NumberFormat(locale, rest) };
    cache.set(key, entry);
  }
  return entry;
}

function squeeze(text: string, locale: string): string {
  return text.replaceAll(invisible, "").toLocaleLowerCase(locale);
}

function readSymbols(format: Intl.NumberFormat, options: Intl.NumberFormatOptions): NumberSymbols {
  const resolved = format.resolvedOptions();
  const shape: Intl.NumberFormatOptions = { numberingSystem: resolved.numberingSystem };
  for (const key of symbolKeys) {
    if (options[key] !== undefined) Object.assign(shape, { [key]: options[key] });
  }
  // A currency is typed as its symbol, its code or its name, whichever the format shows.
  const displays = shape.style === "currency" ? currencyDisplays : [shape.currencyDisplay];
  const found = { decimal: ".", group: "", minus: new Set(["-", "\u2212"]) };
  const affixes = new Set<string>(shape.style === "percent" ? ["%"] : []);
  for (const currencyDisplay of displays) {
    const probe = new Intl.NumberFormat(resolved.locale, {
      ...shape,
      currencyDisplay,
      useGrouping: true,
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });
    for (const part of probes.flatMap((value) => probe.formatToParts(value))) {
      if (part.type === "decimal") found.decimal = part.value;
      else if (part.type === "group") found.group = part.value.replaceAll(invisible, "");
      else if (part.type === "minusSign") found.minus.add(part.value.replaceAll(invisible, ""));
      else if (part.type === "currency" || part.type === "percentSign" || part.type === "unit") {
        const affix = squeeze(part.value, resolved.locale);
        affixes.add(affix);
        // "kr." is also typed as "kr".
        if (affix.endsWith(".")) affixes.add(affix.slice(0, -1));
      }
    }
  }
  const digits = new Intl.NumberFormat(resolved.locale, {
    numberingSystem: resolved.numberingSystem,
    useGrouping: false,
  }).format(9876543210);
  return {
    decimal: found.decimal,
    group: found.group,
    minus: [...found.minus].filter((sign) => sign !== ""),
    digits: Array.from(digits).toReversed(),
    // The longest first, so that a symbol is not cut out of a longer one.
    affixes: [...affixes].filter((affix) => affix !== "").toSorted((a, b) => b.length - a.length),
    fraction: (resolved.maximumFractionDigits ?? 0) > 0,
    percent: shape.style === "percent",
    accounting: shape.currencySign === "accounting",
  };
}

/** The symbols of the format these options describe. Internal: for controls that take numbers. */
export function numberSymbols(options: FormatNumberOptions = {}): NumberSymbols {
  const entry = entryFor(options);
  entry.symbols ??= readSymbols(entry.format, options);
  return entry.symbols;
}

/**
 * A number as the locale writes it. Nothing for a value that is no number: `null`, `undefined`
 * and `NaN` give an empty string.
 */
export function formatNumber(
  value: number | null | undefined,
  options: FormatNumberOptions = {},
): string {
  if (value === null || value === undefined || Number.isNaN(value)) return "";
  return entryFor(options).format.format(value);
}

function count(text: string, character: string): number {
  return text.split(character).length - 1;
}

// The digits and separators of a number, as `1234.5`. Null where they do not make one.
function canonical(text: string, symbols: NumberSymbols): string | null {
  let body = text;
  symbols.digits.forEach((digit, value) => {
    body = body.replaceAll(digit, String(value));
  });
  let { decimal } = symbols;
  // A separator that is neither a period nor a comma can only be what the locale uses it for.
  if (symbols.group !== "." && symbols.group !== ",") {
    body = body.replaceAll(symbols.group === "" ? "'" : symbols.group, "").replaceAll(/['’]/gu, "");
  }
  if (decimal !== "." && decimal !== ",") {
    body = body.replaceAll(decimal, ".");
    decimal = ".";
  }
  const other = decimal === "." ? "," : ".";
  const others = count(body, other);
  if (count(body, decimal) > 1) return null;
  if (body.includes(decimal) || others > 1) {
    body = body.replaceAll(other, "");
  } else if (others === 1) {
    // The other separator, once and alone. People type it on keypads that have no other. It is
    // the decimal separator unless it can only be grouping: three digits after it, and before
    // it what a first group can be.
    const [head = "", tail = ""] = body.split(other);
    const grouping = /^\d{3}$/u.test(tail) && /^[1-9]\d{0,2}$/u.test(head);
    body = grouping ? head + tail : `${head}${decimal}${tail}`;
  }
  body = body.replace(decimal, ".");
  return /^(?:\d+(?:\.\d+)?|\.\d+)$/u.test(body) ? body : null;
}

// `12.5` a hundredth of itself, as text: dividing would bring floating point into it.
function hundredth(numeric: string): string {
  const [whole = "", fraction = ""] = numeric.split(".");
  const padded = whole.padStart(3, "0");
  return `${padded.slice(0, -2)}.${padded.slice(-2)}${fraction}`;
}

/**
 * The number a text stands for, read the way `formatNumber` writes it with the same options:
 * decimal, percent and currency styles in standard notation. `null` for anything that is not a
 * complete number, which includes text on its way to one (`-`, `1,`). It never throws.
 */
export function parseNumber(text: string, options: FormatNumberOptions = {}): number | null {
  const entry = entryFor(options);
  const symbols = numberSymbols(options);
  let body = squeeze(text, entry.format.resolvedOptions().locale);
  for (const affix of symbols.affixes) body = body.replaceAll(affix, "");
  let negative = false;
  if (symbols.accounting && body.startsWith("(") && body.endsWith(")")) {
    negative = true;
    body = body.slice(1, -1);
  }
  for (const sign of symbols.minus) {
    if (count(body, sign) === 0) continue;
    if (negative || count(body, sign) > 1) return null;
    if (!body.startsWith(sign) && !body.endsWith(sign)) return null;
    negative = true;
    body = body.replace(sign, "");
  }
  if (body.startsWith("+")) body = body.slice(1);
  const numeric = canonical(body, symbols);
  if (numeric === null) return null;
  const value = Number(symbols.percent ? hundredth(numeric) : numeric);
  if (!Number.isFinite(value)) return null;
  return negative && value !== 0 ? -value : value;
}

const plain = new Intl.NumberFormat("en-US", { useGrouping: false, maximumFractionDigits: 20 });

/**
 * A number as a form submits it: digits, a leading `-`, a period, and nothing else. An empty
 * string for no number. Internal.
 */
export function plainNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "";
  return value === 0 ? "0" : plain.format(value);
}
