"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Drawer } from "vaul";
import {
  Heart,
  Home,
  LayoutGrid,
  LayoutTemplate,
  Menu,
  Shield,
  User,
  Users,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home, exact: true },
  { href: "/dashboard", label: "Dashboard", icon: LayoutGrid, exact: false },
  { href: "/templates", label: "Templates", icon: LayoutTemplate, exact: true },
  { href: "/templates/favourites", label: "Saved templates", icon: Heart, exact: false },
  { href: "/shared", label: "Shared with me", icon: Users, exact: false },
  { href: "/profile", label: "Profile", icon: User, exact: false },
] as const;

export function MobileNav({
  isSignedIn,
  isAdmin = false,
}: {
  isSignedIn: boolean;
  isAdmin?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  function isActive(href: string, exact: boolean): boolean {
    if (href === "/templates") {
      return (
        pathname === "/templates" ||
        (pathname.startsWith("/templates/") &&
          !pathname.startsWith("/templates/favourites"))
      );
    }
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <Drawer.Root open={open} onOpenChange={setOpen}>
      <Drawer.Trigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-10 md:hidden"
          aria-label="Open navigation menu"
          aria-expanded={open}
        >
          <Menu className="size-5" />
        </Button>
      </Drawer.Trigger>

      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] md:hidden" />
        <Drawer.Content
          aria-label="Mobile navigation"
          className="fixed inset-x-0 bottom-0 z-50 flex max-h-[82dvh] flex-col rounded-t-3xl border-t border-border bg-card outline-none paper-shadow-lg pb-[max(1.25rem,env(safe-area-inset-bottom))] md:hidden"
        >
          {/* Swipe handle */}
          <div className="mx-auto mt-2.5 h-1.5 w-12 shrink-0 rounded-full bg-border" />

          <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
            <Drawer.Title className="flex items-center">
              <Link
                href="/"
                onClick={() => setOpen(false)}
                className="inline-flex items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <BrandLogo href="" />
              </Link>
            </Drawer.Title>
            <Drawer.Description className="sr-only">
              Navigate between pages in Greetty.
            </Drawer.Description>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="size-9"
              aria-label="Close navigation menu"
              onClick={() => setOpen(false)}
            >
              <X className="size-4" />
            </Button>
          </div>

          <nav
            aria-label="Mobile"
            className="flex-1 overflow-y-auto px-3 py-3 space-y-1"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href, item.exact);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-12 items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-accent text-accent-foreground"
                      : "text-foreground hover:bg-secondary",
                  )}
                >
                  <Icon className="size-5 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}

            {isAdmin && (
              <Link
                href="/admin/templates"
                onClick={() => setOpen(false)}
                aria-current={isActive("/admin/templates", false) ? "page" : undefined}
                className={cn(
                  "flex min-h-12 items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors",
                  isActive("/admin/templates", false)
                    ? "bg-accent text-accent-foreground"
                    : "text-foreground hover:bg-secondary",
                )}
              >
                <Shield className="size-5 shrink-0" />
                <span>Manage templates</span>
              </Link>
            )}
          </nav>

          <div className="flex items-center justify-center gap-5 border-t border-border/70 px-4 py-2.5 text-xs text-muted-foreground">
            <Link
              href="/privacy"
              onClick={() => setOpen(false)}
              className="hover:text-foreground"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms"
              onClick={() => setOpen(false)}
              className="hover:text-foreground"
            >
              Terms of Service
            </Link>
          </div>

          {!isSignedIn && (
            <div className="grid grid-cols-2 gap-2.5 border-t border-border px-4 pt-3.5">
              <Button variant="outline" className="min-h-11" asChild>
                <Link href="/sign-in" onClick={() => setOpen(false)}>
                  Sign in
                </Link>
              </Button>
              <Button className="min-h-11" asChild>
                <Link href="/sign-up" onClick={() => setOpen(false)}>
                  Get started
                </Link>
              </Button>
            </div>
          )}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
