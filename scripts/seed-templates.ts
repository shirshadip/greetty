import * as dotenv from "dotenv";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "../src/db/schema";
import { INITIAL_TEMPLATES } from "../src/db/seed/templates-data";
import { templateSeedSchema } from "../src/lib/template-validation";

dotenv.config({ path: ".env.local" });
dotenv.config();

async function main() {
  const connectionString =
    process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL_UNPOOLED or DATABASE_URL is required");
  }

  const sql = neon(connectionString);
  const db = drizzle(sql, { schema });

  let seeded = 0;
  for (const raw of INITIAL_TEMPLATES) {
    const parsed = templateSeedSchema.safeParse(raw);
    if (!parsed.success) {
      throw new Error(
        `Invalid template "${raw.slug}": ${parsed.error.issues[0]?.message}`,
      );
    }

    const t = parsed.data;
    await db
      .insert(schema.templates)
      .values({
        slug: t.slug,
        name: t.name,
        description: t.description,
        category: t.category,
        tags: t.tags,
        fold: t.fold,
        widthMm: t.widthMm,
        heightMm: t.heightMm,
        orientation: t.orientation,
        authorName: t.authorName,
        isFeatured: t.isFeatured,
        isPublished: t.isPublished,
        isPremium: t.isPremium,
        version: t.version,
        pages: t.pages,
        thumbnailUrl: t.thumbnailUrl ?? null,
      })
      .onConflictDoUpdate({
        target: schema.templates.slug,
        set: {
          name: t.name,
          description: t.description,
          category: t.category,
          tags: t.tags,
          fold: t.fold,
          widthMm: t.widthMm,
          heightMm: t.heightMm,
          orientation: t.orientation,
          authorName: t.authorName,
          isFeatured: t.isFeatured,
          isPublished: t.isPublished,
          isPremium: t.isPremium,
          version: t.version,
          pages: t.pages,
          updatedAt: new Date(),
        },
      });
    seeded++;
  }

  console.log(`Seeded ${seeded} validated templates idempotently.`);
}

main().catch((err) => {
  console.error("Template seed failed:", err);
  process.exit(1);
});
