// The strip under the edge of a sheet, which no measure of the page answers for: it is read
// off the phone's screenshot.
import { pictureOf, alike, colorAt, down } from "./pixels.ts";
import type { Frame, Safari } from "./safari.ts";
import { bottom, one, out, say } from "./steps.ts";

/**
 * Whether the strip under a surface's edge has the surface's own color, in the screenshot of
 * the state `name`. `under` is what the phone puts below: Safari's bar, the keyboard's.
 */
export async function stripUnder(
  safari: Safari,
  name: string,
  surface: Frame,
  under: Frame,
): Promise<boolean> {
  const screen = await one(safari, { type: "Application" });
  const picture = pictureOf(`${out}${name}.png`, screen?.width ?? 402);
  const edge = bottom(surface);
  const colors = [edge - 8, edge + 5, edge + 12].map((y) => colorAt(picture, 10, y));
  const lines = down(picture, 10, surface.y - 20, under.y + 4);
  say(`${name}, colors`, `${JSON.stringify(colors)}\n${lines.join("\n")}`);
  return colors.slice(1).every((color) => alike(color, colors.at(0) ?? []));
}
