import { z } from "zod";
import { VALID_CATEGORY_SLUGS } from "@/lib/template-categories";
import { foldTypeSchema, pageRoleSchema } from "@/lib/validations";

const safeUrlSchema = z
  .string()
  .trim()
  .max(2048)
  .refine(
    (value) => {
      if (value.startsWith("/")) {
        // Disallow protocol-relative URLs and private user upload paths in public templates
        return !value.startsWith("//") && !value.startsWith("/api/uploads/");
      }
      try {
        const parsed = new URL(value);
        return parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "URL must be a safe HTTPS URL or local public asset path" },
  );

export const templateAnimationSchema = z.object({
  type: z.enum([
    "none",
    "fade",
    "slide-up",
    "slide-left",
    "bounce",
    "float",
    "zoom",
  ]),
  duration: z.number().min(0).max(20),
  delay: z.number().min(0).max(20),
});

const baseElementSchema = z.object({
  id: z.string().min(1).max(80),
  name: z.string().min(1).max(120),
  x: z.number().finite(),
  y: z.number().finite(),
  rotation: z.number().finite(),
  opacity: z.number().min(0).max(1),
  visible: z.boolean(),
  locked: z.boolean(),
  shadowColor: z.string().max(40).optional(),
  shadowBlur: z.number().min(0).max(200).optional(),
  shadowOffsetX: z.number().finite().optional(),
  shadowOffsetY: z.number().finite().optional(),
  animation: templateAnimationSchema.optional(),
});

export const templateElementSchema = z.discriminatedUnion("type", [
  baseElementSchema.extend({
    type: z.literal("shape"),
    shape: z.enum(["rect", "circle", "star", "heart", "polygon", "line"]),
    width: z.number().positive().max(5000),
    height: z.number().positive().max(5000),
    fill: z.string().min(1).max(40),
    stroke: z.string().max(40).optional(),
    strokeWidth: z.number().min(0).max(100).optional(),
    cornerRadius: z.number().min(0).max(500).optional(),
    sides: z.number().int().min(3).max(24).optional(),
    numPoints: z.number().int().min(3).max(24).optional(),
  }),
  baseElementSchema.extend({
    type: z.literal("text"),
    text: z.string().max(4000),
    width: z.number().positive().max(5000),
    fontSize: z.number().min(6).max(300),
    fontFamily: z.string().min(1).max(120),
    fontWeight: z.enum(["400", "500", "600", "700"]),
    fontStyle: z.enum(["normal", "italic"]).optional(),
    fill: z.string().min(1).max(40),
    align: z.enum(["left", "center", "right"]),
    lineHeight: z.number().min(0.5).max(5).optional(),
    letterSpacing: z.number().min(-20).max(100).optional(),
    stroke: z.string().max(40).optional(),
    strokeWidth: z.number().min(0).max(40).optional(),
    curve: z.number().finite().optional(),
  }),
  baseElementSchema.extend({
    type: z.literal("image"),
    src: safeUrlSchema,
    assetKey: z.string().max(300).optional(),
    width: z.number().positive().max(5000),
    height: z.number().positive().max(5000),
    cornerRadius: z.number().min(0).max(500).optional(),
  }),
]);

export const templatePageSeedSchema = z.object({
  position: z.number().int().min(0).max(20),
  role: pageRoleSchema,
  content: z.object({
    background: z.string().min(1).max(40),
    backgroundGradient: z
      .object({
        from: z.string().min(1).max(40),
        to: z.string().min(1).max(40),
        angle: z.number().finite(),
      })
      .nullable()
      .optional(),
    elements: z.array(templateElementSchema).max(250),
  }),
});

export const templateSlugSchema = z
  .string()
  .trim()
  .min(2)
  .max(100)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be lowercase kebab-case");

export const templateOrientationSchema = z.enum([
  "portrait",
  "landscape",
  "square",
]);

export const templateSortSchema = z.enum([
  "popular",
  "recent",
  "alphabetical",
  "featured",
]);

export const templateSeedSchema = z.object({
  slug: templateSlugSchema,
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(10).max(500),
  category: z
    .string()
    .trim()
    .refine((value) => VALID_CATEGORY_SLUGS.has(value), {
      message: "Unknown template category slug",
    }),
  tags: z.array(z.string().trim().min(1).max(32)).min(1).max(12),
  fold: foldTypeSchema,
  widthMm: z.number().int().min(40).max(600),
  heightMm: z.number().int().min(40).max(600),
  orientation: templateOrientationSchema,
  authorName: z.string().trim().min(2).max(80).default("Greetty Studio"),
  isFeatured: z.boolean().default(false),
  isPublished: z.boolean().default(false),
  isPremium: z.boolean().default(false),
  version: z.number().int().min(1).default(1),
  thumbnailUrl: safeUrlSchema.nullable().optional(),
  pages: z.array(templatePageSeedSchema).min(1).max(12),
});

export const templateFilterQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  category: z.string().trim().max(64).optional(),
  tag: z.string().trim().max(32).optional(),
  fold: foldTypeSchema.optional(),
  orientation: templateOrientationSchema.optional(),
  tier: z.enum(["all", "free", "premium"]).default("all"),
  pageCount: z.coerce.number().int().min(1).max(12).optional(),
  sort: templateSortSchema.default("featured"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(48).default(12),
});
