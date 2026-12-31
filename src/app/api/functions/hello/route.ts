import { NextResponse, connection } from "next/server";
import { invokeHelloFunction } from "@/lib/functions";
import { getNeonBranchInfo } from "@/lib/neon-env";

export async function GET() {
  await connection();
  try {
    const result = await invokeHelloFunction();
    const branch = getNeonBranchInfo();
    return NextResponse.json(
      {
        ok: result.ok,
        status: result.status,
        message: result.body,
        url: result.url,
        branch: branch.branch,
        branchId: branch.branchId,
      },
      { status: result.ok ? 200 : 502 },
    );
  } catch (err) {
    console.error("[GET /api/functions/hello]", err);
    return NextResponse.json(
      { error: "Failed to call Neon Function 'hello'" },
      { status: 502 },
    );
  }
}
