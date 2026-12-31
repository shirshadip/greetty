import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { getDb, isDatabaseConfigured } from "@/db";
import { assets } from "@/db/schema";
import { ensureUserSynced } from "@/lib/auth";
import {
  ALLOWED_UPLOAD_MIME_TYPES,
  MAX_UPLOAD_BYTES,
  buildUserUploadKey,
  getUploadsStorage,
} from "@/lib/storage";

export async function POST(req: Request) {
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

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json(
      { error: "Expected multipart/form-data upload" },
      { status: 400 },
    );
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json(
      { error: "Missing 'file' field" },
      { status: 400 },
    );
  }

  const meta = ALLOWED_UPLOAD_MIME_TYPES.get(file.type);
  if (!meta) {
    return NextResponse.json(
      { error: `Unsupported file type: ${file.type || "unknown"}` },
      { status: 400 },
    );
  }

  if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      {
        error: `File size must be between 1 byte and ${MAX_UPLOAD_BYTES / (1024 * 1024)} MB`,
      },
      { status: 400 },
    );
  }

  try {
    await ensureUserSynced(userId);

    const key = buildUserUploadKey(userId, meta.ext);
    const bytes = new Uint8Array(await file.arrayBuffer());
    const storage = getUploadsStorage();

    await storage.upload(key, bytes, { contentType: file.type });

    const db = getDb();
    const [asset] = await db
      .insert(assets)
      .values({
        ownerId: userId,
        kind: meta.kind,
        // Store the object key in Postgres, presign short-lived URLs on read.
        url: key,
      })
      .returning();

    const downloadUrl = await storage.url(key, { expiresIn: 3600 });

    return NextResponse.json(
      {
        asset: {
          ...asset,
          createdAt: asset.createdAt.toISOString(),
        },
        url: downloadUrl,
      },
      { status: 201 },
    );
  } catch (err) {
    console.error("[POST /api/uploads]", err);
    return NextResponse.json(
      { error: "Failed to upload file" },
      { status: 500 },
    );
  }
}
