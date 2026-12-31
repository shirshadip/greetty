import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import type { PageContent, TemplatePageSeed } from "@/types/card";

export const foldTypeEnum = pgEnum("fold_type", [
  "single",
  "bifold",
  "trifold",
  "gatefold",
  "accordion",
]);

export const pageRoleEnum = pgEnum("page_role", [
  "flat",
  "front_cover",
  "inside",
  "back_cover",
]);

export const users = pgTable(
  "users",
  {
    id: text("id").primaryKey(), // Clerk user ID
    username: text("username").notNull().unique(),
    displayName: text("display_name"),
    avatarUrl: text("avatar_url"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("users_username_search").using("gin", table.username.op("gin_trgm_ops")),
    index("users_name_search").using("gin", table.displayName.op("gin_trgm_ops")),
  ],
);

export const cards = pgTable(
  "cards",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: text("owner_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull().default("Untitled card"),
    fold: foldTypeEnum("fold").notNull().default("single"),
    widthMm: integer("width_mm").notNull().default(127),
    heightMm: integer("height_mm").notNull().default(178),
    isPublic: boolean("is_public").notNull().default(false),
    shareSlug: text("share_slug")
      .notNull()
      .unique()
      .default(sql`replace(gen_random_uuid()::text, '-', '')`),
    thumbnailUrl: text("thumbnail_url"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("cards_owner_idx").on(table.ownerId, table.updatedAt.desc()),
    check("cards_width_mm_check", sql`${table.widthMm} > 0`),
    check("cards_height_mm_check", sql`${table.heightMm} > 0`),
  ],
);

export const pages = pgTable(
  "pages",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    cardId: uuid("card_id")
      .notNull()
      .references(() => cards.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    role: pageRoleEnum("role").notNull().default("flat"),
    content: jsonb("content")
      .$type<PageContent>()
      .notNull()
      .default(sql`'{"background":"#ffffff","elements":[]}'::jsonb`),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    // In Neon SQL this constraint is DEFERRABLE INITIALLY DEFERRED.
    // Keep the provided SQL file as DDL source of truth.
    unique("pages_card_id_position_key").on(table.cardId, table.position),
  ],
);

export const assets = pgTable(
  "assets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ownerId: text("owner_id").references(() => users.id, { onDelete: "cascade" }), // NULL = built-in
    kind: text("kind").notNull(),
    url: text("url").notNull(),
    bytes: integer("bytes").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("assets_owner_idx").on(table.ownerId),
    check("assets_kind_check", sql`${table.kind} IN ('image','sticker','font','audio')`),
    check("assets_bytes_check", sql`${table.bytes} >= 0`),
  ],
);

export const notifications = pgTable(
  "notifications",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    senderId: text("sender_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    cardId: uuid("card_id")
      .notNull()
      .references(() => cards.id, { onDelete: "cascade" }),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("notifications_user_idx").on(table.userId, table.createdAt.desc()),
  ],
);

export const templates = pgTable(
  "templates",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    category: text("category").notNull(),
    tags: text("tags").array().notNull().default(sql`'{}'::text[]`),
    fold: foldTypeEnum("fold").notNull(),
    widthMm: integer("width_mm").notNull(),
    heightMm: integer("height_mm").notNull(),
    orientation: text("orientation").notNull().default("portrait"),
    authorName: text("author_name").notNull().default("Greetty Studio"),
    pages: jsonb("pages").$type<TemplatePageSeed[]>().notNull(),
    thumbnailUrl: text("thumbnail_url"),
    isFeatured: boolean("is_featured").notNull().default(false),
    isPublished: boolean("is_published").notNull().default(false),
    isPremium: boolean("is_premium").notNull().default(false),
    version: integer("version").notNull().default(1),
    usageCount: integer("usage_count").notNull().default(0),
    createdBy: text("created_by").references(() => users.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("templates_published_category_idx").on(
      table.isPublished,
      table.category,
      table.updatedAt.desc(),
    ),
    index("templates_popular_idx").on(
      table.isPublished,
      table.usageCount.desc(),
    ),
    index("templates_tags_gin_idx").using("gin", table.tags),
    index("templates_name_trgm_idx").using("gin", table.name.op("gin_trgm_ops")),
    index("templates_description_trgm_idx").using(
      "gin",
      table.description.op("gin_trgm_ops"),
    ),
    check(
      "templates_orientation_check",
      sql`${table.orientation} IN ('portrait','landscape','square')`,
    ),
    check("templates_usage_count_check", sql`${table.usageCount} >= 0`),
    check("templates_version_check", sql`${table.version} >= 1`),
    check(
      "templates_dimensions_check",
      sql`${table.widthMm} > 0 AND ${table.heightMm} > 0`,
    ),
  ],
);

export const templateFavorites = pgTable(
  "template_favorites",
  {
    templateId: uuid("template_id")
      .notNull()
      .references(() => templates.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.templateId, table.userId] }),
    index("template_favorites_user_idx").on(
      table.userId,
      table.createdAt.desc(),
    ),
  ],
);

export const cardShares = pgTable(
  "card_shares",
  {
    cardId: uuid("card_id")
      .notNull()
      .references(() => cards.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    sharedAt: timestamp("shared_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.cardId, table.userId] }),
    index("card_shares_user_idx").on(table.userId, table.sharedAt.desc()),
  ],
);

export const likes = pgTable(
  "likes",
  {
    cardId: uuid("card_id")
      .notNull()
      .references(() => cards.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.cardId, table.userId] })],
);

export const comments = pgTable(
  "comments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    cardId: uuid("card_id")
      .notNull()
      .references(() => cards.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("comments_card_idx").on(table.cardId, table.createdAt),
    check("comments_body_check", sql`char_length(${table.body}) BETWEEN 1 AND 1000`),
  ],
);
