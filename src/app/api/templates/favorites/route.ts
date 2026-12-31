import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import { toggleTemplateFavoriteAction } from "@/actions/templates";
import { isDatabaseConfigured } from "@/db";
import { listFavoriteTemplates } from "@/lib/templates-data";

export async function GET(req: Request) {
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

  const search = new URL(req.url).searchParams.get("search") ?? undefined;
  try {
    const items = await listFavoriteTemplates(userId, search);
    return NextResponse.json({ items });
  } catch (err) {
    console.error("[GET /api/templates/favorites]", err);
    return NextResponse.json(
      { error: "Failed to load favourites" },
      { status: 500 },
    );
  }
}

const toggleSchema = z.object({
  templateId: z.string().uuid(),
});

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = toggleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid template ID" }, { status: 400 });
  }

  const result = await toggleTemplateFavoriteAction(parsed.data.templateId);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error },
      { status: result.unauthenticated ? 401 : 400 },
    );
  }
  return NextResponse.json(result.data);
}
