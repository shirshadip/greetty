import { auth } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getDb } from "@/db";
import { templates } from "@/db/schema";
import { isAdminUserId } from "@/lib/admin";
import { getUploadsStorage } from "@/lib/storage";
import { cardIdSchema } from "@/lib/validations";

const ALLOWED_THUMB_TYPES = new Map<string, string>([
  ["image/png", "png"],
  ["image/jpeg", "jpg"],
  ["image/webp", "webp"],
]);

const MAX_THUMB_BYTES = 2 * 1024 * 1024; // 2 MiB

export async function POST(req: Request) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!isAdminUserId(userId)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json(
      { error: "Expected multipart/form-data" },
      { status: 400 },
    );
  }

  const templateId = formData.get("templateId");
  const file = formData.get("file");

  const parsedId = cardIdSchema.safeParse(templateId);
  if (!parsedId.success) {
    return NextResponse.json({ error: "Invalid template ID" }, { status: 400 });
  }
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Missing 'file' field" }, { status: 400 });
  }

  const ext = ALLOWED_THUMB_TYPES.get(file.type);
  if (!ext) {
    return NextResponse.json(
      { error: "Only PNG, JPG, or WebP thumbnails are allowed." },
      { status: 400 },
    );
  }
  if (file.size === 0 || file.size > MAX_THUMB_BYTES) {
    return NextResponse.json(
      { error: "Thumbnail must be between 1 byte and 2 MB." },
      { status: 400 },
    );
  }

  try {
    const db = getDb();
    const [existing] = await db
      .select({ id: templates.id })
      .from(templates)
      .where(eq(templates.id, parsedId.data))
      .limit(1);
    if (!existing) {
      return NextResponse.json({ error: "Template not found" }, { status: 404 });
    }

    const filename = `${crypto.randomUUID()}.${ext}`;
    const objectKey = `templates/${existing.id}/${filename}`;
    const bytes = new Uint8Array(await file.arrayBuffer());

    await getUploadsStorage().upload(objectKey, bytes, {
      contentType: file.type,
    });

    const publicUrl = `/api/templates/thumbnails/${existing.id}/${filename}`;
    await db
      .update(templates)
      .set({ thumbnailUrl: publicUrl, updatedAt: new Date() })
      .where(eq(templates.id, existing.id));

    revalidatePath("/templates");
    revalidatePath(`/templates/${existing.id}`);
    revalidatePath("/admin/templates");

    return NextResponse.json({ thumbnailUrl: publicUrl }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/admin/templates/thumbnail]", err);
    return NextResponse.json(
      { error: "Failed to upload thumbnail" },
      { status: 500 },
    );
  }
}
