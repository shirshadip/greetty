import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/db";
import { isAdminUserId } from "@/lib/admin";
import { getTemplateById, getTemplateBySlug } from "@/lib/templates-data";
import { cardIdSchema } from "@/lib/validations";

type RouteContext = {
  params: Promise<{ templateId: string }>;
};

export async function GET(_req: Request, context: RouteContext) {
  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "DATABASE_URL is not configured" },
      { status: 503 },
    );
  }

  const { templateId } = await context.params;
  const { userId } = await auth();
  const includeUnpublished = isAdminUserId(userId);

  try {
    const isUuid = cardIdSchema.safeParse(templateId).success;
    const template = isUuid
      ? await getTemplateById(templateId, { includeUnpublished })
      : await getTemplateBySlug(templateId, { includeUnpublished });

    if (!template) {
      return NextResponse.json({ error: "Template not found" }, { status: 404 });
    }
    return NextResponse.json({ template });
  } catch (err) {
    console.error("[GET /api/templates/[templateId]]", err);
    return NextResponse.json(
      { error: "Failed to load template" },
      { status: 500 },
    );
  }
}
