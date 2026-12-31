import { Suspense } from "react";
import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";
import { AppFooter } from "@/components/app-footer";
import { AppHeader } from "@/components/app-header";
import { TemplateDiscoveryClient } from "@/components/templates/template-discovery-client";
import { Skeleton } from "@/components/ui/skeleton";
import { isDatabaseConfigured } from "@/db";
import { isAdminUserId } from "@/lib/admin";
import { getCanonicalAlternates } from "@/lib/site-config";
import { templateFilterQuerySchema } from "@/lib/template-validation";
import {
  getCategoryCounts,
  getFeaturedTemplates,
  getPopularTemplates,
  getRecentTemplates,
  listTemplates,
} from "@/lib/templates-data";

export const metadata: Metadata = {
  title: "Templates",
  description:
    "Browse editable, foldable greeting card templates for birthdays, weddings, anniversaries, festivals, thank you notes, and invitations.",
  alternates: getCanonicalAlternates("/templates"),
};

function DiscoverySkeleton() {
  return (
    <div className="mx-auto w-full max-w-7xl space-y-8 px-4 py-10 sm:px-6">
      <div className="space-y-2">
        <Skeleton className="h-3 w-32" />
        <Skeleton className="h-10 w-96 max-w-full" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <Skeleton className="h-24 w-full rounded-2xl" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="aspect-[4/4.6] rounded-2xl" />
        ))}
      </div>
    </div>
  );
}

async function TemplatesContent({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!isDatabaseConfigured()) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="font-[family-name:var(--font-fraunces)] text-2xl font-semibold">
          Database not configured
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Add <code className="font-mono">DATABASE_URL</code> in <code className="font-mono">.env</code> and run the template seed script to browse templates.
        </p>
      </div>
    );
  }

  const rawSearch = await searchParams;
  const flat: Record<string, string> = {};
  for (const [key, value] of Object.entries(rawSearch)) {
    if (typeof value === "string") flat[key] = value;
  }

  const parsed = templateFilterQuerySchema.safeParse(flat);
  const filters = parsed.success
    ? parsed.data
    : templateFilterQuerySchema.parse({});

  const { userId } = await auth();
  const isAdmin = isAdminUserId(userId);

  const isDefaultBrowse =
    !filters.search &&
    (!filters.category || filters.category === "all") &&
    !filters.fold &&
    !filters.orientation &&
    filters.tier === "all" &&
    !filters.pageCount &&
    filters.page === 1 &&
    filters.sort === "featured";

  const [paginated, categoryCounts, featured, popular, recent] =
    await Promise.all([
      listTemplates(filters, userId),
      getCategoryCounts(),
      isDefaultBrowse ? getFeaturedTemplates(4, userId) : Promise.resolve([]),
      isDefaultBrowse ? getPopularTemplates(4, userId) : Promise.resolve([]),
      isDefaultBrowse ? getRecentTemplates(4, userId) : Promise.resolve([]),
    ]);

  return (
    <TemplateDiscoveryClient
      paginated={paginated}
      featured={featured}
      popular={popular}
      recent={recent}
      categoryCounts={categoryCounts}
      isAdmin={isAdmin}
      isDefaultBrowse={isDefaultBrowse}
    />
  );
}

export default function TemplatesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader />
      <main className="flex-1">
        <Suspense fallback={<DiscoverySkeleton />}>
          <TemplatesContent searchParams={searchParams} />
        </Suspense>
      </main>
      <AppFooter />
    </div>
  );
}
