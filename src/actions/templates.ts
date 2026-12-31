"use server";

import { auth } from "@clerk/nextjs/server";
import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/db";
import { cards, pages, templateFavorites, templates } from "@/db/schema";
import { isAdminUserId } from "@/lib/admin";
import { ensureUserSynced } from "@/lib/auth";
import { getOrientationFromDimensions } from "@/lib/template-categories";
import {
  templatePageSeedSchema,
  templateSeedSchema,
} from "@/lib/template-validation";
import { cardIdSchema } from "@/lib/validations";

export type TemplateActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string; unauthenticated?: boolean };

/**
 * Clones a template into a brand-new user-owned card (private by default).
 * Never modifies the original template document.
 */
export async function customizeTemplateAction(
  templateId: string,
): Promise<TemplateActionResult<{ cardId: string; title: string }>> {
  try {
    const { userId } = await auth();
    if (!userId) {
      return {
        ok: false,
        error: "Please sign in to customize this template.",
        unauthenticated: true,
      };
    }

    if (!isDatabaseConfigured()) {
      return { ok: false, error: "Database is not configured." };
    }

    const parsedId = cardIdSchema.safeParse(templateId);
    if (!parsedId.success) {
      return { ok: false, error: "Invalid template ID." };
    }

    const db = getDb();
    const isAdmin = isAdminUserId(userId);
    const [tpl] = await db
      .select()
      .from(templates)
      .where(
        isAdmin
          ? eq(templates.id, parsedId.data)
          : and(eq(templates.id, parsedId.data), eq(templates.isPublished, true)),
      )
      .limit(1);

    if (!tpl) {
      return { ok: false, error: "Template not found or unavailable." };
    }

    const validatedPages = z
      .array(templatePageSeedSchema)
      .min(1)
      .max(12)
      .safeParse(tpl.pages);
    if (!validatedPages.success) {
      return {
        ok: false,
        error: "This template has an invalid document structure.",
      };
    }

    await ensureUserSynced(userId);

    const newCardId = crypto.randomUUID();
    const clonedPages = [...validatedPages.data]
      .sort((a, b) => a.position - b.position)
      .map((p, index) => ({
        id: crypto.randomUUID(),
        cardId: newCardId,
        position: index,
        role: p.role,
        content: {
          ...p.content,
          elements: p.content.elements.map((el) => ({
            ...el,
            id: crypto.randomUUID(),
          })),
        },
      }));

    await db.batch([
      db.insert(cards).values({
        id: newCardId,
        ownerId: userId,
        title: tpl.name.slice(0, 120),
        fold: tpl.fold,
        widthMm: tpl.widthMm,
        heightMm: tpl.heightMm,
        isPublic: false,
        thumbnailUrl: tpl.thumbnailUrl,
      }),
      db.insert(pages).values(clonedPages),
      db
        .update(templates)
        .set({ usageCount: sql`${templates.usageCount} + 1` })
        .where(eq(templates.id, tpl.id)),
    ]);

    revalidatePath("/dashboard");
    revalidatePath("/templates");
    revalidatePath(`/templates/${tpl.id}`);

    return {
      ok: true,
      data: { cardId: newCardId, title: tpl.name },
    };
  } catch (err) {
    console.error("[customizeTemplateAction]", err);
    return { ok: false, error: "Could not create card from template." };
  }
}

export async function toggleTemplateFavoriteAction(
  templateId: string,
): Promise<TemplateActionResult<{ templateId: string; favorited: boolean }>> {
  try {
    const { userId } = await auth();
    if (!userId) {
      return {
        ok: false,
        error: "Please sign in to save favourites.",
        unauthenticated: true,
      };
    }

    if (!isDatabaseConfigured()) {
      return { ok: false, error: "Database is not configured." };
    }

    const parsedId = cardIdSchema.safeParse(templateId);
    if (!parsedId.success) {
      return { ok: false, error: "Invalid template ID." };
    }

    await ensureUserSynced(userId);
    const db = getDb();

    const [tpl] = await db
      .select({ id: templates.id })
      .from(templates)
      .where(and(eq(templates.id, parsedId.data), eq(templates.isPublished, true)))
      .limit(1);
    if (!tpl) {
      return { ok: false, error: "Template not found." };
    }

    const [existing] = await db
      .select({ templateId: templateFavorites.templateId })
      .from(templateFavorites)
      .where(
        and(
          eq(templateFavorites.templateId, parsedId.data),
          eq(templateFavorites.userId, userId),
        ),
      )
      .limit(1);

    if (existing) {
      await db
        .delete(templateFavorites)
        .where(
          and(
            eq(templateFavorites.templateId, parsedId.data),
            eq(templateFavorites.userId, userId),
          ),
        );
      revalidatePath("/templates");
      revalidatePath("/templates/favourites");
      return { ok: true, data: { templateId: parsedId.data, favorited: false } };
    }

    await db
      .insert(templateFavorites)
      .values({ templateId: parsedId.data, userId })
      .onConflictDoNothing();

    revalidatePath("/templates");
    revalidatePath("/templates/favourites");
    return { ok: true, data: { templateId: parsedId.data, favorited: true } };
  } catch (err) {
    console.error("[toggleTemplateFavoriteAction]", err);
    return { ok: false, error: "Could not update favourite status." };
  }
}

const adminMetaSchema = templateSeedSchema.extend({
  id: z.string().uuid().optional(),
});

export async function adminSaveTemplateAction(
  rawInput: unknown,
): Promise<TemplateActionResult<{ id: string; slug: string }>> {
  try {
    const { userId } = await auth();
    if (!isAdminUserId(userId)) {
      return { ok: false, error: "Administrator access required." };
    }

    const parsed = adminMetaSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid template payload.",
      };
    }

    const t = parsed.data;
    const db = getDb();
    const orientation = getOrientationFromDimensions(t.widthMm, t.heightMm);

    if (t.id) {
      const [updated] = await db
        .update(templates)
        .set({
          slug: t.slug,
          name: t.name,
          description: t.description,
          category: t.category,
          tags: t.tags,
          fold: t.fold,
          widthMm: t.widthMm,
          heightMm: t.heightMm,
          orientation,
          authorName: t.authorName,
          isFeatured: t.isFeatured,
          isPublished: t.isPublished,
          isPremium: t.isPremium,
          version: t.version,
          thumbnailUrl: t.thumbnailUrl ?? null,
          pages: t.pages,
          updatedAt: new Date(),
        })
        .where(eq(templates.id, t.id))
        .returning({ id: templates.id, slug: templates.slug });

      if (!updated) return { ok: false, error: "Template not found." };

      revalidatePath("/templates");
      revalidatePath(`/templates/${updated.id}`);
      revalidatePath("/admin/templates");
      return { ok: true, data: updated };
    }

    await ensureUserSynced(userId!);
    const [created] = await db
      .insert(templates)
      .values({
        slug: t.slug,
        name: t.name,
        description: t.description,
        category: t.category,
        tags: t.tags,
        fold: t.fold,
        widthMm: t.widthMm,
        heightMm: t.heightMm,
        orientation,
        authorName: t.authorName,
        isFeatured: t.isFeatured,
        isPublished: t.isPublished,
        isPremium: t.isPremium,
        version: t.version,
        thumbnailUrl: t.thumbnailUrl ?? null,
        pages: t.pages,
        createdBy: userId,
      })
      .returning({ id: templates.id, slug: templates.slug });

    revalidatePath("/templates");
    revalidatePath("/admin/templates");
    return { ok: true, data: created };
  } catch (err) {
    console.error("[adminSaveTemplateAction]", err);
    return {
      ok: false,
      error: "Failed to save template. Check that the slug is unique.",
    };
  }
}

export async function adminUpdateTemplateFlagsAction(
  templateId: string,
  patch: {
    isPublished?: boolean;
    isFeatured?: boolean;
    isPremium?: boolean;
    thumbnailUrl?: string | null;
  },
): Promise<TemplateActionResult<{ id: string }>> {
  try {
    const { userId } = await auth();
    if (!isAdminUserId(userId)) {
      return { ok: false, error: "Administrator access required." };
    }

    const parsedId = cardIdSchema.safeParse(templateId);
    if (!parsedId.success) return { ok: false, error: "Invalid template ID." };

    const db = getDb();
    const [existing] = await db
      .select()
      .from(templates)
      .where(eq(templates.id, parsedId.data))
      .limit(1);
    if (!existing) return { ok: false, error: "Template not found." };

    // Only publish after validating the complete stored document.
    if (patch.isPublished === true) {
      const check = templateSeedSchema.safeParse({
        slug: existing.slug,
        name: existing.name,
        description: existing.description || `${existing.name} greeting card template`,
        category: existing.category,
        tags: existing.tags.length > 0 ? existing.tags : [existing.category],
        fold: existing.fold,
        widthMm: existing.widthMm,
        heightMm: existing.heightMm,
        orientation: existing.orientation,
        authorName: existing.authorName,
        isFeatured: existing.isFeatured,
        isPublished: true,
        isPremium: existing.isPremium,
        version: existing.version,
        thumbnailUrl: patch.thumbnailUrl !== undefined ? patch.thumbnailUrl : existing.thumbnailUrl,
        pages: existing.pages,
      });
      if (!check.success) {
        return {
          ok: false,
          error: `Cannot publish invalid template: ${check.error.issues[0]?.message}`,
        };
      }
    }

    await db
      .update(templates)
      .set({
        ...(patch.isPublished !== undefined ? { isPublished: patch.isPublished } : {}),
        ...(patch.isFeatured !== undefined ? { isFeatured: patch.isFeatured } : {}),
        ...(patch.isPremium !== undefined ? { isPremium: patch.isPremium } : {}),
        ...(patch.thumbnailUrl !== undefined ? { thumbnailUrl: patch.thumbnailUrl } : {}),
        updatedAt: new Date(),
      })
      .where(eq(templates.id, parsedId.data));

    revalidatePath("/templates");
    revalidatePath(`/templates/${parsedId.data}`);
    revalidatePath("/admin/templates");
    return { ok: true, data: { id: parsedId.data } };
  } catch (err) {
    console.error("[adminUpdateTemplateFlagsAction]", err);
    return { ok: false, error: "Could not update template." };
  }
}

export async function adminDeleteTemplateAction(
  templateId: string,
): Promise<TemplateActionResult<{ id: string }>> {
  try {
    const { userId } = await auth();
    if (!isAdminUserId(userId)) {
      return { ok: false, error: "Administrator access required." };
    }

    const parsedId = cardIdSchema.safeParse(templateId);
    if (!parsedId.success) return { ok: false, error: "Invalid template ID." };

    const db = getDb();
    const [deleted] = await db
      .delete(templates)
      .where(eq(templates.id, parsedId.data))
      .returning({ id: templates.id });

    if (!deleted) return { ok: false, error: "Template not found." };

    revalidatePath("/templates");
    revalidatePath("/admin/templates");
    return { ok: true, data: { id: deleted.id } };
  } catch (err) {
    console.error("[adminDeleteTemplateAction]", err);
    return { ok: false, error: "Could not delete template." };
  }
}

const createFromCardSchema = z.object({
  cardId: z.string().uuid(),
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().min(2).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().trim().min(10).max(500),
  category: z.string().trim().min(1).max(64),
  tags: z.array(z.string().trim().min(1).max(32)).min(1).max(12),
  isPremium: z.boolean().default(false),
  isFeatured: z.boolean().default(false),
});

/**
 * Lets an administrator turn any of their Greetty editor cards into a draft template.
 */
export async function adminCreateTemplateFromCardAction(
  rawInput: unknown,
): Promise<TemplateActionResult<{ id: string; slug: string }>> {
  try {
    const { userId } = await auth();
    if (!isAdminUserId(userId)) {
      return { ok: false, error: "Administrator access required." };
    }

    const parsed = createFromCardSchema.safeParse(rawInput);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Invalid input.",
      };
    }

    const db = getDb();
    const [card] = await db
      .select()
      .from(cards)
      .where(and(eq(cards.id, parsed.data.cardId), eq(cards.ownerId, userId!)))
      .limit(1);

    if (!card) {
      return { ok: false, error: "Source card not found in your account." };
    }

    const cardPages = await db
      .select()
      .from(pages)
      .where(eq(pages.cardId, card.id));

    const seedPages = cardPages
      .sort((a, b) => a.position - b.position)
      .map((p, index) => ({
        position: index,
        role: p.role,
        content: p.content,
      }));

    return adminSaveTemplateAction({
      slug: parsed.data.slug,
      name: parsed.data.name,
      description: parsed.data.description,
      category: parsed.data.category,
      tags: parsed.data.tags,
      fold: card.fold,
      widthMm: card.widthMm,
      heightMm: card.heightMm,
      orientation: getOrientationFromDimensions(card.widthMm, card.heightMm),
      authorName: "Greetty Studio",
      isFeatured: parsed.data.isFeatured,
      isPublished: false, // Always starts as draft until admin validates & publishes
      isPremium: parsed.data.isPremium,
      version: 1,
      pages: seedPages,
    });
  } catch (err) {
    console.error("[adminCreateTemplateFromCardAction]", err);
    return { ok: false, error: "Could not create template from card." };
  }
}
