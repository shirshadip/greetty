import { auth } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb, isDatabaseConfigured } from "@/db";
import { cards, pages } from "@/db/schema";
import { ensureUserSynced } from "@/lib/auth";
import { buildDefaultPagesForFold } from "@/lib/cards";
import { listUserCards } from "@/lib/cards-data";
import { createCardSchema } from "@/lib/validations";

export async function GET() {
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

  try {
    const items = await listUserCards(userId);
    return NextResponse.json({ cards: items });
  } catch (err) {
    console.error("[GET /api/cards]", err);
    return NextResponse.json(
      { error: "Failed to load cards" },
      { status: 500 },
    );
  }
}

export async function POST(req: Request) {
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

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = createCardSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  try {
    await ensureUserSynced(userId);

    const db = getDb();
    const defaultPages = buildDefaultPagesForFold(parsed.data.fold);

    const [createdCard] = await db
      .insert(cards)
      .values({
        ownerId: userId,
        title: parsed.data.title,
        fold: parsed.data.fold,
        widthMm: parsed.data.widthMm,
        heightMm: parsed.data.heightMm,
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
      await db.delete(cards).where(eq(cards.id, createdCard.id));
      throw pageErr;
    }

    return NextResponse.json(
      {
        card: {
          ...createdCard,
          pageCount: defaultPages.length,
          createdAt: createdCard.createdAt.toISOString(),
          updatedAt: createdCard.updatedAt.toISOString(),
        },
      },
      { status: 201 },
    );
  } catch (err) {
    console.error("[POST /api/cards]", err);
    return NextResponse.json(
      { error: "Failed to create card" },
      { status: 500 },
    );
  }
}
