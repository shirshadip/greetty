import { NextResponse } from "next/server";
import { customizeTemplateAction } from "@/actions/templates";

type RouteContext = {
  params: Promise<{ templateId: string }>;
};

export async function POST(_req: Request, context: RouteContext) {
  const { templateId } = await context.params;
  const result = await customizeTemplateAction(templateId);

  if (!result.ok) {
    const status = result.unauthenticated
      ? 401
      : result.error.includes("not found")
        ? 404
        : 400;
    return NextResponse.json({ error: result.error }, { status });
  }

  return NextResponse.json(result.data, { status: 201 });
}
