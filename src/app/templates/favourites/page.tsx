import { Suspense } from "react";
import type { Metadata } from "next";
import { AppHeader } from "@/components/app-header";
import { FavoritesClient } from "@/components/templates/favorites-client";
import { Skeleton } from "@/components/ui/skeleton";
import { isDatabaseConfigured } from "@/db";
import { requireUserId } from "@/lib/auth";
import { listFavoriteTemplates } from "@/lib/templates-data";

export const metadata: Metadata = {
  title: "Saved Templates",
};

async function FavoritesContent() {
  const userId = await requireUserId();
  const items = isDatabaseConfigured()
    ? await listFavoriteTemplates(userId)
    : [];
  return <FavoritesClient initialItems={items} />;
}

export default function FavoritesPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader />
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6">
              <Skeleton className="h-10 w-64" />
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                <Skeleton className="aspect-[4/4.6] rounded-2xl" />
                <Skeleton className="aspect-[4/4.6] rounded-2xl" />
                <Skeleton className="aspect-[4/4.6] rounded-2xl" />
              </div>
            </div>
          }
        >
          <FavoritesContent />
        </Suspense>
      </main>
    </div>
  );
}
