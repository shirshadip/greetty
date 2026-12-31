import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { listGatewayModels } from "@/lib/ai";

export async function GET() {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await listGatewayModels();
    return NextResponse.json(
      {
        ok: result.ok,
        totalModels: result.models.length,
        enabledCount: result.enabledModels.length,
        enabledModels: result.enabledModels.map((m) => ({
          id: m.id,
          owned_by: m.owned_by,
          features: m.features,
        })),
        unavailableReason: result.unavailableReason,
        recoveryUrl: result.recoveryUrl,
      },
      { status: result.ok ? 200 : result.status },
    );
  } catch (err) {
    console.error("[GET /api/ai/models]", err);
    return NextResponse.json(
      { error: "Failed to query Neon AI Gateway" },
      { status: 500 },
    );
  }
}
