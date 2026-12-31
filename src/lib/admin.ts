import "server-only";
import { auth } from "@clerk/nextjs/server";

/**
 * Parses explicit server-side administrator Clerk user IDs from ADMIN_USER_IDS
 * (comma-separated, e.g. "user_abc123,user_def456").
 * Fails closed: returns false when ADMIN_USER_IDS is unset or empty.
 */
export function getAdminUserIds(): Set<string> {
  const raw = process.env.ADMIN_USER_IDS?.trim();
  if (!raw) return new Set();
  return new Set(
    raw
      .split(",")
      .map((id) => id.trim())
      .filter((id) => id.length > 0),
  );
}

export function isAdminUserId(userId: string | null | undefined): boolean {
  if (!userId) return false;
  return getAdminUserIds().has(userId);
}

export async function getAdminSession(): Promise<{
  userId: string | null;
  isAdmin: boolean;
  configured: boolean;
}> {
  const { userId } = await auth();
  const admins = getAdminUserIds();
  return {
    userId,
    isAdmin: Boolean(userId && admins.has(userId)),
    configured: admins.size > 0,
  };
}
