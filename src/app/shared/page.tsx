import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Users } from "lucide-react";
import { AppHeader } from "@/components/app-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { isClerkConfigured, requireUserId } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Shared with me",
};

async function SharedContent() {
  if (isClerkConfigured()) {
    await requireUserId();
  }

  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border bg-card/70 px-6 py-20 text-center">
      <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-[#EDF4FC] text-[#326397]">
        <Users className="size-7" />
      </div>
      <Badge variant="secondary" className="mb-3">
        Coming in Phase 6
      </Badge>
      <h1 className="font-[family-name:var(--font-fraunces)] text-3xl font-semibold tracking-tight">
        Shared with me
      </h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
        Cards that friends share directly with your username will appear right here—protected by server-side share checks in Neon&apos;s <code className="font-mono">card_shares</code> table.
      </p>
      <Button asChild className="mt-6">
        <Link href="/dashboard">Back to my cards</Link>
      </Button>
    </div>
  );
}

export default function SharedPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6">
        <Suspense fallback={<Skeleton className="h-80 w-full rounded-3xl" />}>
          <SharedContent />
        </Suspense>
      </main>
    </div>
  );
}
