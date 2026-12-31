// Shared deterministic open/close card animation timeline.
// Used identically by the live 3D folding preview and the browser-side GIF exporter
// so what you preview matches the exported animation frame-for-frame.

import type { FoldType } from "@/types/card";

export type CardAnimationMode = "open" | "close" | "open-close" | "all-pages";
export type CardAnimationEasing = "smooth" | "gentle" | "spring";

export interface CardAnimationOptions {
  mode: CardAnimationMode;
  easing: CardAnimationEasing;
  /** Duration of a single open OR close transition in seconds. */
  transitionSec: number;
  /** Pause duration while fully closed (used by open / open-close). */
  holdClosedSec: number;
  /** Pause duration while fully open (used by close / open-close). */
  holdOpenSec: number;
}

export const DEFAULT_CARD_ANIMATION_OPTIONS: Record<
  CardAnimationMode,
  CardAnimationOptions
> = {
  open: {
    mode: "open",
    easing: "smooth",
    transitionSec: 1.4,
    holdClosedSec: 0.35,
    holdOpenSec: 0.75,
  },
  close: {
    mode: "close",
    easing: "smooth",
    transitionSec: 1.4,
    holdClosedSec: 0.75,
    holdOpenSec: 0.35,
  },
  "open-close": {
    mode: "open-close",
    easing: "smooth",
    transitionSec: 1.15,
    holdClosedSec: 0.45,
    holdOpenSec: 0.9,
  },
  "all-pages": {
    mode: "all-pages",
    easing: "smooth",
    transitionSec: 0.75,
    holdClosedSec: 0.65,
    holdOpenSec: 0.65,
  },
};

export interface GifExportSettings {
  mode: CardAnimationMode;
  easing: CardAnimationEasing;
  width: number;
  height: number;
  fps: number;
  background: string;
  loop: boolean;
}

export interface GifExportProgress {
  phase: "textures" | "frames" | "encoding";
  done: number;
  total: number;
}

export const GIF_SIZE_PRESETS = [
  { id: "sm", label: "480 × 360", hint: "Light", width: 480, height: 360 },
  { id: "md", label: "640 × 480", hint: "Balanced", width: 640, height: 480 },
  { id: "lg", label: "800 × 600", hint: "Sharp", width: 800, height: 600 },
] as const;

export const GIF_BACKGROUND_PRESETS = [
  { label: "Warm paper", value: "#faf8f5" },
  { label: "White", value: "#ffffff" },
  { label: "Charcoal", value: "#1c1917" },
] as const;

export function clamp01(value: number): number {
  if (value <= 0) return 0;
  if (value >= 1) return 1;
  return value;
}

/**
 * Maps linear progress t ∈ [0, 1] through the selected easing curve.
 * Spring uses a damped subtle overshoot clamped cleanly to stay physical.
 */
export function applyCardEasing(
  t: number,
  easing: CardAnimationEasing,
): number {
  const x = clamp01(t);
  if (easing === "gentle") {
    return -(Math.cos(Math.PI * x) - 1) / 2;
  }
  if (easing === "spring") {
    if (x === 0 || x === 1) return x;
    const c4 = (2 * Math.PI) / 4.2;
    const settled =
      1 - Math.pow(2, -8.5 * x) * Math.cos((x * 10 - 0.15) * c4);
    return Math.max(0, Math.min(1.03, settled));
  }
  // smooth cubic in-out
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/**
 * Total duration of one full animation cycle in seconds.
 */
export function getCardTimelineDurationSec(
  options: CardAnimationOptions,
): number {
  if (options.mode === "open-close") {
    return (
      options.holdClosedSec +
      options.transitionSec +
      options.holdOpenSec +
      options.transitionSec
    );
  }
  return options.holdClosedSec + options.transitionSec + options.holdOpenSec;
}

/**
 * Returns normalized open progress (0 = closed, 1 = open) at timestamp `timeSec`.
 */
export function sampleCardOpenProgress(
  timeSec: number,
  options: CardAnimationOptions,
): number {
  const total = getCardTimelineDurationSec(options);
  if (total <= 0) return 1;
  const t = Math.max(0, Math.min(total, timeSec));

  if (options.mode === "open") {
    if (t <= options.holdClosedSec) return 0;
    const local = (t - options.holdClosedSec) / Math.max(0.01, options.transitionSec);
    if (local >= 1) return 1;
    return applyCardEasing(local, options.easing);
  }

  if (options.mode === "close") {
    if (t <= options.holdOpenSec) return 1;
    const local = (t - options.holdOpenSec) / Math.max(0.01, options.transitionSec);
    if (local >= 1) return 0;
    return 1 - applyCardEasing(local, options.easing);
  }

  // open-close seamless cycle
  const openStart = options.holdClosedSec;
  const openEnd = openStart + options.transitionSec;
  const closeStart = openEnd + options.holdOpenSec;
  const closeEnd = closeStart + options.transitionSec;

  if (t <= openStart) return 0;
  if (t < openEnd) {
    return applyCardEasing(
      (t - openStart) / Math.max(0.01, options.transitionSec),
      options.easing,
    );
  }
  if (t <= closeStart) return 1;
  if (t < closeEnd) {
    return (
      1 -
      applyCardEasing(
        (t - closeStart) / Math.max(0.01, options.transitionSec),
        options.easing,
      )
    );
  }
  return 0;
}

export interface CameraFrame {
  position: [number, number, number];
  lookAt: [number, number, number];
}

/**
 * Smooth camera choreography matching the card's fold state so the front cover
 * faces the viewer when closed and opens out toward the full spread.
 */
export function computeCameraForFoldState(
  fold: FoldType,
  openProgress: number,
  aspectHeight: number,
  timeSec: number,
  mode: CardAnimationMode,
  singlePageCount = 1,
): CameraFrame {
  const open = clamp01(openProgress);
  const scaleFactor = Math.max(0.85, Math.min(1.35, aspectHeight / 1.35));

  if (fold === "single") {
    if (singlePageCount >= 2) {
      // Smooth 180-degree flip revealing both Front (+Z) and Back (-Z) pages.
      const azimuth = open * Math.PI;
      const elevation = 0.08 + Math.sin(open * Math.PI) * 0.06;
      const dist = 3.65 * scaleFactor;
      return {
        position: [
          Math.sin(azimuth) * Math.cos(elevation) * dist,
          Math.sin(elevation) * dist,
          Math.cos(azimuth) * Math.cos(elevation) * dist,
        ],
        lookAt: [0, 0, 0],
      };
    }

    // Graceful turntable showcase tilt for 1-page flat cards
    const phase =
      mode === "open-close"
        ? Math.sin(timeSec * Math.PI * 0.55)
        : mode === "open"
          ? (open - 0.5) * 2
          : (0.5 - open) * 2;
    const azimuth = phase * 0.42;
    const elevation = 0.08 + Math.sin(phase * Math.PI * 0.5) * 0.04;
    const dist = 3.55 * scaleFactor;
    return {
      position: [
        Math.sin(azimuth) * Math.cos(elevation) * dist,
        Math.sin(elevation) * dist,
        Math.cos(azimuth) * Math.cos(elevation) * dist,
      ],
      lookAt: [0, 0, 0],
    };
  }

  // All folded card front covers face +Z when closed (and inside spreads face +Z
  // when open). Start slightly angled from +Z to show depth, then settle head-on.
  const baseDistance =
    fold === "accordion"
      ? 5.6 + open * 1.15
      : fold === "trifold"
        ? 4.0 + open * 0.95
        : fold === "gatefold"
          ? 3.7 + open * 0.65
          : 3.75 + open * 0.55;
  const dist = baseDistance * scaleFactor;

  const closedAzimuth = 0.28;
  const openAzimuth = 0;
  const azimuth = closedAzimuth * (1 - open) + openAzimuth * open;
  const elevation = 0.14 * (1 - open) + 0.06 * open;

  return {
    position: [
      Math.sin(azimuth) * Math.cos(elevation) * dist,
      Math.sin(elevation) * dist,
      Math.cos(azimuth) * Math.cos(elevation) * dist,
    ],
    lookAt: [0, 0, 0],
  };
}
