import "server-only";
import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "./schema";

type Database = NeonHttpDatabase<typeof schema>;

let cachedDb: Database | null = null;

export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim();
  return Boolean(url && !url.includes("USER:PASSWORD@HOST"));
}

/**
 * Lazy Neon HTTP + Drizzle client for stateless Next.js App Router handlers
 * and Server Components. Uses the pooled DATABASE_URL; migrations use
 * DATABASE_URL_UNPOOLED (see drizzle.config.ts).
 */
export function getDb(): Database {
  if (cachedDb) return cachedDb;

  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Run `neon env pull` to populate .env.",
    );
  }

  const sql = neon(url);
  cachedDb = drizzle(sql, { schema });
  return cachedDb;
}
