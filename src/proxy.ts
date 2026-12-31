import { clerkMiddleware } from "@clerk/nextjs/server";

/**
 * Next.js 16 Proxy (replaces legacy middleware.ts).
 *
 * Keeps Clerk session context available on all pages and API routes.
 * Route protection and ownership checks are enforced close to the data layer
 * (Server Components, Server Actions, and Route Handlers) via auth() / requireUser().
 */
export default clerkMiddleware();

export const config = {
  matcher: [
    // Skip Next.js internals and static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
    // Always run for Clerk's auto-proxy Frontend API path (*.vercel.app production)
    "/__clerk/:path*",
  ],
};
