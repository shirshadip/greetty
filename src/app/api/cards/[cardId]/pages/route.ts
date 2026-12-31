import { auth } from "@clerk/nextjs/server";
import { and, eq, inArray } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/db";
import { cards, pages } from "@/db/schema";
import { cardIdSchema, pageRoleSchema } from "@/lib/validations";

const animationSchema = z.object({
  type: z.enum(["none", "fade", "slide-up", "slide-left", "bounce", "float", "zoom"]),
  duration: z.number().min(0).max(20),
  delay: z.number().min(0).max(20),
});

const baseElementSchema = z.object({
  id: z.string().min(1).max(80),
  name: z.string().min(1).max(120),
  x: z.number().finite(),
  y: z.number().finite(),
  rotation: z.number().finite(),
  opacity: z.number().min(0).max(1),
  visible: z.boolean(),
  locked: z.boolean(),
  shadowColor: z.string().max(40).optional(),
  shadowBlur: z.number().min(0).max(200).optional(),
  shadowOffsetX: z.number().finite().optional(),
  shadowOffsetY: z.number().finite().optional(),
  animation: animationSchema.optional(),
});

const canvasElementSchema = z.discriminatedUnion("type", [
  baseElementSchema.extend({
    type: z.literal("shape"),
    shape: z.enum(["rect", "circle", "star", "heart", "polygon", "line"]),
    width: z.number().positive().max(5000),
    height: z.number().positive().max(5000),
    fill: z.string().min(1).max(40),
    stroke: z.string().max(40).optional(),
    strokeWidth: z.number().min(0).max(100).optional(),
    cornerRadius: z.number().min(0).max(500).optional(),
    sides: z.number().int().min(3).max(24).optional(),
    numPoints: z.number().int().min(3).max(24).optional(),
  }),
  baseElementSchema.extend({
    type: z.literal("text"),
    text: z.string().max(4000),
    width: z.number().positive().max(5000),
    fontSize: z.number().min(6).max(300),
    fontFamily: z.string().min(1).max(120),
    fontWeight: z.enum(["400", "500", "600", "700"]),
    fontStyle: z.enum(["normal", "italic"]).optional(),
    fill: z.string().min(1).max(40),
    align: z.enum(["left", "center", "right"]),
    lineHeight: z.number().min(0.5).max(5).optional(),
    letterSpacing: z.number().min(-20).max(100).optional(),
    stroke: z.string().max(40).optional(),
    strokeWidth: z.number().min(0).max(40).optional(),
    curve: z.number().finite().optional(),
  }),
  baseElementSchema.extend({
    type: z.literal("image"),
    src: z.string().min(1).max(7_000_000),
    assetKey: z.string().max(300).optional(),
    width: z.number().positive().max(5000),
    height: z.number().positive().max(5000),
    cornerRadius: z.number().min(0).max(500).optional(),
  }),
]);

const savePagesSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  pages: z
    .array(
      z.object({
        id: z.string().uuid(),
        position: z.number().int().min(0).max(50),
        role: pageRoleSchema,
        content: z.object({
          background: z.string().min(1).max(40),
          backgroundGradient: z
            .object({
              from: z.string().min(1).max(40),
              to: z.string().min(1).max(40),
              angle: z.number().finite(),
            })
            .nullable()
            .optional(),
          elements: z.array(canvasElementSchema).max(300),
        }),
      }),
    )
    .min(1)
    .max(12),
});

type RouteContext = {
  params: Promise<{ cardId: string }>;
};

export async function PUT(req: Request, context: RouteContext) {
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

  const parsed = savePagesSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid page payload" },
      { status: 400 },
    );
  }

  try {
    const db = getDb();
    const [card] = await db
      .select({ id: cards.id })
      .from(cards)
      .where(and(eq(cards.id, parsedId.data), eq(cards.ownerId, userId)))
      .limit(1);

    if (!card) {
      return NextResponse.json({ error: "Card not found" }, { status: 404 });
    }

    const incomingPages = parsed.data.pages;
    const incomingIds = incomingPages.map((p) => p.id);

    // Reject any attempt to supply a page ID that already belongs to another card.
    const conflicting = await db
      .select({ id: pages.id, cardId: pages.cardId })
      .from(pages)
      .where(inArray(pages.id, incomingIds));
    if (conflicting.some((row) => row.cardId !== card.id)) {
      return NextResponse.json(
        { error: "Page ID conflict detected" },
        { status: 409 },
      );
    }

    const nextRows = incomingPages.map((p, index) => ({
      id: p.id,
      cardId: card.id,
      position: index,
      role: p.role,
      content: p.content,
    }));

    // Atomic batch over neon-http so a failed write can never wipe existing pages.
    await db.batch([
      db.delete(pages).where(eq(pages.cardId, card.id)),
      db.insert(pages).values(nextRows),
      db
        .update(cards)
        .set({
          ...(parsed.data.title ? { title: parsed.data.title } : {}),
          updatedAt: new Date(),
        })
        .where(eq(cards.id, card.id)),
    ]);

    return NextResponse.json({ ok: true, savedAt: new Date().toISOString() });
  } catch (err) {
    console.error("[PUT /api/cards/[cardId]/pages]", err);
    return NextResponse.json(
      { error: "Failed to save card pages" },
      { status: 500 },
    );
  }
}
