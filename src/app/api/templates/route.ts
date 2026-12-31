import { auth } from "@clerk/nextjs/server";
import { NextResponse, connection } from "next/server";
import { isDatabaseConfigured } from "@/db";
import { templateFilterQuerySchema } from "@/lib/template-validation";
import { listTemplates } from "@/lib/templates-data";

export async function GET(req: Request) {
  await connection();
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "DATABASE_URL is not configured" },
      { status: 503 },
    );
  }

  const url = new URL(req.url);
  const rawParams = Object.fromEntries(url.searchParams.entries());
  const parsed = templateFilterQuerySchema.safeParse(rawParams);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid query parameters" },
      { status: 400 },
    );
  }

  try {
    const { userId } = await auth();
    const result = await listTemplates(parsed.data, userId);
    return NextResponse.json(result);
  } catch (err) {
    console.error("[GET /api/templates]", err);
    return NextResponse.json(
      { error: "Failed to load templates" },
      { status: 500 },
    );
  }
}
