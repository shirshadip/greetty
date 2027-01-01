import { z } from "zod";

export const foldTypeSchema = z.enum([
  "single",
  "bifold",
  "trifold",
  "gatefold",
  "accordion",
]);

export const pageRoleSchema = z.enum([
  "flat",
  "front_cover",
  "inside",
  "back_cover",
]);

export const cardIdSchema = z.string().uuid("Invalid card ID");

export const shareSlugSchema = z
  .string()
  .trim()
  .min(8, "Invalid share link")
  .max(128, "Invalid share link")
  .regex(/^[a-zA-Z0-9_-]+$/, "Invalid share link");

export const createCardSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Please enter a title")
    .max(120, "Title must be 120 characters or fewer")
    .default("Untitled card"),
  fold: foldTypeSchema.default("bifold"),
  widthMm: z.coerce
    .number()
    .int("Width must be a whole number of millimetres")
    .min(40, "Minimum width is 40 mm")
    .max(600, "Maximum width is 600 mm")
    .default(127),
  heightMm: z.coerce
    .number()
    .int("Height must be a whole number of millimetres")
    .min(40, "Minimum height is 40 mm")
    .max(600, "Maximum height is 600 mm")
    .default(178),
});

export const updateCardSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(1, "Title cannot be empty")
      .max(120, "Title must be 120 characters or fewer")
      .optional(),
    fold: foldTypeSchema.optional(),
    widthMm: z.coerce.number().int().min(40).max(600).optional(),
    heightMm: z.coerce.number().int().min(40).max(600).optional(),
    isPublic: z.boolean().optional(),
    regenerateShareSlug: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
  });

export type CreateCardInput = z.infer<typeof createCardSchema>;
export type UpdateCardInput = z.infer<typeof updateCardSchema>;
