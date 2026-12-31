import type {
  CanvasElement,
  ImageElement,
  ShapeElement,
  ShapeKind,
  SnapGuide,
  TextElement,
} from "@/types/editor";

export const CARD_BASE_SHORT_PX = 520;
export const SNAP_THRESHOLD_PX = 6;

/**
 * Converts physical card mm dimensions into stable logical canvas pixels
 * so shapes, text, and templates render consistently across desktop & mobile.
 */
export function getCardCanvasSize(widthMm: number, heightMm: number): {
  width: number;
  height: number;
} {
  const safeW = Math.max(40, widthMm);
  const safeH = Math.max(40, heightMm);
  const scale = CARD_BASE_SHORT_PX / Math.min(safeW, safeH);
  return {
    width: Math.round(safeW * scale),
    height: Math.round(safeH * scale),
  };
}

/**
 * Computes Konva linear gradient start/end points for an angle in degrees.
 */
export function gradientPointsForAngle(
  width: number,
  height: number,
  angleDeg: number,
) {
  const rad = (angleDeg * Math.PI) / 180;
  const x = Math.cos(rad);
  const y = Math.sin(rad);
  const halfW = width / 2;
  const halfH = height / 2;
  return {
    start: { x: halfW - x * halfW, y: halfH - y * halfH },
    end: { x: halfW + x * halfW, y: halfH + y * halfH },
  };
}

/**
 * Heart polygon path points scaled to width × height (origin top-left).
 */
export function buildHeartPoints(width: number, height: number): number[] {
  const points: number[] = [];
  const steps = 48;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const rawX = 16 * Math.sin(t) ** 3;
    const rawY = -(
      13 * Math.cos(t) -
      5 * Math.cos(2 * t) -
      2 * Math.cos(3 * t) -
      Math.cos(4 * t)
    );
    // Normalize [-16..16], [-17..13] into [0..width], [0..height]
    points.push(((rawX + 16) / 32) * width, ((rawY + 17) / 30) * height);
  }
  return points;
}

/**
 * Snap center & edges of a dragged box against the page and sibling elements.
 * Adapted from orcanva (MIT License, Copyright (c) 2026 OrcDev).
 */
export function computeSnap(
  box: { x: number; y: number; width: number; height: number },
  page: { width: number; height: number },
  others: Array<{ x: number; y: number; width: number; height: number }>,
  threshold = SNAP_THRESHOLD_PX,
): { x: number; y: number; guides: SnapGuide[] } {
  const xStops = [0, page.width / 2, page.width];
  const yStops = [0, page.height / 2, page.height];

  for (const o of others) {
    xStops.push(o.x, o.x + o.width / 2, o.x + o.width);
    yStops.push(o.y, o.y + o.height / 2, o.y + o.height);
  }

  let nextX = box.x;
  let nextY = box.y;
  const guides: SnapGuide[] = [];

  const xCandidates = [
    { offset: 0, value: box.x },
    { offset: box.width / 2, value: box.x + box.width / 2 },
    { offset: box.width, value: box.x + box.width },
  ];

  let bestX = threshold + 1;
  let snappedXAt: number | null = null;
  for (const cand of xCandidates) {
    for (const stop of xStops) {
      const diff = Math.abs(cand.value - stop);
      if (diff < bestX) {
        bestX = diff;
        nextX = stop - cand.offset;
        snappedXAt = stop;
      }
    }
  }
  if (snappedXAt !== null && bestX <= threshold) {
    guides.push({ axis: "x", at: snappedXAt, from: 0, to: page.height });
  }

  const yCandidates = [
    { offset: 0, value: box.y },
    { offset: box.height / 2, value: box.y + box.height / 2 },
    { offset: box.height, value: box.y + box.height },
  ];

  let bestY = threshold + 1;
  let snappedYAt: number | null = null;
  for (const cand of yCandidates) {
    for (const stop of yStops) {
      const diff = Math.abs(cand.value - stop);
      if (diff < bestY) {
        bestY = diff;
        nextY = stop - cand.offset;
        snappedYAt = stop;
      }
    }
  }
  if (snappedYAt !== null && bestY <= threshold) {
    guides.push({ axis: "y", at: snappedYAt, from: 0, to: page.width });
  }

  return { x: nextX, y: nextY, guides };
}

export function createDefaultShape(
  shape: ShapeKind,
  canvas: { width: number; height: number },
): ShapeElement {
  const isLine = shape === "line";
  const size = isLine ? 220 : 140;
  const height = isLine ? 6 : 140;

  const palette: Record<ShapeKind, string> = {
    rect: "#6d28d9",
    circle: "#e8506a",
    star: "#f59e0b",
    heart: "#ec4899",
    polygon: "#0d9488",
    line: "#1c1917",
  };

  return {
    id: crypto.randomUUID(),
    type: "shape",
    shape,
    name: shape.charAt(0).toUpperCase() + shape.slice(1),
    x: Math.round((canvas.width - size) / 2),
    y: Math.round((canvas.height - height) / 2),
    width: size,
    height,
    rotation: 0,
    opacity: 1,
    visible: true,
    locked: false,
    fill: palette[shape],
    stroke: isLine ? palette[shape] : undefined,
    strokeWidth: isLine ? 4 : 0,
    cornerRadius: shape === "rect" ? 16 : 0,
    sides: shape === "polygon" ? 6 : undefined,
    numPoints: shape === "star" ? 5 : undefined,
    animation: { type: "fade", duration: 0.65, delay: 0 },
  };
}

export function createDefaultText(
  preset: "heading" | "subheading" | "body",
  canvas: { width: number; height: number },
): TextElement {
  const configs = {
    heading: {
      name: "Heading",
      text: "Happy Celebration",
      fontSize: 44,
      fontWeight: "700" as const,
      fontFamily: "Fraunces, Georgia, serif",
      width: Math.round(canvas.width * 0.78),
    },
    subheading: {
      name: "Subheading",
      text: "Wishing you warmth and joy",
      fontSize: 26,
      fontWeight: "500" as const,
      fontFamily: "Plus Jakarta Sans, sans-serif",
      width: Math.round(canvas.width * 0.74),
    },
    body: {
      name: "Message",
      text: "Tap to edit your message and make this card yours.",
      fontSize: 18,
      fontWeight: "400" as const,
      fontFamily: "Plus Jakarta Sans, sans-serif",
      width: Math.round(canvas.width * 0.72),
    },
  };

  const c = configs[preset];
  return {
    id: crypto.randomUUID(),
    type: "text",
    name: c.name,
    text: c.text,
    width: c.width,
    x: Math.round((canvas.width - c.width) / 2),
    y: Math.round(canvas.height * 0.42),
    rotation: 0,
    opacity: 1,
    visible: true,
    locked: false,
    fontSize: c.fontSize,
    fontFamily: c.fontFamily,
    fontWeight: c.fontWeight,
    fontStyle: "normal",
    fill: "#1c1917",
    align: "center",
    lineHeight: 1.25,
    letterSpacing: 0,
    animation: { type: "slide-up", duration: 0.7, delay: 0.1 },
  };
}

export function createDefaultImage(
  src: string,
  naturalWidth: number,
  naturalHeight: number,
  canvas: { width: number; height: number },
  assetKey?: string,
  name = "Photo",
): ImageElement {
  const maxW = canvas.width * 0.65;
  const maxH = canvas.height * 0.55;
  const ratio = Math.min(maxW / Math.max(1, naturalWidth), maxH / Math.max(1, naturalHeight), 1);
  const width = Math.max(64, Math.round(naturalWidth * ratio));
  const height = Math.max(64, Math.round(naturalHeight * ratio));

  return {
    id: crypto.randomUUID(),
    type: "image",
    name,
    src,
    assetKey,
    x: Math.round((canvas.width - width) / 2),
    y: Math.round((canvas.height - height) / 2),
    width,
    height,
    rotation: 0,
    opacity: 1,
    visible: true,
    locked: false,
    cornerRadius: 8,
    animation: { type: "zoom", duration: 0.7, delay: 0.05 },
  };
}

export function getElementBounds(el: CanvasElement): {
  x: number;
  y: number;
  width: number;
  height: number;
} {
  if (el.type === "text") {
    return {
      x: el.x,
      y: el.y,
      width: el.width,
      height: Math.max(el.fontSize * (el.lineHeight ?? 1.25), 28),
    };
  }
  return { x: el.x, y: el.y, width: el.width, height: el.height };
}

export const EDITOR_FONT_OPTIONS = [
  { label: "Fraunces (Serif)", value: "Fraunces, Georgia, serif" },
  { label: "Plus Jakarta Sans", value: "Plus Jakarta Sans, sans-serif" },
  { label: "Georgia", value: "Georgia, serif" },
  { label: "Geist Mono", value: "Geist Mono, monospace" },
] as const;

export const COLOR_SWATCHES = [
  "#FFFFFF",
  "#FAF8F5",
  "#FCEEF1",
  "#EDE9FE",
  "#ECF7F1",
  "#FEF3C7",
  "#E0F2FE",
  "#1C1917",
  "#6D28D9",
  "#E8506A",
  "#0D9488",
  "#D97706",
] as const;
