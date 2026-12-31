import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { UserProfile } from "@clerk/nextjs";
import { AlertTriangle } from "lucide-react";
import { AppHeader } from "@/components/app-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { isClerkConfigured, requireUserId } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Profile",
};

async function ProfileContent() {
  if (!isClerkConfigured()) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-amber-300 bg-amber-50 p-6 text-amber-950">
        <div className="flex items-center gap-2 font-semibold">
          <AlertTriangle className="size-4 text-amber-600" />
          Clerk is not configured yet
        </div>
        <p className="mt-2 text-xs leading-relaxed opacity-90">
          Add your Clerk API keys to <code className="font-mono">greetty/.env.local</code> to manage your username, display name, avatar, and sign-in providers.
        </p>
        <Button variant="outline" size="sm" asChild className="mt-4 bg-white">
          <Link href="/">Back home</Link>
        </Button>
      </div>
    );
  }

  await requireUserId();

  return (
    <div className="flex justify-center">
      <UserProfile
        path="/profile"
        routing="path"
        appearance={{
          elements: {
            rootBox: "w-full max-w-4xl",
            cardBox: "border border-border rounded-2xl paper-shadow w-full",
          },
        }}
      />
    </div>
  );
}

export default function ProfilePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6">
        <div className="mb-8 space-y-1">
          <p className="text-xs font-semibold tracking-wider text-primary uppercase">
            Account
          </p>
          <h1 className="font-[family-name:var(--font-fraunces)] text-3xl font-semibold tracking-tight">
            Your profile
          </h1>
          <p className="text-sm text-muted-foreground">
            Update your username, display name, avatar, and connected sign-in providers. Changes sync automatically to Greetty via webhook.
          </p>
        </div>

        <Suspense fallback={<Skeleton className="h-[520px] w-full rounded-2xl" />}>
          <ProfileContent />
        </Suspense>
      </main>
    </div>
  );
}
