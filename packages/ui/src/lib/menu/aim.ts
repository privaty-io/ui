// Whether a pointer is on its way to a submenu that is open beside its row. On that way it
// crosses other rows of the menu, and none of them is where it is going.

export interface Point {
  x: number;
  y: number;
}

interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

function side(a: Point, b: Point, c: Point): number {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

/**
 * Whether a pointer that was at `from` and is now at `to` is heading for `box`: `to` lies in
 * the triangle between `from` and the edge of the box that faces it, which is taken to be a
 * little taller than the box (`slack`).
 */
export function headsFor(from: Point, to: Point, box: Box, slack = 8): boolean {
  if (from.x === to.x && from.y === to.y) return false;
  // Over the box already, or beside neither edge of it: there is no way across.
  if (from.x >= box.left && from.x <= box.right) return false;
  const x = from.x < box.left ? box.left : box.right;
  const upper = { x, y: box.top - slack };
  const lower = { x, y: box.bottom + slack };
  const turns = [side(from, upper, to), side(upper, lower, to), side(lower, from, to)];
  return !(turns.some((turn) => turn < 0) && turns.some((turn) => turn > 0));
}
