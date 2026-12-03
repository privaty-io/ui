// Where a step lands: on the grid of `step`, counted from `min` or from zero, and never past a
// limit. The arithmetic is done on whole numbers, so 0.1 three times is 0.3.

export interface StepOptions {
  min: number | undefined;
  max: number | undefined;
  step: number;
}

function decimals(value: number): number {
  const [mantissa = "", exponent = "0"] = String(value).split("e");
  const written = mantissa.split(".")[1]?.length ?? 0;
  return Math.max(0, written - Number(exponent));
}

export function clamp(value: number, { min, max }: Pick<StepOptions, "min" | "max">): number {
  return Math.min(max ?? Infinity, Math.max(min ?? -Infinity, value));
}

/**
 * The value one move of `amount` up or down from `value`. From no value, up starts at `min` and
 * down at `max`, or at zero. From a value off the grid, the move stops at the last grid value it
 * reaches.
 */
export function stepped(
  value: number | null,
  direction: 1 | -1,
  amount: number,
  options: StepOptions,
): number {
  const { min, max, step } = options;
  if (value === null) return clamp(direction > 0 ? (min ?? 0) : (max ?? 0), options);
  const base = min ?? 0;
  const places = Math.min(15, Math.max(decimals(value), decimals(base), decimals(step)));
  const scale = 10 ** places;
  const whole = (number: number): number => Math.round(number * scale);
  const unit = Math.max(1, whole(step));
  const reached = whole(value) + direction * Math.max(unit, whole(amount)) - whole(base);
  const cells = direction > 0 ? Math.floor(reached / unit) : Math.ceil(reached / unit);
  const landed = Number(((cells * unit + whole(base)) / scale).toFixed(places));
  return clamp(landed, options);
}
