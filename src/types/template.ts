import type { FoldType, PageRole, TemplatePageSeed } from "@/types/card";
import type { PageContent } from "@/types/editor";

export type TemplateOrientation = "portrait" | "landscape" | "square";

export type TemplateSort = "popular" | "recent" | "alphabetical" | "featured";

export interface TemplatePage extends TemplatePageSeed {
  id: string;
  position: number;
  role: PageRole;
  content: PageContent;
}

/**
 * Strongly typed template document using Greetty's existing PageContent /
 * CanvasElement / FoldType / PageRole model so templates open directly in the editor.
 */
export interface TemplateDocument {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  tags: string[];
  dimensions: {
    width: number;
    height: number;
    unit: "mm";
  };
  fold: FoldType;
  orientation: TemplateOrientation;
  pages: TemplatePage[];
  thumbnailUrl: string | null;
  metadata: {
    author: string;
    isPremium: boolean;
    isFeatured: boolean;
    isPublished: boolean;
    usageCount: number;
    version: number;
    createdBy: string | null;
    createdAt: string;
    updatedAt: string;
  };
}

export interface TemplateSummary {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  tags: string[];
  fold: FoldType;
  widthMm: number;
  heightMm: number;
  orientation: TemplateOrientation;
  pageCount: number;
  coverPreview: PageContent | null;
  thumbnailUrl: string | null;
  authorName: string;
  isFeatured: boolean;
  isPublished: boolean;
  isPremium: boolean;
  usageCount: number;
  version: number;
  isFavorited?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TemplateQueryFilters {
  search?: string;
  category?: string;
  tag?: string;
  fold?: FoldType;
  orientation?: TemplateOrientation;
  tier?: "all" | "free" | "premium";
  pageCount?: number;
  sort?: TemplateSort;
  page?: number;
  limit?: number;
  includeUnpublished?: boolean;
}

export interface PaginatedTemplates {
  items: TemplateSummary[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface TemplateSeedInput {
  slug: string;
  name: string;
  description: string;
  category: string;
  tags: string[];
  fold: FoldType;
  widthMm: number;
  heightMm: number;
  orientation: TemplateOrientation;
  authorName: string;
  isFeatured: boolean;
  isPublished: boolean;
  isPremium: boolean;
  version: number;
  pages: TemplatePageSeed[];
  thumbnailUrl?: string | null;
}
