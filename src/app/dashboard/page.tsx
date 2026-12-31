import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { currentUser } from "@clerk/nextjs/server";
import { AlertTriangle } from "lucide-react";
import { AppHeader } from "@/components/app-header";
import { DashboardClient } from "@/components/dashboard/dashboard-client";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { isDatabaseConfigured } from "@/db";
import { ensureUserSynced, isClerkConfigured, requireUserId } from "@/lib/auth";
import { listUserCards } from "@/lib/cards-data";
import type { CardSummary } from "@/types/card";

export const metadata: Metadata = {
  title: "Dashboard",
};

function DashboardSkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-2">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-9 w-72" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <Skeleton className="h-11 w-32 rounded-xl" />
      </div>
      <div className="grid grid-cols-3 gap-4">
        <Skeleton className="h-20 rounded-2xl" />
        <Skeleton className="h-20 rounded-2xl" />
        <Skeleton className="h-20 rounded-2xl" />
      </div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="aspect-[4/3.6] rounded-2xl" />
        ))}
      </div>
    </div>
  );
}

async function DashboardContent() {
  if (!isClerkConfigured()) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <div className="space-y-4 rounded-3xl border border-amber-300 bg-amber-50/90 p-8 text-amber-950">
          <div className="flex items-center gap-2.5 text-lg font-semibold">
            <AlertTriangle className="size-5 text-amber-600" />
            Finish setting up Clerk &amp; Neon
          </div>
          <p className="text-sm leading-relaxed opacity-90">
            Phase 1 is installed and ready. Add your Clerk keys and Neon{" "}
            <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
              DATABASE_URL
            </code>{" "}
            inside{" "}
            <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
              greetty/.env.local
            </code>
            , run the Neon SQL schema, and restart{" "}
            <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-xs">
              bun dev
            </code>
            .
          </p>
          <Button variant="outline" asChild className="bg-white">
            <Link href="/">Back to landing page</Link>
          </Button>
        </div>
      </div>
    );
  }

  const userId = await requireUserId();
  const user = await currentUser();
  const displayName =
    user?.firstName || user?.username || user?.fullName || "Creator";

  const dbConfigured = isDatabaseConfigured();
  let initialCards: CardSummary[] = [];
  let dbError: string | null = null;

  if (dbConfigured) {
    try {
      await ensureUserSynced(userId);
      initialCards = await listUserCards(userId);
    } catch (err) {
      console.error("[DashboardContent]", err);
      dbError =
        "Failed to query Neon Postgres. Confirm the schema SQL has been run and DATABASE_URL is valid.";
    }
  }

  return (
    <DashboardClient
      initialCards={initialCards}
      displayName={displayName}
      dbConfigured={dbConfigured}
      dbError={dbError}
    />
  );
}

export default function DashboardPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader />
      <main className="flex-1">
        <Suspense fallback={<DashboardSkeleton />}>
          <DashboardContent />
        </Suspense>
      </main>
    </div>
  );
}
