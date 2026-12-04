import { parseIsoTime } from "../dates/iso.js";
import type { IsoTime } from "../dates/types.js";
import { padded } from "../segments/typing.js";

// The times a time picker lists, and where its list starts.

const day = 24 * 60;

function minutesOf(time: string | null | undefined): number | undefined {
  const parts = typeof time === "string" ? parseIsoTime(time) : null;
  return parts ? parts.hour * 60 + parts.minute : undefined;
}

export interface TimesOptions {
  min?: IsoTime;
  max?: IsoTime;
  /** Minutes from one time to the next. Anything that is no whole minute or more is 30. */
  step?: number;
  /** Written with seconds, which are `00`. */
  seconds?: boolean;
}

/**
 * The times from `min` to `max`, counted from `min`, or from midnight without one. Without
 * bounds they cover the day. A `max` earlier than `min` is on the next day: the times run
 * through midnight.
 */
export function timesBetween(options: TimesOptions = {}): IsoTime[] {
  const { step = 30 } = options;
  const by = Number.isFinite(step) && step >= 1 ? Math.floor(step) : 30;
  const from = minutesOf(options.min) ?? 0;
  const to = minutesOf(options.max) ?? day - 1;
  const span = to >= from ? to - from : day - from + to;
  const times: IsoTime[] = [];
  for (let past = 0; past <= span; past += by) {
    const at = (from + past) % day;
    const time = `${padded(Math.floor(at / 60), 2)}:${padded(at % 60, 2)}`;
    times.push(options.seconds === true ? `${time}:00` : time);
  }
  return times;
}

/** The index of the time that is nearest to one on the clock, or -1 when there is none. */
export function nearestTime(times: readonly IsoTime[], to: string | null | undefined): number {
  const target = minutesOf(to);
  if (target === undefined) return -1;
  let nearest = -1;
  let least = Number.POSITIVE_INFINITY;
  for (const [index, time] of times.entries()) {
    const apart = Math.abs((minutesOf(time) ?? 0) - target);
    // Round the clock: 23:50 is ten minutes from midnight.
    const gap = Math.min(apart, day - apart);
    if (gap < least) [nearest, least] = [index, gap];
  }
  return nearest;
}

/** The time it is, on this machine's clock. */
export function timeNow(now = new Date()): IsoTime {
  return `${padded(now.getHours(), 2)}:${padded(now.getMinutes(), 2)}`;
}
