import { NextResponse } from "next/server";
import { getUploadsStorage } from "@/lib/storage";

const SAFE_SEGMENT = /^[a-zA-Z0-9._-]+$/;

const MIME_BY_EXT: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
};

/**
 * Public cached reader strictly scoped to the `templates/` prefix in Neon
 * Object Storage. Never serves private user `uploads/` objects.
 */
export async function GET(
  _req: Request,
  context: { params: Promise<{ key: string[] }> },
) {
  const { key } = await context.params;
  if (!key || key.length !== 2 || !key.every((seg) => SAFE_SEGMENT.test(seg))) {
    return NextResponse.json({ error: "Invalid thumbnail key" }, { status: 400 });
  }

  const [templateId, filename] = key;
  const ext = filename.split(".").pop()?.toLowerCase() ?? "";
  const contentType = MIME_BY_EXT[ext];
  if (!contentType) {
    return NextResponse.json({ error: "Unsupported file type" }, { status: 400 });
  }

  const objectKey = `templates/${templateId}/${filename}`;
  try {
    const file = await getUploadsStorage().download(objectKey);
    const bytes = new Uint8Array(await file.arrayBuffer());
    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Thumbnail not found" }, { status: 404 });
  }
}
