import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { AdminTemplatesClient } from "@/components/admin/admin-templates-client";
import { AppHeader } from "@/components/app-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getDb, isDatabaseConfigured } from "@/db";
import { templates } from "@/db/schema";
import { getAdminSession } from "@/lib/admin";
import { listUserCards } from "@/lib/cards-data";
import { listTemplates, mapRowToDocument } from "@/lib/templates-data";
import type { TemplateDocument } from "@/types/template";

export const metadata: Metadata = {
  title: "Admin · Templates",
};

async function AdminTemplatesContent() {
  const session = await getAdminSession();
  if (!session.userId) {
    redirect("/sign-in?redirect_url=/admin/templates");
  }

  if (!session.isAdmin) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
          <ShieldAlert className="size-6" />
        </div>
        <h1 className="font-[family-name:var(--font-fraunces)] text-2xl font-semibold">
          Administrator access required
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {session.configured
            ? "Your account is not listed in ADMIN_USER_IDS."
            : "ADMIN_USER_IDS is not configured yet. Add your Clerk user ID (comma-separated) to ADMIN_USER_IDS in .env and restart the server."}
        </p>
        <p className="mt-3 rounded-lg bg-secondary px-3 py-1.5 font-mono text-xs text-muted-foreground">
          Your user ID: {session.userId}
        </p>
        <Button asChild className="mt-6">
          <Link href="/templates">Back to templates</Link>
        </Button>
      </div>
    );
  }

  if (!isDatabaseConfigured()) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center text-sm text-muted-foreground">
        Database is not configured.
      </div>
    );
  }

  const db = getDb();
  const [paginated, allRows, adminCards] = await Promise.all([
    listTemplates(
      { includeUnpublished: true, limit: 48, sort: "recent" },
      session.userId,
    ),
    db.select().from(templates),
    listUserCards(session.userId),
  ]);

  const fullTemplatesById: Record<string, TemplateDocument> = {};
  for (const row of allRows) {
    fullTemplatesById[row.id] = mapRowToDocument(row);
  }

  return (
    <AdminTemplatesClient
      initialTemplates={paginated.items}
      adminCards={adminCards}
      fullTemplatesById={fullTemplatesById}
    />
  );
}

export default function AdminTemplatesPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader />
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6">
              <Skeleton className="h-10 w-64" />
              <Skeleton className="h-96 w-full rounded-2xl" />
            </div>
          }
        >
          <AdminTemplatesContent />
        </Suspense>
      </main>
    </div>
  );
}
