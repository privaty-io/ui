// The colors of a screenshot, by the points of the screen. A check reads them where the
// question is what is painted: whether the strip under a sheet is the sheet's or the page's.
import { readFileSync } from "node:fs";
import { PNG } from "pngjs";

export interface Picture {
  data: Uint8Array;
  width: number;
  height: number;
  /** Pixels to a point of the screen. */
  scale: number;
}

/** Reads a screenshot of a screen that is `points` wide. */
export function pictureOf(file: string, points: number): Picture {
  const { data, height, width } = PNG.sync.read(readFileSync(file));
  return { data, height, width, scale: width / points };
}

/** Red, green and blue at a point of the screen. */
export function colorAt(picture: Picture, x: number, y: number): number[] {
  const column = Math.min(Math.max(Math.round(x * picture.scale), 0), picture.width - 1);
  const row = Math.min(Math.max(Math.round(y * picture.scale), 0), picture.height - 1);
  const start = (row * picture.width + column) * 4;
  return [...picture.data.subarray(start, start + 3)];
}

/** Whether two colors are one to the eye: a screenshot's edges are smoothed. */
export function alike(one: readonly number[], other: readonly number[]): boolean {
  return one.every((channel, index) => Math.abs(channel - (other.at(index) ?? 0)) <= 10);
}

const hex = (color: readonly number[]): string =>
  `#${color.map((channel) => channel.toString(16).padStart(2, "0")).join("")}`;

/** The colors down a line of the screen, as stretches: `103-466 #f8f8f9`. */
export function down(picture: Picture, x: number, from: number, to: number): string[] {
  const stretches: { from: number; to: number; color: number[] }[] = [];
  for (let y = Math.round(from); y <= Math.round(to); y += 1) {
    const color = colorAt(picture, x, y);
    const last = stretches.at(-1);
    if (last && alike(last.color, color)) last.to = y;
    else stretches.push({ from: y, to: y, color });
  }
  return stretches.map(
    (stretch) => `${String(stretch.from)}-${String(stretch.to)} ${hex(stretch.color)}`,
  );
}
