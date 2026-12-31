"use server";

import { auth } from "@clerk/nextjs/server";
import { and, asc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb, isDatabaseConfigured } from "@/db";
import { cards, pages } from "@/db/schema";
import { ensureUserSynced } from "@/lib/auth";
import { buildDefaultPagesForFold } from "@/lib/cards";
import {
  cardIdSchema,
  createCardSchema,
  updateCardSchema,
  type CreateCardInput,
  type UpdateCardInput,
} from "@/lib/validations";

export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string };

function mapCardRowToSummary(
  row: typeof cards.$inferSelect,
  pageCount: number,
) {
  return {
    id: row.id,
    ownerId: row.ownerId,
    title: row.title,
    fold: row.fold,
    widthMm: row.widthMm,
    heightMm: row.heightMm,
    isPublic: row.isPublic,
    shareSlug: row.shareSlug,
    thumbnailUrl: row.thumbnailUrl,
    pageCount,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function createCardAction(
  rawInput: CreateCardInput,
): Promise<ActionResult<ReturnType<typeof mapCardRowToSummary>>> {
  try {
    const { userId } = await auth();
    if (!userId) return { ok: false, error: "Please sign in to create a card." };

    if (!isDatabaseConfigured()) {
      return {
        ok: false,
        error: "Database is not configured yet. Add DATABASE_URL to .env.local.",
      };
    }

    const parsed = createCardSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid card details.",
      };
    }

    await ensureUserSynced(userId);

    const db = getDb();
    const { title, fold, widthMm, heightMm } = parsed.data;
    const defaultPages = buildDefaultPagesForFold(fold);

    const [createdCard] = await db
      .insert(cards)
      .values({
        ownerId: userId,
        title,
        fold,
        widthMm,
        heightMm,
        isPublic: false,
      })
      .returning();

    try {
      await db.insert(pages).values(
        defaultPages.map((p) => ({
          cardId: createdCard.id,
          position: p.position,
          role: p.role,
          content: p.content,
        })),
      );
    } catch (pageErr) {
      // Clean up orphan card if inserting default pages fails
      await db.delete(cards).where(eq(cards.id, createdCard.id));
      throw pageErr;
    }

    revalidatePath("/dashboard");
    return {
      ok: true,
      data: mapCardRowToSummary(createdCard, defaultPages.length),
    };
  } catch (err) {
    console.error("[createCardAction]", err);
    return { ok: false, error: "Could not create card. Please try again." };
  }
}

export async function renameCardAction(
  cardId: string,
  title: string,
): Promise<ActionResult<{ id: string; title: string; updatedAt: string }>> {
  return updateCardAction(cardId, { title });
}

export async function updateCardAction(
  cardId: string,
  rawInput: UpdateCardInput,
): Promise<ActionResult<{ id: string; title: string; updatedAt: string }>> {
  try {
    const { userId } = await auth();
    if (!userId) return { ok: false, error: "Unauthorized." };

    if (!isDatabaseConfigured()) {
      return { ok: false, error: "Database is not configured yet." };
    }

    const parsedId = cardIdSchema.safeParse(cardId);
    if (!parsedId.success) {
      return { ok: false, error: "Invalid card ID." };
    }

    const parsedInput = updateCardSchema.safeParse(rawInput);
    if (!parsedInput.success) {
      return {
        ok: false,
        error: parsedInput.error.issues[0]?.message ?? "Invalid card update.",
      };
    }

    const db = getDb();
    const [updated] = await db
      .update(cards)
      .set(parsedInput.data)
      .where(and(eq(cards.id, parsedId.data), eq(cards.ownerId, userId)))
      .returning({
        id: cards.id,
        title: cards.title,
        updatedAt: cards.updatedAt,
      });

    if (!updated) {
      return { ok: false, error: "Card not found or you do not have access." };
    }

    revalidatePath("/dashboard");
    revalidatePath(`/editor/${updated.id}`);
    return {
      ok: true,
      data: {
        id: updated.id,
        title: updated.title,
        updatedAt: updated.updatedAt.toISOString(),
      },
    };
  } catch (err) {
    console.error("[updateCardAction]", err);
    return { ok: false, error: "Could not update card. Please try again." };
  }
}

export async function duplicateCardAction(
  cardId: string,
): Promise<ActionResult<ReturnType<typeof mapCardRowToSummary>>> {
  try {
    const { userId } = await auth();
    if (!userId) return { ok: false, error: "Unauthorized." };

    if (!isDatabaseConfigured()) {
      return { ok: false, error: "Database is not configured yet." };
    }

    const parsedId = cardIdSchema.safeParse(cardId);
    if (!parsedId.success) {
      return { ok: false, error: "Invalid card ID." };
    }

    const db = getDb();
    const [source] = await db
      .select()
      .from(cards)
      .where(and(eq(cards.id, parsedId.data), eq(cards.ownerId, userId)))
      .limit(1);

    if (!source) {
      return { ok: false, error: "Card not found or you do not have access." };
    }

    const sourcePages = await db
      .select()
      .from(pages)
      .where(eq(pages.cardId, source.id))
      .orderBy(asc(pages.position));

    const baseTitle = source.title.slice(0, 113);
    const copyTitle = `${baseTitle} (Copy)`;

    const [cloned] = await db
      .insert(cards)
      .values({
        ownerId: userId,
        title: copyTitle,
        fold: source.fold,
        widthMm: source.widthMm,
        heightMm: source.heightMm,
        isPublic: false, // Duplicates are always private by default
        thumbnailUrl: source.thumbnailUrl,
      })
      .returning();

    if (sourcePages.length > 0) {
      try {
        await db.insert(pages).values(
          sourcePages.map((p) => ({
            cardId: cloned.id,
            position: p.position,
            role: p.role,
            content: p.content,
          })),
        );
      } catch (pageErr) {
        await db.delete(cards).where(eq(cards.id, cloned.id));
        throw pageErr;
      }
    }

    revalidatePath("/dashboard");
    return {
      ok: true,
      data: mapCardRowToSummary(cloned, sourcePages.length),
    };
  } catch (err) {
    console.error("[duplicateCardAction]", err);
    return { ok: false, error: "Could not duplicate card. Please try again." };
  }
}

export async function deleteCardAction(
  cardId: string,
): Promise<ActionResult<{ id: string }>> {
  try {
    const { userId } = await auth();
    if (!userId) return { ok: false, error: "Unauthorized." };

    if (!isDatabaseConfigured()) {
      return { ok: false, error: "Database is not configured yet." };
    }

    const parsedId = cardIdSchema.safeParse(cardId);
    if (!parsedId.success) {
      return { ok: false, error: "Invalid card ID." };
    }

    const db = getDb();
    const [deleted] = await db
      .delete(cards)
      .where(and(eq(cards.id, parsedId.data), eq(cards.ownerId, userId)))
      .returning({ id: cards.id });

    if (!deleted) {
      return { ok: false, error: "Card not found or you do not have access." };
    }

    revalidatePath("/dashboard");
    return { ok: true, data: { id: deleted.id } };
  } catch (err) {
    console.error("[deleteCardAction]", err);
    return { ok: false, error: "Could not delete card. Please try again." };
  }
}
