import type { Alignment, Placement, Side } from "../types.js";

// The geometry of placing a floating box beside an anchor. Nothing here touches the page: the
// attachment in `anchor-to.ts` measures, and writes what these functions return.

/** A point or a rectangle in viewport coordinates. Without a size it is a point. */
export interface AnchorRect {
  x: number;
  y: number;
  width?: number;
  height?: number;
}

export interface AnchorPositionOptions {
  /** Default `bottom`. */
  placement?: Placement;
  /** The gap between the anchor and the floating element, in pixels. Default 0. */
  offset?: number;
  /** Moves to the opposite side when it does not fit and that side has more room. Default true. */
  flip?: boolean;
  /** Slides along the anchor to stay inside the viewport. Default true. */
  shift?: boolean;
  /** The distance kept from the viewport's edges, in pixels. Default 8. */
  viewportPadding?: number;
  /** Makes the floating element at least as wide as the anchor. Default false. */
  matchAnchorWidth?: boolean;
}

interface Box {
  width: number;
  height: number;
}

export interface AnchorPositionInput extends AnchorPositionOptions {
  anchor: Required<AnchorRect>;
  floating: Box;
  viewport: Box;
}

const opposite: Record<Side, Side> = { top: "bottom", bottom: "top", left: "right", right: "left" };

export function sideOf(placement: Placement): Side {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- a placement starts with its side
  return placement.split("-")[0] as Side;
}

export function alignmentOf(placement: Placement): Alignment | undefined {
  if (placement.endsWith("-start")) return "start";
  return placement.endsWith("-end") ? "end" : undefined;
}

function isVertical(side: Side): boolean {
  return side === "top" || side === "bottom";
}

/** The room beside the anchor on `side`, inside the padding and past the offset. */
function roomOn(side: Side, input: AnchorPositionInput): number {
  const { anchor, viewport } = input;
  const edge = (input.viewportPadding ?? 8) + (input.offset ?? 0);
  if (side === "top") return anchor.y - edge;
  if (side === "bottom") return viewport.height - (anchor.y + anchor.height) - edge;
  if (side === "left") return anchor.x - edge;
  return viewport.width - (anchor.x + anchor.width) - edge;
}

function widthOf(input: AnchorPositionInput): number {
  return input.matchAnchorWidth === true
    ? Math.max(input.floating.width, input.anchor.width)
    : input.floating.width;
}

/**
 * The placement to use: the one asked for, or the same on the opposite side when the floating
 * element does not fit and there is more room there. `floating` is its natural size, before
 * anything has capped it to the room.
 */
export function choosePlacement(input: AnchorPositionInput): Placement {
  const placement = input.placement ?? "bottom";
  if (input.flip === false) return placement;
  const side = sideOf(placement);
  const needed = isVertical(side) ? input.floating.height : widthOf(input);
  if (needed <= roomOn(side, input) || roomOn(opposite[side], input) <= roomOn(side, input)) {
    return placement;
  }
  const alignment = alignmentOf(placement);
  return alignment ? `${opposite[side]}-${alignment}` : opposite[side];
}

/** The most the floating element can be at `placement` without leaving the viewport. */
export function availableSize(placement: Placement, input: AnchorPositionInput): Box {
  const padding = (input.viewportPadding ?? 8) * 2;
  const room = Math.max(0, roomOn(sideOf(placement), input));
  return isVertical(sideOf(placement))
    ? { width: Math.max(0, input.viewport.width - padding), height: room }
    : { width: room, height: Math.max(0, input.viewport.height - padding) };
}

// Along the anchor: centered, or with the leading or the trailing edges in line.
function along(start: number, length: number, size: number, alignment?: Alignment): number {
  if (alignment === "start") return start;
  return alignment === "end" ? start + length - size : start + (length - size) / 2;
}

// Inside the padding where it fits. An element larger than the viewport keeps its leading edge.
function within(position: number, size: number, viewport: number, padding: number): number {
  return Math.max(padding, Math.min(position, viewport - padding - size));
}

/** Where the floating element goes at `placement`, without deciding the placement again. */
export function positionAt(placement: Placement, input: AnchorPositionInput): AnchorRect {
  const { anchor, viewport } = input;
  const side = sideOf(placement);
  const alignment = alignmentOf(placement);
  const offset = input.offset ?? 0;
  const padding = input.viewportPadding ?? 8;
  const width = widthOf(input);
  const { height } = input.floating;
  const shift = input.shift !== false;
  if (isVertical(side)) {
    const x = along(anchor.x, anchor.width, width, alignment);
    return {
      x: shift ? within(x, width, viewport.width, padding) : x,
      y: side === "top" ? anchor.y - offset - height : anchor.y + anchor.height + offset,
    };
  }
  const y = along(anchor.y, anchor.height, height, alignment);
  return {
    x: side === "left" ? anchor.x - offset - width : anchor.x + anchor.width + offset,
    y: shift ? within(y, height, viewport.height, padding) : y,
  };
}

/**
 * The pure geometry of an anchored element: measurements in, coordinates and the placement
 * that was used out. Coordinates are in the viewport the measurements are in.
 */
export function computeAnchorPosition(input: AnchorPositionInput): {
  x: number;
  y: number;
  placement: Placement;
} {
  const placement = choosePlacement(input);
  const { x, y } = positionAt(placement, input);
  return { x, y, placement };
}
