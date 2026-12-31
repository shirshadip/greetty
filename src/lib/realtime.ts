import "server-only";
import { createRealtime, rawSql } from "@neon/realtime/server";
import { getDatabaseName, getRealtimeEnv } from "@/lib/neon-env";

type RealtimeServerInstance = ReturnType<typeof createRealtime>;

let cachedRealtime: RealtimeServerInstance | null = null;

export interface LiveCardRow {
  id: string;
  owner_id: string;
  title: string;
  fold: string;
  width_mm: number;
  height_mm: number;
  is_public: boolean;
  share_slug: string;
  thumbnail_url: string | null;
  created_at: Date;
  updated_at: Date;
}

export function getRealtimeServer(): RealtimeServerInstance {
  if (cachedRealtime) return cachedRealtime;

  const { secret } = getRealtimeEnv();
  cachedRealtime = createRealtime({
    secret,
    db: getDatabaseName(),
    // Show full database errors only during local development.
    debugMode: process.env.NODE_ENV === "development",
  });
  return cachedRealtime;
}

/**
 * Owner-scoped deterministic live query for a user's greeting cards.
 * Uses rawSql with explicit snake_case columns so row shapes stay stable.
 */
export function userCardsLiveQuery(userId: string) {
  return rawSql<LiveCardRow>(
    `SELECT id, owner_id, title, fold, width_mm, height_mm, is_public, share_slug, thumbnail_url, created_at, updated_at FROM cards WHERE owner_id = $1 ORDER BY updated_at DESC`,
    [userId],
  );
}
