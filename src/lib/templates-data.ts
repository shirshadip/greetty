import "server-only";
import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  inArray,
  ne,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { getDb } from "@/db";
import { templateFavorites, templates } from "@/db/schema";
import type {
  PaginatedTemplates,
  TemplateDocument,
  TemplateOrientation,
  TemplateQueryFilters,
  TemplateSummary,
} from "@/types/template";

type TemplateRow = typeof templates.$inferSelect;

function mapRowToSummary(
  row: TemplateRow,
  favoritedIds?: ReadonlySet<string>,
): TemplateSummary {
  const firstCover =
    row.pages.find((p) => p.role === "front_cover") ?? row.pages[0] ?? null;

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    category: row.category,
    tags: row.tags,
    fold: row.fold,
    widthMm: row.widthMm,
    heightMm: row.heightMm,
    orientation: row.orientation as TemplateOrientation,
    pageCount: row.pages.length,
    coverPreview: firstCover?.content ?? null,
    thumbnailUrl: row.thumbnailUrl,
    authorName: row.authorName,
    isFeatured: row.isFeatured,
    isPublished: row.isPublished,
    isPremium: row.isPremium,
    usageCount: row.usageCount,
    version: row.version,
    isFavorited: favoritedIds ? favoritedIds.has(row.id) : false,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function mapRowToDocument(row: TemplateRow): TemplateDocument {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    category: row.category,
    tags: row.tags,
    dimensions: {
      width: row.widthMm,
      height: row.heightMm,
      unit: "mm",
    },
    fold: row.fold,
    orientation: row.orientation as TemplateOrientation,
    pages: [...row.pages]
      .sort((a, b) => a.position - b.position)
      .map((p, index) => ({
        id: `${row.id}-page-${index}`,
        position: index,
        role: p.role,
        content: p.content,
      })),
    thumbnailUrl: row.thumbnailUrl,
    metadata: {
      author: row.authorName,
      isPremium: row.isPremium,
      isFeatured: row.isFeatured,
      isPublished: row.isPublished,
      usageCount: row.usageCount,
      version: row.version,
      createdBy: row.createdBy,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    },
  };
}

async function getFavoriteIdSet(
  userId: string | null | undefined,
  templateIds: string[],
): Promise<Set<string>> {
  if (!userId || templateIds.length === 0) return new Set();
  const db = getDb();
  const rows = await db
    .select({ templateId: templateFavorites.templateId })
    .from(templateFavorites)
    .where(
      and(
        eq(templateFavorites.userId, userId),
        inArray(templateFavorites.templateId, templateIds),
      ),
    );
  return new Set(rows.map((r) => r.templateId));
}

/**
 * Server-side paginated query over templates with full search, filtering,
 * and sorting executed directly in Postgres.
 */
export async function listTemplates(
  filters: TemplateQueryFilters = {},
  userId?: string | null,
): Promise<PaginatedTemplates> {
  const db = getDb();
  const page = Math.max(1, filters.page ?? 1);
  const limit = Math.min(48, Math.max(1, filters.limit ?? 12));
  const offset = (page - 1) * limit;

  const conditions: SQL[] = [];

  if (!filters.includeUnpublished) {
    conditions.push(eq(templates.isPublished, true));
  }

  if (filters.category && filters.category !== "all") {
    conditions.push(eq(templates.category, filters.category));
  }

  if (filters.fold) {
    conditions.push(eq(templates.fold, filters.fold));
  }

  if (filters.orientation) {
    conditions.push(eq(templates.orientation, filters.orientation));
  }

  if (filters.tier === "free") {
    conditions.push(eq(templates.isPremium, false));
  } else if (filters.tier === "premium") {
    conditions.push(eq(templates.isPremium, true));
  }

  if (filters.tag) {
    conditions.push(sql`${templates.tags} @> ARRAY[${filters.tag}]::text[]`);
  }

  if (filters.pageCount) {
    conditions.push(
      sql`jsonb_array_length(${templates.pages}) = ${filters.pageCount}`,
    );
  }

  const search = filters.search?.trim();
  if (search) {
    const pattern = `%${search}%`;
    const searchCond = or(
      ilike(templates.name, pattern),
      ilike(templates.description, pattern),
      ilike(templates.category, pattern),
      sql`array_to_string(${templates.tags}, ' ') ILIKE ${pattern}`,
    );
    if (searchCond) conditions.push(searchCond);
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const orderByClause = (() => {
    switch (filters.sort) {
      case "popular":
        return [desc(templates.usageCount), desc(templates.isFeatured), asc(templates.name)];
      case "recent":
        return [desc(templates.createdAt), asc(templates.name)];
      case "alphabetical":
        return [asc(templates.name)];
      case "featured":
      default:
        return [desc(templates.isFeatured), desc(templates.usageCount), desc(templates.updatedAt)];
    }
  })();

  const [countRows, rows] = await Promise.all([
    db.select({ total: count() }).from(templates).where(whereClause),
    db
      .select()
      .from(templates)
      .where(whereClause)
      .orderBy(...orderByClause)
      .limit(limit)
      .offset(offset),
  ]);

  const total = Number(countRows[0]?.total ?? 0);
  const favSet = await getFavoriteIdSet(
    userId,
    rows.map((r) => r.id),
  );

  return {
    items: rows.map((row) => mapRowToSummary(row, favSet)),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getFeaturedTemplates(
  limit = 6,
  userId?: string | null,
): Promise<TemplateSummary[]> {
  const db = getDb();
  const rows = await db
    .select()
    .from(templates)
    .where(and(eq(templates.isPublished, true), eq(templates.isFeatured, true)))
    .orderBy(desc(templates.usageCount), desc(templates.updatedAt))
    .limit(limit);

  const favSet = await getFavoriteIdSet(
    userId,
    rows.map((r) => r.id),
  );
  return rows.map((row) => mapRowToSummary(row, favSet));
}

export async function getTemplateById(
  id: string,
  options: { includeUnpublished?: boolean } = {},
): Promise<TemplateDocument | null> {
  const db = getDb();
  const conditions: SQL[] = [eq(templates.id, id)];
  if (!options.includeUnpublished) {
    conditions.push(eq(templates.isPublished, true));
  }

  const [row] = await db
    .select()
    .from(templates)
    .where(and(...conditions))
    .limit(1);

  return row ? mapRowToDocument(row) : null;
}

export async function getTemplateBySlug(
  slug: string,
  options: { includeUnpublished?: boolean } = {},
): Promise<TemplateDocument | null> {
  const db = getDb();
  const conditions: SQL[] = [eq(templates.slug, slug)];
  if (!options.includeUnpublished) {
    conditions.push(eq(templates.isPublished, true));
  }

  const [row] = await db
    .select()
    .from(templates)
    .where(and(...conditions))
    .limit(1);

  return row ? mapRowToDocument(row) : null;
}

export async function getRelatedTemplates(
  templateId: string,
  category: string,
  limit = 4,
  userId?: string | null,
): Promise<TemplateSummary[]> {
  const db = getDb();
  const rows = await db
    .select()
    .from(templates)
    .where(
      and(
        eq(templates.isPublished, true),
        eq(templates.category, category),
        ne(templates.id, templateId),
      ),
    )
    .orderBy(desc(templates.usageCount), desc(templates.updatedAt))
    .limit(limit);

  const favSet = await getFavoriteIdSet(
    userId,
    rows.map((r) => r.id),
  );
  return rows.map((row) => mapRowToSummary(row, favSet));
}

export async function getCategoryCounts(): Promise<Record<string, number>> {
  const db = getDb();
  const rows = await db
    .select({ category: templates.category, total: count() })
    .from(templates)
    .where(eq(templates.isPublished, true))
    .groupBy(templates.category);

  return Object.fromEntries(rows.map((r) => [r.category, Number(r.total)]));
}

export async function getPopularTemplates(
  limit = 4,
  userId?: string | null,
): Promise<TemplateSummary[]> {
  const db = getDb();
  const rows = await db
    .select()
    .from(templates)
    .where(eq(templates.isPublished, true))
    .orderBy(desc(templates.usageCount), desc(templates.isFeatured), asc(templates.name))
    .limit(limit);

  const favSet = await getFavoriteIdSet(
    userId,
    rows.map((r) => r.id),
  );
  return rows.map((row) => mapRowToSummary(row, favSet));
}

export async function getRecentTemplates(
  limit = 4,
  userId?: string | null,
): Promise<TemplateSummary[]> {
  const db = getDb();
  const rows = await db
    .select()
    .from(templates)
    .where(eq(templates.isPublished, true))
    .orderBy(desc(templates.createdAt), asc(templates.name))
    .limit(limit);

  const favSet = await getFavoriteIdSet(
    userId,
    rows.map((r) => r.id),
  );
  return rows.map((row) => mapRowToSummary(row, favSet));
}

export async function isTemplateFavoritedByUser(
  templateId: string,
  userId: string | null | undefined,
): Promise<boolean> {
  if (!userId) return false;
  const db = getDb();
  const [row] = await db
    .select({ templateId: templateFavorites.templateId })
    .from(templateFavorites)
    .where(
      and(
        eq(templateFavorites.templateId, templateId),
        eq(templateFavorites.userId, userId),
      ),
    )
    .limit(1);
  return Boolean(row);
}

export async function listFavoriteTemplates(
  userId: string,
  search?: string,
): Promise<TemplateSummary[]> {
  const db = getDb();
  const conditions: SQL[] = [
    eq(templateFavorites.userId, userId),
    eq(templates.isPublished, true),
  ];

  const q = search?.trim();
  if (q) {
    const pattern = `%${q}%`;
    const searchCond = or(
      ilike(templates.name, pattern),
      ilike(templates.description, pattern),
      ilike(templates.category, pattern),
      sql`array_to_string(${templates.tags}, ' ') ILIKE ${pattern}`,
    );
    if (searchCond) conditions.push(searchCond);
  }

  const rows = await db
    .select({ template: templates })
    .from(templateFavorites)
    .innerJoin(templates, eq(templates.id, templateFavorites.templateId))
    .where(and(...conditions))
    .orderBy(desc(templateFavorites.createdAt));

  const favSet = new Set(rows.map((r) => r.template.id));
  return rows.map((r) => mapRowToSummary(r.template, favSet));
}
