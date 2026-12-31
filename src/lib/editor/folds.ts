// Adapted from greetty-phase3.zip (lib/store.js) for Greetty's TypeScript fold model.

import type { FoldType, PageRole } from "@/types/card";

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

export interface PanelPageLike {
  id: string;
  position: number;
  role: PageRole;
}

export interface PanelSlotAssignment<T extends PanelPageLike> {
  out: T | null;
  in: T | null;
  /** Optional crop side when a single full-width cover wraps across two gatefold doors. */
  outCrop?: "left" | "right";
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

/**
 * Maps an ordered card `pages` list onto physical 3D panel faces (`out` / `in`)
 * using `page.role` rather than naive `index * 2` pairing.
 */
export function mapPagesToPanelSlots<T extends PanelPageLike>(
  fold: FoldType,
  pages: readonly T[],
): Array<PanelSlotAssignment<T>> {
  const sorted = [...pages].sort((a, b) => a.position - b.position);

  if (fold === "single") {
    const front =
      sorted.find((p) => p.role === "flat" || p.role === "front_cover") ??
      sorted[0] ??
      null;
    const back =
      sorted.find((p) => p.id !== front?.id && p.role === "back_cover") ??
      sorted.find((p) => p.id !== front?.id) ??
      null;
    return [{ in: front, out: back }];
  }

  const front =
    sorted.find((p) => p.role === "front_cover") ?? sorted[0] ?? null;
  const back =
    sorted.find((p) => p.id !== front?.id && p.role === "back_cover") ?? null;
  const insides = sorted.filter(
    (p) => p.id !== front?.id && p.id !== back?.id,
  );

  if (fold === "bifold") {
    return [
      { out: front, in: insides[0] ?? null },
      { out: back, in: insides[1] ?? null },
    ];
  }

  if (fold === "trifold") {
    return [
      { out: front, in: insides[0] ?? null },
      { out: back, in: insides[1] ?? null },
      { out: insides[3] ?? null, in: insides[2] ?? null },
    ];
  }

  if (fold === "gatefold") {
    const rightDoorOut = insides[3] ?? null;
    if (rightDoorOut) {
      return [
        { out: front, in: insides[0] ?? null },
        { out: back, in: insides[1] ?? null },
        { out: rightDoorOut, in: insides[2] ?? null },
      ];
    }
    return [
      { out: front, outCrop: front ? "left" : undefined, in: insides[0] ?? null },
      { out: back, in: insides[1] ?? null },
      { out: front, outCrop: front ? "right" : undefined, in: insides[2] ?? null },
    ];
  }

  // accordion (4 panels, center = 0)
  return [
    { out: back, in: insides[0] ?? null },
    { out: insides[4] ?? null, in: insides[1] ?? null },
    { out: insides[5] ?? null, in: insides[2] ?? null },
    { out: front, in: insides[3] ?? null },
  ];
}

export function getFoldFaceCapacity(fold: FoldType): number {
  if (fold === "single") return 2;
  return FOLD_GEOMETRIES[fold].panels.length * 2;
}

export function needsFlipDeckForAllPages<T extends PanelPageLike>(
  fold: FoldType,
  pages: readonly T[],
): boolean {
  return pages.length >= 3 && (fold === "single" || pages.length > getFoldFaceCapacity(fold));
}

export function getAnimatedPanelSummary<T extends PanelPageLike>(
  fold: FoldType,
  pages: readonly T[],
  mode: "open" | "close" | "open-close" | "all-pages" = "open-close",
): string {
  const count = pages.length;
  if (mode === "all-pages" || needsFlipDeckForAllPages(fold, pages)) {
    return `All ${count} pages (smooth flip through every page)`;
  }
  if (fold === "single") {
    if (count <= 1) return "1 page (3D showcase tilt)";
    return "2 pages (front & back flip)";
  }

  const slots = mapPagesToPanelSlots(fold, pages);
  const assignedIds = new Set<string>();
  for (const slot of slots) {
    if (slot.out) assignedIds.add(slot.out.id);
    if (slot.in) assignedIds.add(slot.in.id);
  }
  const n = assignedIds.size;
  return `${n} ${n === 1 ? "panel" : "panels"} across ${slots.length} folding leaves + back cover`;
}
