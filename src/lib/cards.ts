import type { FoldMeta, FoldType, PageContent, PageRole, SizePreset } from "@/types/card";

export const FOLD_OPTIONS: readonly FoldMeta[] = [
  {
    value: "single",
    label: "Single flat",
    shortLabel: "Flat",
    description: "One clean postcard-style canvas",
    defaultPages: ["flat"],
  },
  {
    value: "bifold",
    label: "Bi-fold",
    shortLabel: "Bi-fold",
    description: "Classic book fold with 4 panels",
    defaultPages: ["front_cover", "inside", "inside", "back_cover"],
  },
  {
    value: "trifold",
    label: "Tri-fold",
    shortLabel: "Tri-fold",
    description: "Two creases opening into a wide spread",
    defaultPages: ["front_cover", "inside", "inside", "inside", "inside", "back_cover"],
  },
  {
    value: "gatefold",
    label: "Gate-fold",
    shortLabel: "Gate-fold",
    description: "Twin doors that swing open to reveal the centre",
    defaultPages: ["front_cover", "inside", "inside", "inside", "back_cover"],
  },
  {
    value: "accordion",
    label: "Accordion",
    shortLabel: "Accordion",
    description: "Zig-zag concertina panels for stories",
    defaultPages: ["front_cover", "inside", "inside", "back_cover"],
  },
] as const;

export const FOLD_META_BY_VALUE: Record<FoldType, FoldMeta> = {
  single: FOLD_OPTIONS[0],
  bifold: FOLD_OPTIONS[1],
  trifold: FOLD_OPTIONS[2],
  gatefold: FOLD_OPTIONS[3],
  accordion: FOLD_OPTIONS[4],
};

export const SIZE_PRESETS: readonly SizePreset[] = [
  {
    id: "5x7",
    label: "Classic 5×7\"",
    dimensionsLabel: "127 × 178 mm",
    widthMm: 127,
    heightMm: 178,
  },
  {
    id: "a6",
    label: "A6 Note",
    dimensionsLabel: "105 × 148 mm",
    widthMm: 105,
    heightMm: 148,
  },
  {
    id: "a5",
    label: "A5 Statement",
    dimensionsLabel: "148 × 210 mm",
    widthMm: 148,
    heightMm: 210,
  },
  {
    id: "square",
    label: "Square",
    dimensionsLabel: "150 × 150 mm",
    widthMm: 150,
    heightMm: 150,
  },
] as const;

export const PAGE_ROLE_LABELS: Record<PageRole, string> = {
  flat: "Front",
  front_cover: "Front cover",
  inside: "Inside panel",
  back_cover: "Back cover",
};

const DEFAULT_COVER_PALETTES = [
  "#FFF4EC",
  "#F4F0FA",
  "#ECF7F2",
  "#FEF6E4",
  "#FCEEF1",
] as const;

export function getDefaultContent(role: PageRole, position: number): PageContent {
  const background =
    role === "front_cover" || role === "flat"
      ? DEFAULT_COVER_PALETTES[position % DEFAULT_COVER_PALETTES.length]
      : "#FFFFFF";
  return { background, elements: [] };
}

export function buildDefaultPagesForFold(fold: FoldType): Array<{
  position: number;
  role: PageRole;
  content: PageContent;
}> {
  const roles = FOLD_META_BY_VALUE[fold].defaultPages;
  return roles.map((role, position) => ({
    position,
    role,
    content: getDefaultContent(role, position),
  }));
}

export function getOrientationLabel(widthMm: number, heightMm: number): string {
  if (widthMm === heightMm) return "Square";
  return widthMm > heightMm ? "Landscape" : "Portrait";
}

export function formatCardDimensions(widthMm: number, heightMm: number): string {
  return `${widthMm} × ${heightMm} mm`;
}

/**
 * Deterministic pleasant pastel tint for a card tile preview when no
 * rendered thumbnail URL exists yet (Phase 2+ will save Konva snapshots).
 */
export function getCardCoverAccent(seed: string): {
  surface: string;
  ribbon: string;
  ink: string;
  dot: string;
} {
  const palettes = [
    {
      surface: "from-[#FFF1EC] to-[#FCE3DC]",
      ribbon: "#E8506A",
      ink: "#5C212A",
      dot: "#F6A6B2",
    },
    {
      surface: "from-[#F3EEFC] to-[#E6DDF9]",
      ribbon: "#7C5CBF",
      ink: "#2F1E54",
      dot: "#C6B6EC",
    },
    {
      surface: "from-[#ECF7F1] to-[#D6EFE2]",
      ribbon: "#2F8A68",
      ink: "#163F30",
      dot: "#9FD6C0",
    },
    {
      surface: "from-[#FEF5E2] to-[#FCE8C2]",
      ribbon: "#C97D1A",
      ink: "#4E300A",
      dot: "#F3CA7F",
    },
    {
      surface: "from-[#EDF4FC] to-[#DAE7F9]",
      ribbon: "#3A6FA8",
      ink: "#18304D",
      dot: "#A4C4EB",
    },
  ] as const;

  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return palettes[hash % palettes.length];
}
