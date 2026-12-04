// A width is measured in parts of a pixel, and the parts add up.
const slack = 0.5;

/**
 * How many of the tags of a box fit on its one line: all of them where they do, and otherwise
 * as many as leave room for the count of the rest. Never fewer than one, which is then cut off.
 * `widths` are those of the tags that are drawn, `count` the width of the count, and `beyond`
 * how many more are chosen than drawn.
 */
export function fitCount(
  widths: readonly number[],
  gap: number,
  room: number,
  count: number,
  beyond = 0,
): number {
  let used = 0;
  let fit = 0;
  for (const [index, width] of widths.entries()) {
    used += width + (index === 0 ? 0 : gap);
    if (used + gap + count <= room + slack) fit = index + 1;
  }
  if (beyond === 0 && used <= room + slack) return widths.length;
  return Math.max(fit, 1);
}
