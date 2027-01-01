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

export interface PublicCardCreator {
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
}

/** Public viewer payload returned by /c/[shareSlug] — excludes ownerId & email. */
export interface PublicCardDetail {
  id: string;
  title: string;
  fold: FoldType;
  widthMm: number;
  heightMm: number;
  shareSlug: string;
  updatedAt: string;
  creator: PublicCardCreator;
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
