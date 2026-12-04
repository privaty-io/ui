import { untrack } from "svelte";
import { announce } from "../announcer/announcer.js";
import { getUiConfig } from "../config/context.svelte.js";
import { firstDayOfWeek as localeFirstDay } from "../dates/locale.js";
import { addDays, monthOf, monthRange, today } from "../dates/math.js";
import type { DateRange, IsoDate, IsoMonth } from "../dates/types.js";
import { longDate, viewName } from "./names.js";
import { emptyRange, isOpen, pickRange, rangeFlags, rangeOf, type DayFlags } from "./selection.js";
import {
  boundsOf,
  clampUnit,
  clampView,
  intoView,
  moveBy,
  outOfBounds,
  panelsOf,
  reveal,
  shiftMonth,
  shows,
  unitStart,
  unitValue,
  valueStart,
  type CalendarMode,
} from "./units.js";

// The state of a calendar panel: the month on display, the unit the keyboard is on, and what a
// pick makes of the value. The calendar has one, and so has every picker with a calendar in
// its popup.

export type CalendarValue = string | DateRange | null;

export interface CalendarStateOptions {
  mode: CalendarMode;
  /** The value as the consumer has it. Anything that is no value of the mode is empty. */
  value: () => unknown;
  /** Writes the value and tells the consumer. `complete` is false for a range with one end. */
  change: (value: CalendarValue, complete: boolean) => void;
  /** The bindable month on display, `undefined` while nobody has set one. */
  view: () => IsoMonth | undefined;
  /** Writes it. `byUser` is false when the view only follows the value. */
  writeView: (month: IsoMonth, byUser: boolean) => void;
  /** How many month panels there is room for. */
  months?: () => number;
  min?: () => string | null | undefined;
  max?: () => string | null | undefined;
  isDateDisabled?: () => ((date: IsoDate) => boolean) | undefined;
  firstDayOfWeek?: () => number | undefined;
  /** The `today` prop. Without one today is known once the component has mounted. */
  today?: () => IsoDate | undefined;
  disabled?: () => boolean;
  readonly?: () => boolean;
  /** The month a server rendered, for a client that hydrates around midnight elsewhere. */
  rendered?: IsoMonth;
  /** After every pick that was taken, one that changed nothing included. */
  onpick?: (complete: boolean) => void;
}

const off = (): boolean => false;

export class CalendarState {
  readonly mode: CalendarMode;
  readonly #options: CalendarStateOptions;
  readonly #config = getUiConfig();
  // Where the keyboard went. `null`: the active unit is the chosen one, or today.
  #wanted = $state<IsoDate | null>(null);
  #clock = $state<IsoDate>();
  #seen: string;
  // What the view starts on while nothing else says: the server's month, else this machine's.
  readonly #start: IsoDate;
  /** The day the pointer is over, for the preview of a range. */
  hovered = $state<IsoDate | null>(null);
  /** Whether focus is on a cell. */
  focused = $state(false);

  readonly bounds = $derived.by(() =>
    boundsOf(this.mode, this.#options.min?.(), this.#options.max?.()),
  );
  readonly today = $derived.by(() => this.#options.today?.() ?? this.#clock);
  readonly range = $derived.by(() =>
    this.mode === "range" ? rangeOf(this.#options.value()) : emptyRange,
  );
  /** The first day of what is chosen: the day, the week's Monday, a range's start. */
  readonly chosen = $derived.by((): IsoDate | null => {
    if (this.mode === "range") return this.range.start ?? this.range.end;
    const value = this.#options.value();
    return typeof value === "string" ? valueStart(this.mode, value) : null;
  });
  readonly panels = $derived.by(() => panelsOf(this.mode, this.#options.months?.() ?? 1));
  readonly view = $derived.by(() =>
    clampView(
      this.#options.view() ?? monthOf(this.#anchor ?? this.today ?? this.#start),
      this.bounds,
    ),
  );
  /** The first day of the unit the keyboard is on: the one tab stop of the grid. */
  readonly active = $derived.by((): IsoDate => {
    const now = this.today === undefined ? null : unitStart(this.mode, this.today);
    const wanted = this.#wanted ?? this.chosen ?? now ?? monthRange(this.view).start;
    const shown = intoView(this.mode, this.view, this.panels, unitStart(this.mode, wanted));
    return clampUnit(this.mode, shown, this.bounds);
  });
  readonly firstDayOfWeek = $derived.by(() =>
    this.mode === "week" ? 1 : (this.#options.firstDayOfWeek?.() ?? localeFirstDay(this.locale)),
  );
  /** The day a range would run to with the next pick, while one end is open. */
  readonly target = $derived.by((): IsoDate | null => {
    if (!isOpen(this.range)) return null;
    return this.hovered ?? (this.focused ? this.active : null);
  });

  /** Create it while the component initializes. */
  constructor(options: CalendarStateOptions) {
    this.#options = options;
    this.mode = options.mode;
    this.#start = options.rendered === undefined ? today() : `${options.rendered}-01`;
    this.#seen = this.#key();
    // A value that came from outside is shown: the view goes to it, and the keyboard with it.
    $effect(() => {
      const key = this.#key();
      untrack(() => {
        if (key === this.#seen) return;
        this.#seen = key;
        this.#wanted = null;
        if (this.chosen !== null) this.#show(this.#reveal(this.chosen), false);
      });
    });
  }

  get locale(): string | undefined {
    return this.#config.locale;
  }

  get labels(): ReturnType<typeof getUiConfig>["labels"]["calendar"] {
    return this.#config.labels.calendar;
  }

  get disabled(): boolean {
    return (this.#options.disabled ?? off)();
  }

  get readonly(): boolean {
    return (this.#options.readonly ?? off)();
  }

  /** Call it once the component has mounted: today is this machine's from here on. */
  mount(): void {
    this.#clock = today();
  }

  /** For a popup as it opens: the view and the keyboard are where the value is, else today. */
  home(): void {
    this.#wanted = null;
    this.hovered = null;
    this.#show(clampView(monthOf(this.#anchor ?? this.today ?? this.#start), this.bounds), false);
  }

  // The day that says which month what is chosen belongs to: of a week, its Thursday.
  get #anchor(): IsoDate | null {
    return this.chosen !== null && this.mode === "week" ? addDays(this.chosen, 3) : this.chosen;
  }

  #key(): string {
    const value = this.#options.value();
    if (this.mode !== "range") return typeof value === "string" ? value : "";
    return `${this.range.start ?? ""}/${this.range.end ?? ""}`;
  }

  #reveal(date: IsoDate, from: IsoMonth = this.view): IsoMonth {
    return clampView(reveal(this.mode, from, this.panels, date), this.bounds);
  }

  #show(month: IsoMonth, byUser: boolean): void {
    if (month !== this.view) this.#options.writeView(month, byUser);
  }

  /** Whether a unit cannot be chosen: outside the bounds, or ruled out. */
  unavailable(date: IsoDate): boolean {
    if (outOfBounds(this.mode, date, this.bounds)) return true;
    return this.#options.isDateDisabled?.()?.(unitStart(this.mode, date)) ?? false;
  }

  /** Whether no key reaches a unit: it lies outside the bounds. */
  unreachable(date: IsoDate): boolean {
    return outOfBounds(this.mode, date, this.bounds);
  }

  /** What a day is to the value. */
  flags(date: IsoDate): DayFlags {
    if (this.mode === "range") return rangeFlags(date, this.range, this.target);
    const selected = date === this.chosen;
    return { selected, inRange: false, rangeStart: false, rangeEnd: false, preview: false };
  }

  /** Handles a key in the grid. Returns whether the key was the calendar's. */
  key(event: KeyboardEvent, rtl: boolean): boolean {
    if (event.altKey || event.ctrlKey || event.metaKey) return false;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      this.pick(this.active);
      return true;
    }
    const { mode, active, view, firstDayOfWeek } = this;
    const { shiftKey } = event;
    const move = moveBy(event.key, { mode, active, view, firstDayOfWeek, rtl, shiftKey });
    if (!move) return false;
    event.preventDefault();
    const target = clampUnit(mode, move.date, this.bounds);
    this.#wanted = target;
    this.#show(this.#reveal(target, move.view), true);
    return true;
  }

  /** Chooses the unit a date is in, if it may be chosen. */
  pick(date: IsoDate): void {
    const unit = unitStart(this.mode, date);
    if (this.disabled || this.readonly || this.unavailable(unit)) return;
    this.#wanted = unit;
    this.#show(this.#reveal(unit), true);
    if (this.mode === "range") this.#pickEnd(unit);
    else this.#write(unitValue(this.mode, unit), unit === this.chosen, true);
  }

  #pickEnd(day: IsoDate): void {
    const next = pickRange(this.range, day);
    const complete = !isOpen(next);
    this.hovered = null;
    this.#write(next, false, complete);
    if (complete && next.start !== null && next.end !== null) {
      const { locale } = this;
      announce(this.labels.rangeSelected(longDate(locale, next.start), longDate(locale, next.end)));
    }
  }

  #write(value: CalendarValue, same: boolean, complete: boolean): void {
    if (!same) {
      this.#seen = typeof value === "string" ? value : `${value?.start ?? ""}/${value?.end ?? ""}`;
      this.#options.change(value, complete);
    }
    this.#options.onpick?.(complete);
  }

  /** Whether the view can go a month on or back, or a year in `month` mode. */
  canStep(direction: -1 | 1): boolean {
    const next = shiftMonth(this.view, direction * (this.mode === "month" ? 12 : 1));
    const { min, max } = this.bounds;
    const size = this.mode === "month" ? 4 : 7;
    if (direction < 0) return min === undefined || next.slice(0, size) >= min.slice(0, size);
    return max === undefined || next.slice(0, size) <= max.slice(0, size);
  }

  /** The previous and next buttons of the header. */
  step(direction: -1 | 1): void {
    if (this.disabled || !this.canStep(direction)) return;
    this.jump(shiftMonth(this.view, direction * (this.mode === "month" ? 12 : 1)));
  }

  /** Goes to a month from the header, and says which. The active unit follows the view. */
  jump(month: IsoMonth): void {
    const next = clampView(month, this.bounds);
    if (next === this.view) return;
    this.#show(next, true);
    announce(viewName(this.locale, next, this.mode === "month"));
  }

  /** Whether a view shows a unit. For a panel that draws a neighbour's days. */
  shows(date: IsoDate): boolean {
    return shows(this.mode, this.view, this.panels, date);
  }
}
