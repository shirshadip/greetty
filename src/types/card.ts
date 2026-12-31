import type { PageContent } from "@/types/editor";

export type { PageContent };

export type FoldType =
  | "single"
  | "bifold"
  | "trifold"
  | "gatefold"
  | "accordion";

export type PageRole = "flat" | "front_cover" | "inside" | "back_cover";

export type AssetKind = "image" | "sticker" | "font" | "audio";

export type CardOrientation = "portrait" | "landscape";

export interface TemplatePageSeed {
  position: number;
  role: PageRole;
  content: PageContent;
}

export interface CardSummary {
  id: string;
  ownerId: string;
  title: string;
  fold: FoldType;
  widthMm: number;
  heightMm: number;
  isPublic: boolean;
  shareSlug: string;
  thumbnailUrl: string | null;
  pageCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CardPageRecord {
  id: string;
  cardId: string;
  position: number;
  role: PageRole;
  content: PageContent;
  updatedAt: string;
}

export interface CardDetail extends CardSummary {
  pages: CardPageRecord[];
}

export interface FoldMeta {
  value: FoldType;
  label: string;
  shortLabel: string;
  description: string;
  defaultPages: PageRole[];
}

export interface SizePreset {
  id: string;
  label: string;
  dimensionsLabel: string;
  widthMm: number;
  heightMm: number;
}
