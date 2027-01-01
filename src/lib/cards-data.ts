import { and, asc, count, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { cards, pages, users } from "@/db/schema";
import { getUploadsStorage } from "@/lib/storage";
import type { CardDetail, CardSummary, PublicCardDetail } from "@/types/card";
import type { PageContent } from "@/types/editor";

/**
 * Lists all cards owned by `userId`, ordered by most recently updated,
 * including each card's page count. Strictly scoped to `ownerId = userId`.
 */
export async function listUserCards(userId: string): Promise<CardSummary[]> {
  const db = getDb();

  const rows = await db
    .select({
      id: cards.id,
      ownerId: cards.ownerId,
      title: cards.title,
      fold: cards.fold,
      widthMm: cards.widthMm,
      heightMm: cards.heightMm,
      isPublic: cards.isPublic,
      shareSlug: cards.shareSlug,
      thumbnailUrl: cards.thumbnailUrl,
      createdAt: cards.createdAt,
      updatedAt: cards.updatedAt,
      pageCount: count(pages.id),
    })
    .from(cards)
    .leftJoin(pages, eq(pages.cardId, cards.id))
    .where(eq(cards.ownerId, userId))
    .groupBy(cards.id)
    .orderBy(desc(cards.updatedAt));

  return rows.map((row) => ({
    id: row.id,
    ownerId: row.ownerId,
    title: row.title,
    fold: row.fold,
    widthMm: row.widthMm,
    heightMm: row.heightMm,
    isPublic: row.isPublic,
    shareSlug: row.shareSlug,
    thumbnailUrl: row.thumbnailUrl,
    pageCount: Number(row.pageCount),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  }));
}

/**
 * Fetches a single card and its ordered pages strictly for its owner.
 * Returns null if the card does not exist OR belongs to another user.
 */
export async function getOwnedCardDetail(
  userId: string,
  cardId: string,
): Promise<CardDetail | null> {
  const db = getDb();

  const [card] = await db
    .select()
    .from(cards)
    .where(and(eq(cards.id, cardId), eq(cards.ownerId, userId)))
    .limit(1);

  if (!card) return null;

  const cardPages = await db
    .select()
    .from(pages)
    .where(eq(pages.cardId, card.id))
    .orderBy(asc(pages.position));

  return {
    id: card.id,
    ownerId: card.ownerId,
    title: card.title,
    fold: card.fold,
    widthMm: card.widthMm,
    heightMm: card.heightMm,
    isPublic: card.isPublic,
    shareSlug: card.shareSlug,
    thumbnailUrl: card.thumbnailUrl,
    pageCount: cardPages.length,
    createdAt: card.createdAt.toISOString(),
    updatedAt: card.updatedAt.toISOString(),
    pages: cardPages.map((page) => ({
      id: page.id,
      cardId: page.cardId,
      position: page.position,
      role: page.role,
      content: page.content,
      updatedAt: page.updatedAt.toISOString(),
    })),
  };
}

/**
 * Re-signs owner-scoped Neon Object Storage keys embedded in public card image
 * elements so viewers don't hit expired presigned URLs.
 */
async function refreshPublicImageUrls(
  ownerId: string,
  content: PageContent,
  cache: Map<string, string>,
): Promise<PageContent> {
  const safeOwnerPrefix = `uploads/${ownerId.replace(/[^a-zA-Z0-9_-]/g, "")}/`;
  const elements = content.elements ?? [];
  const hasOwnedKeys = elements.some(
    (el) => el.type === "image" && el.assetKey?.startsWith(safeOwnerPrefix),
  );
  if (!hasOwnedKeys) return content;

  let storage: ReturnType<typeof getUploadsStorage>;
  try {
    storage = getUploadsStorage();
  } catch {
    return content;
  }

  const nextElements = await Promise.all(
    elements.map(async (el) => {
      if (el.type !== "image" || !el.assetKey?.startsWith(safeOwnerPrefix)) {
        return el;
      }
      const key = el.assetKey;
      const cached = cache.get(key);
      if (cached) return { ...el, src: cached };
      try {
        const signed = await storage.url(key, { expiresIn: 3600 });
        cache.set(key, signed);
        return { ...el, src: signed };
      } catch {
        return el;
      }
    }),
  );

  return { ...content, elements: nextElements };
}

/**
 * Fetches a publicly shared card strictly when `is_public = true`.
 * Returns null if the slug does not exist or public sharing is turned off.
 * Never exposes `ownerId` or email addresses.
 */
export async function getPublicCardBySlug(
  shareSlug: string,
): Promise<PublicCardDetail | null> {
  const db = getDb();

  const [row] = await db
    .select({
      id: cards.id,
      ownerId: cards.ownerId,
      title: cards.title,
      fold: cards.fold,
      widthMm: cards.widthMm,
      heightMm: cards.heightMm,
      shareSlug: cards.shareSlug,
      updatedAt: cards.updatedAt,
      creatorUsername: users.username,
      creatorDisplayName: users.displayName,
      creatorAvatarUrl: users.avatarUrl,
    })
    .from(cards)
    .innerJoin(users, eq(users.id, cards.ownerId))
    .where(and(eq(cards.shareSlug, shareSlug), eq(cards.isPublic, true)))
    .limit(1);

  if (!row) return null;

  const cardPages = await db
    .select()
    .from(pages)
    .where(eq(pages.cardId, row.id))
    .orderBy(asc(pages.position));

  const signedCache = new Map<string, string>();
  const resolvedPages = await Promise.all(
    cardPages.map(async (page) => ({
      id: page.id,
      cardId: page.cardId,
      position: page.position,
      role: page.role,
      content: await refreshPublicImageUrls(row.ownerId, page.content, signedCache),
      updatedAt: page.updatedAt.toISOString(),
    })),
  );

  return {
    id: row.id,
    title: row.title,
    fold: row.fold,
    widthMm: row.widthMm,
    heightMm: row.heightMm,
    shareSlug: row.shareSlug,
    updatedAt: row.updatedAt.toISOString(),
    creator: {
      username: row.creatorUsername,
      displayName: row.creatorDisplayName,
      avatarUrl: row.creatorAvatarUrl,
    },
    pages: resolvedPages,
  };
}
