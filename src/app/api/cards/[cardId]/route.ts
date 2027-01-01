import { auth } from "@clerk/nextjs/server";
import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb, isDatabaseConfigured } from "@/db";
import { cards } from "@/db/schema";
import { getOwnedCardDetail } from "@/lib/cards-data";
import { cardIdSchema, updateCardSchema } from "@/lib/validations";

type RouteContext = {
  params: Promise<{ cardId: string }>;
};

export async function GET(_req: Request, context: RouteContext) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "DATABASE_URL is not configured" },
      { status: 503 },
    );
  }

  const { cardId } = await context.params;
  const parsedId = cardIdSchema.safeParse(cardId);
  if (!parsedId.success) {
    return NextResponse.json({ error: "Invalid card ID" }, { status: 400 });
  }

  try {
    const card = await getOwnedCardDetail(userId, parsedId.data);
    if (!card) {
      return NextResponse.json({ error: "Card not found" }, { status: 404 });
    }
    return NextResponse.json({ card });
  } catch (err) {
    console.error("[GET /api/cards/[cardId]]", err);
    return NextResponse.json(
      { error: "Failed to fetch card" },
      { status: 500 },
    );
  }
}

export async function PATCH(req: Request, context: RouteContext) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "DATABASE_URL is not configured" },
      { status: 503 },
    );
  }

  const { cardId } = await context.params;
  const parsedId = cardIdSchema.safeParse(cardId);
  if (!parsedId.success) {
    return NextResponse.json({ error: "Invalid card ID" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsedInput = updateCardSchema.safeParse(body);
  if (!parsedInput.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        issues: parsedInput.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  try {
    const db = getDb();
    const { regenerateShareSlug, ...fields } = parsedInput.data;
    const updatePayload: Partial<typeof cards.$inferInsert> = { ...fields };
    if (regenerateShareSlug) {
      updatePayload.shareSlug = crypto.randomUUID().replace(/-/g, "");
    }

    const [updated] = await db
      .update(cards)
      .set(updatePayload)
      .where(and(eq(cards.id, parsedId.data), eq(cards.ownerId, userId)))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Card not found" }, { status: 404 });
    }

    return NextResponse.json({
      card: {
        ...updated,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      },
    });
  } catch (err) {
    console.error("[PATCH /api/cards/[cardId]]", err);
    return NextResponse.json(
      { error: "Failed to update card" },
      { status: 500 },
    );
  }
}

export async function DELETE(_req: Request, context: RouteContext) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "DATABASE_URL is not configured" },
      { status: 503 },
    );
  }

  const { cardId } = await context.params;
  const parsedId = cardIdSchema.safeParse(cardId);
  if (!parsedId.success) {
    return NextResponse.json({ error: "Invalid card ID" }, { status: 400 });
  }

  try {
    const db = getDb();
    const [deleted] = await db
      .delete(cards)
      .where(and(eq(cards.id, parsedId.data), eq(cards.ownerId, userId)))
      .returning({ id: cards.id });

    if (!deleted) {
      return NextResponse.json({ error: "Card not found" }, { status: 404 });
    }

    return NextResponse.json({ deletedId: deleted.id });
  } catch (err) {
    console.error("[DELETE /api/cards/[cardId]]", err);
    return NextResponse.json(
      { error: "Failed to delete card" },
      { status: 500 },
    );
  }
}
