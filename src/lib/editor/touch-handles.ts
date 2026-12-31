// Adapted from orcanva (MIT License, Copyright (c) 2026 OrcDev)
// See THIRD_PARTY_NOTICES.md for attribution.

import type Konva from "konva";

/**
 * Larger handles and hit zones for touch screens (coarse pointers) so
 * corners and rotate knobs are comfortably tappable (~40px effective target).
 */
export const TOUCH_ANCHOR_SIZE = 18;
export const TOUCH_ROTATE_OFFSET = 38;
const TOUCH_ANCHOR_HIT = 24;
const ROOM_FOR_MIDDLE = TOUCH_ANCHOR_SIZE * 3;

const isSideMiddle = (anchor: Konva.Node) =>
  anchor.hasName("middle-left") || anchor.hasName("middle-right");

const isEdgeMiddle = (anchor: Konva.Node) =>
  anchor.hasName("top-center") || anchor.hasName("bottom-center");

export const widenAnchorHit = (anchor: Konva.Rect) => {
  anchor.hitStrokeWidth(TOUCH_ANCHOR_HIT);
  const transformer = anchor.getParent();
  const topLeft = transformer?.findOne(".top-left");
  const bottomRight = transformer?.findOne(".bottom-right");
  if (!(topLeft && bottomRight)) return;

  const width = Math.abs(bottomRight.x() - topLeft.x());
  const height = Math.abs(bottomRight.y() - topLeft.y());

  if (
    (isSideMiddle(anchor) && height < ROOM_FOR_MIDDLE) ||
    (isEdgeMiddle(anchor) && width < ROOM_FOR_MIDDLE)
  ) {
    anchor.visible(false);
  }
};
