import { Suspense } from "react";
import Link from "next/link";
import { Show, UserButton } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";
import { LayoutGrid, LayoutTemplate, Users } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { MobileNav } from "@/components/mobile-nav";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { isAdminUserId } from "@/lib/admin";
import { isClerkConfigured } from "@/lib/auth";

async function HeaderAuthControls() {
  if (!isClerkConfigured()) {
    return (
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" asChild className="hidden sm:inline-flex">
          <Link href="/dashboard">Dashboard</Link>
        </Button>
        <MobileNav isSignedIn={false} />
      </div>
    );
  }

  const { userId } = await auth();
  const isAdmin = isAdminUserId(userId);

  return (
    <div className="flex items-center gap-2">
      <Show when="signed-out">
        <Button variant="ghost" size="sm" asChild className="hidden sm:inline-flex">
          <Link href="/sign-in">Sign in</Link>
        </Button>
        <Button size="sm" asChild>
          <Link href="/sign-up">Get started</Link>
        </Button>
      </Show>
      <Show when="signed-in">
        <Button variant="outline" size="sm" asChild className="hidden sm:inline-flex">
          <Link href="/profile">Profile</Link>
        </Button>
        <UserButton
          appearance={{
            elements: {
              avatarBox: "size-8.5 ring-1 ring-border",
            },
          }}
        />
      </Show>
      <MobileNav isSignedIn={Boolean(userId)} isAdmin={isAdmin} />
    </div>
  );
}

export function AppHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-background/85 backdrop-blur-md pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <BrandLogo />
          <nav
            aria-label="Primary"
            className="hidden items-center gap-1 md:flex"
          >
            <Button variant="ghost" size="sm" asChild>
              <Link href="/dashboard" className="text-muted-foreground hover:text-foreground">
                <LayoutGrid className="size-3.5" />
                Dashboard
              </Link>
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/templates" className="text-muted-foreground hover:text-foreground">
                <LayoutTemplate className="size-3.5" />
                Templates
              </Link>
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/shared" className="text-muted-foreground hover:text-foreground">
                <Users className="size-3.5" />
                Shared with me
              </Link>
            </Button>
          </nav>
        </div>

        <Suspense fallback={<Skeleton className="h-8.5 w-24 rounded-lg" />}>
          <HeaderAuthControls />
        </Suspense>
      </div>
    </header>
  );
}
