import "server-only";
import { createNeonAuth } from "@neon/auth/next/server";
import { getNeonAuthEnv } from "@/lib/neon-env";

type NeonAuthInstance = ReturnType<typeof createNeonAuth>;

let cachedAuth: NeonAuthInstance | null = null;

/**
 * Managed Better Auth server instance mounted at /api/auth/[...path].
 *
 * Note: Clerk remains Greetty's active primary authentication provider
 * (Google, Facebook, GitHub, email + password, and usernames). This module
 * wires the provisioned Neon Auth branch service cleanly alongside Clerk.
 */
export function getNeonAuth(): NeonAuthInstance {
  if (cachedAuth) return cachedAuth;

  const { baseUrl } = getNeonAuthEnv();
  const secret = process.env.NEON_AUTH_COOKIE_SECRET?.trim();
  if (!secret || secret.length < 32) {
    throw new Error(
      "NEON_AUTH_COOKIE_SECRET must be at least 32 characters (generate with `openssl rand -base64 32`).",
    );
  }

  cachedAuth = createNeonAuth({
    baseUrl,
    cookies: { secret },
  });
  return cachedAuth;
}
