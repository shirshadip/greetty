// Adapted from greetty-phase3.zip (lib/store.js) for Greetty's TypeScript fold model.

import type { FoldType } from "@/types/card";

export interface FoldPanelSpec {
  inLabel: string;
  outLabel: string;
  /** Relative panel width compared to one standard panel (e.g. 0.5 for gatefold doors). */
  w: number;
}

export interface FoldGeometry {
  /** Index of the stationary center panel around which wings hinge. */
  center: number;
  panels: FoldPanelSpec[];
}

const P = (inLabel: string, outLabel: string, w = 1): FoldPanelSpec => ({
  inLabel,
  outLabel,
  w,
});

/**
 * Panels run left-to-right when viewed from the inside of the card.
 * `center` stays fixed while outer panels hinge around its edges.
 */
export const FOLD_GEOMETRIES: Record<FoldType, FoldGeometry> = {
  single: {
    center: 0,
    panels: [P("Front", "Back")],
  },
  bifold: {
    center: 1,
    panels: [P("Inside left", "Front cover"), P("Inside right", "Back cover")],
  },
  trifold: {
    center: 1,
    panels: [
      P("Inside left", "Front cover"),
      P("Inside centre", "Back panel"),
      P("Inside right", "Inside flap"),
    ],
  },
  gatefold: {
    center: 1,
    panels: [
      P("Inside left", "Front left", 0.5),
      P("Inside centre", "Back cover"),
      P("Inside right", "Front right", 0.5),
    ],
  },
  accordion: {
    center: 0,
    panels: [
      P("Inside 1", "Back cover"),
      P("Inside 2", "Outside 2"),
      P("Inside 3", "Outside 3"),
      P("Inside 4", "Front cover"),
    ],
  },
};
