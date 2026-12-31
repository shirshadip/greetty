import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getRealtimeEnv } from "@/lib/neon-env";
import { getRealtimeServer, userCardsLiveQuery } from "@/lib/realtime";

const bodySchema = z
  .object({
    userId: z.string().optional(),
  })
  .optional();

/**
 * Seals an owner-scoped live query for the authenticated user's cards.
 * Returns a short-lived capability token and the branch Realtime WebSocket URL.
 */
export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let parsedBody: { userId?: string } | undefined;
  const text = await req.text();
  if (text.trim()) {
    try {
      const result = bodySchema.safeParse(JSON.parse(text));
      if (!result.success) {
        return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
      }
      parsedBody = result.data;
    } catch {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }
  }

  // Refuse renewals from a stale tab signed in as a different user.
  if (parsedBody?.userId && parsedBody.userId !== userId) {
    return NextResponse.json({ error: "Session user mismatch" }, { status: 401 });
  }

  try {
    const sealedQuery = await getRealtimeServer().seal({
      query: userCardsLiveQuery(userId),
    });
    const { url } = getRealtimeEnv();

    return NextResponse.json(
      { sealedQuery, realtimeUrl: url },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    console.error("[POST /api/cards/live]", err);
    return NextResponse.json(
      { error: "Failed to seal live query" },
      { status: 500 },
    );
  }
}
