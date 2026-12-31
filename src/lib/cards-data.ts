import { and, asc, count, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { cards, pages } from "@/db/schema";
import type { CardDetail, CardSummary } from "@/types/card";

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
