import { auth } from "@clerk/nextjs/server";
import { and, eq, isNull, or } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb, isDatabaseConfigured } from "@/db";
import { assets } from "@/db/schema";
import { getUploadsStorage } from "@/lib/storage";
import { cardIdSchema } from "@/lib/validations";

type RouteContext = {
  params: Promise<{ assetId: string }>;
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

  const { assetId } = await context.params;
  const parsedId = cardIdSchema.safeParse(assetId);
  if (!parsedId.success) {
    return NextResponse.json({ error: "Invalid asset ID" }, { status: 400 });
  }

  try {
    const db = getDb();
    const [asset] = await db
      .select()
      .from(assets)
      .where(
        and(
          eq(assets.id, parsedId.data),
          or(eq(assets.ownerId, userId), isNull(assets.ownerId)),
        ),
      )
      .limit(1);

    if (!asset) {
      return NextResponse.json({ error: "Asset not found" }, { status: 404 });
    }

    const signedUrl = await getUploadsStorage().url(asset.url, {
      expiresIn: 3600,
    });

    return NextResponse.json({
      asset: {
        ...asset,
        createdAt: asset.createdAt.toISOString(),
      },
      url: signedUrl,
    });
  } catch (err) {
    console.error("[GET /api/uploads/[assetId]]", err);
    return NextResponse.json(
      { error: "Failed to resolve asset URL" },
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

  const { assetId } = await context.params;
  const parsedId = cardIdSchema.safeParse(assetId);
  if (!parsedId.success) {
    return NextResponse.json({ error: "Invalid asset ID" }, { status: 400 });
  }

  try {
    const db = getDb();
    const [deleted] = await db
      .delete(assets)
      .where(and(eq(assets.id, parsedId.data), eq(assets.ownerId, userId)))
      .returning();

    if (!deleted) {
      return NextResponse.json({ error: "Asset not found" }, { status: 404 });
    }

    await getUploadsStorage().delete(deleted.url);

    return NextResponse.json({ deletedId: deleted.id });
  } catch (err) {
    console.error("[DELETE /api/uploads/[assetId]]", err);
    return NextResponse.json(
      { error: "Failed to delete asset" },
      { status: 500 },
    );
  }
}
