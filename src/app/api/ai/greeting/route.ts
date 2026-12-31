import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import { generateGreetingText } from "@/lib/ai";

const requestSchema = z.object({
  occasion: z.string().trim().min(1).max(80),
  tone: z.string().trim().min(1).max(40).default("warm"),
  recipient: z.string().trim().max(60).optional(),
  modelId: z.string().trim().max(120).optional(),
});

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 },
    );
  }

  try {
    const result = await generateGreetingText(parsed.data);
    if (!result.ok) {
      return NextResponse.json(
        {
          error: result.error,
          unavailableReason: result.unavailableReason,
          recoveryUrl: result.recoveryUrl,
        },
        { status: result.status },
      );
    }

    return NextResponse.json({
      model: result.model,
      message: result.message,
    });
  } catch (err) {
    console.error("[POST /api/ai/greeting]", err);
    return NextResponse.json(
      { error: "Failed to generate greeting" },
      { status: 500 },
    );
  }
}
