import { auth, currentUser } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getDb, isDatabaseConfigured } from "@/db";
import { users } from "@/db/schema";

export interface SyncedUserInput {
  id: string;
  username: string | null | undefined;
  firstName?: string | null;
  lastName?: string | null;
  imageUrl?: string | null;
}

function sanitizeUsernameCandidate(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "")
    .slice(0, 32);
  return cleaned;
}

function buildDisplayName(
  firstName?: string | null,
  lastName?: string | null,
  fallbackUsername?: string | null,
): string | null {
  const joined = [firstName, lastName].filter(Boolean).join(" ").trim();
  if (joined) return joined;
  return fallbackUsername?.trim() || null;
}

function buildBaseUsername(input: SyncedUserInput): string {
  const explicit = input.username ? sanitizeUsernameCandidate(input.username) : "";
  if (explicit) return explicit;
  // Deterministic fallback when Clerk username isn't populated yet
  const suffix = input.id.replace(/^user_/, "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12);
  return `creator_${suffix || "greetty"}`;
}

/**
 * Idempotently inserts or updates a Clerk user in Neon's `users` table.
 * Handles username collisions safely (e.g. if a user reuses an old handle or
 * webhook events arrive out of order). Never stores or exposes email addresses.
 */
export async function upsertClerkUser(input: SyncedUserInput): Promise<void> {
  const db = getDb();
  const baseUsername = buildBaseUsername(input);
  const displayName = buildDisplayName(
    input.firstName,
    input.lastName,
    input.username,
  );
  const avatarUrl = input.imageUrl ?? null;

  const [existing] = await db
    .select({ id: users.id, username: users.username })
    .from(users)
    .where(eq(users.id, input.id))
    .limit(1);

  if (existing) {
    // Check if desired username belongs to a different user
    let nextUsername = existing.username;
    if (baseUsername !== existing.username) {
      const [taken] = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.username, baseUsername))
        .limit(1);
      if (!taken || taken.id === input.id) {
        nextUsername = baseUsername;
      }
    }

    await db
      .update(users)
      .set({
        username: nextUsername,
        displayName,
        avatarUrl,
      })
      .where(eq(users.id, input.id));
    return;
  }

  // Insert with collision-safe username fallback
  const shortId = input.id
    .replace(/^user_/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 6);
  const candidates = [baseUsername, `${baseUsername}_${shortId}`];

  for (const candidate of candidates) {
    const [taken] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.username, candidate))
      .limit(1);
    if (!taken) {
      await db
        .insert(users)
        .values({
          id: input.id,
          username: candidate,
          displayName,
          avatarUrl,
        })
        .onConflictDoNothing({ target: users.id });
      return;
    }
  }

  const uniqueFallback = `user_${Date.now().toString(36)}_${shortId}`;
  await db
    .insert(users)
    .values({
      id: input.id,
      username: uniqueFallback,
      displayName,
      avatarUrl,
    })
    .onConflictDoNothing({ target: users.id });
}

/**
 * Deletes a user row when Clerk sends `user.deleted`.
 * Cascade rules clean up owned cards, pages, shares, likes, and comments.
 */
export async function deleteClerkUser(userId: string): Promise<void> {
  const db = getDb();
  await db.delete(users).where(eq(users.id, userId));
}

/**
 * Ensures the signed-in Clerk user exists in Neon even if the webhook
 * hasn't fired yet (e.g. local development before configuring a tunnel).
 * Primary sync remains the verified Clerk webhook at /api/webhooks/clerk.
 */
export async function ensureUserSynced(userId: string): Promise<void> {
  if (!isDatabaseConfigured()) return;

  const db = getDb();
  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (existing) return;

  const clerkUser = await currentUser();
  if (!clerkUser || clerkUser.id !== userId) return;

  await upsertClerkUser({
    id: clerkUser.id,
    username: clerkUser.username,
    firstName: clerkUser.firstName,
    lastName: clerkUser.lastName,
    imageUrl: clerkUser.imageUrl,
  });
}

/**
 * Returns the authenticated Clerk userId for Server Components and redirects
 * unauthenticated visitors to /sign-in.
 */
export async function requireUserId(): Promise<string> {
  const { userId } = await auth();
  if (!userId) {
    redirect("/sign-in");
  }
  return userId;
}

/**
 * Checks whether Clerk keys are configured (for graceful setup messages
 * before the developer fills in .env.local).
 */
export function isClerkConfigured(): boolean {
  const pk = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim();
  const sk = process.env.CLERK_SECRET_KEY?.trim();
  return Boolean(
    pk &&
      sk &&
      !pk.startsWith("pk_test_...") &&
      !sk.startsWith("sk_test_..."),
  );
}
