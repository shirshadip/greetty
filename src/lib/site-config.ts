export const SITE_NAME = "Greetty";
export const SITE_TAGLINE = "Create Beautiful Digital Greeting Cards";
export const SITE_DESCRIPTION =
  "An online greeting card design studio where users can create, customize, preview, and share beautiful greeting cards.";
export const LEGAL_EFFECTIVE_DATE = "January 1, 2027";

/**
 * Reads `NEXT_PUBLIC_APP_URL` when configured with a valid http(s) origin.
 * Never hardcodes a temporary deployment URL as the permanent production domain.
 */
export function getConfiguredAppUrl(): string | null {
  const raw = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (!raw) return null;

  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

/**
 * Base URL for Next.js Metadata API. Falls back to localhost during local dev
 * when `NEXT_PUBLIC_APP_URL` is not yet configured.
 */
export function getMetadataBase(): URL {
  const configured = getConfiguredAppUrl();
  return new URL(configured ?? "http://localhost:3000");
}

/**
 * Returns a canonical URL alternate only when a real `NEXT_PUBLIC_APP_URL`
 * has been configured, avoiding accidental localhost canonical tags in production.
 */
export function getCanonicalAlternates(
  pathname: string,
): { canonical: string } | undefined {
  const base = getConfiguredAppUrl();
  if (!base) return undefined;
  const normalizedPath = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return { canonical: new URL(normalizedPath, base).toString() };
}

/**
 * Returns the configured public contact email address, or null when unset.
 */
export function getContactEmail(): string | null {
  const raw = process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim();
  if (!raw) return null;
  if (raw.includes("...") || /\s/.test(raw)) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw)) return null;
  return raw;
}
