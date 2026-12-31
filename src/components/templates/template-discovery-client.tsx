"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Heart, Search, Shield, X } from "lucide-react";
import { TemplateCard } from "@/components/templates/template-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FOLD_OPTIONS } from "@/lib/cards";
import { TEMPLATE_CATEGORY_GROUPS } from "@/lib/template-categories";
import { cn } from "@/lib/utils";
import type { PaginatedTemplates, TemplateSummary } from "@/types/template";

interface TemplateDiscoveryClientProps {
  paginated: PaginatedTemplates;
  featured: TemplateSummary[];
  popular: TemplateSummary[];
  recent: TemplateSummary[];
  categoryCounts: Record<string, number>;
  isAdmin: boolean;
  isDefaultBrowse: boolean;
}

export function TemplateDiscoveryClient({
  paginated,
  featured,
  popular,
  recent,
  categoryCounts,
  isAdmin,
  isDefaultBrowse,
}: TemplateDiscoveryClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const currentSearch = searchParams.get("search") ?? "";
  const currentCategory = searchParams.get("category") ?? "all";
  const currentFold = searchParams.get("fold") ?? "";
  const currentOrientation = searchParams.get("orientation") ?? "";
  const currentTier = searchParams.get("tier") ?? "all";
  const currentPageCount = searchParams.get("pageCount") ?? "";
  const currentSort = searchParams.get("sort") ?? "featured";

  const [searchInput, setSearchInput] = useState(currentSearch);
  const [trackedSearch, setTrackedSearch] = useState(currentSearch);
  if (trackedSearch !== currentSearch) {
    setTrackedSearch(currentSearch);
    setSearchInput(currentSearch);
  }

  function pushParams(updates: Record<string, string | null>) {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (!value || value === "all") next.delete(key);
      else next.set(key, value);
    }
    if (!("page" in updates)) {
      next.delete("page");
    }
    const qs = next.toString();
    startTransition(() => {
      router.push(qs ? `/templates?${qs}` : "/templates", { scroll: false });
    });
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    pushParams({ search: searchInput.trim() || null });
  }

  const activeFilterCount = [
    currentCategory !== "all" ? 1 : 0,
    currentFold ? 1 : 0,
    currentOrientation ? 1 : 0,
    currentTier !== "all" ? 1 : 0,
    currentPageCount ? 1 : 0,
    currentSearch ? 1 : 0,
  ].reduce((a, b) => a + b, 0);

  const visibleCategories = TEMPLATE_CATEGORY_GROUPS.flatMap((group) =>
    group.categories.filter((cat) => (categoryCounts[cat.slug] ?? 0) > 0),
  );

  const editorsPicks = featured.slice(0, 4);

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
      {/* Editorial Header */}
      <header className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div className="space-y-2">
          <p className="text-xs font-semibold tracking-wider text-primary uppercase">
            Template marketplace
          </p>
          <h1 className="font-[family-name:var(--font-fraunces)] text-3xl font-semibold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
            Start from a real editable design
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Every template opens directly in the Greetty studio with editable typography, shapes, gradients, folds, and 3D previews.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link href="/templates/favourites">
              <Heart className="size-4" />
              Favourites
            </Link>
          </Button>
          {isAdmin && (
            <Button variant="outline" size="sm" asChild>
              <Link href="/admin/templates">
                <Shield className="size-4" />
                Manage templates
              </Link>
            </Button>
          )}
        </div>
      </header>

      {/* Mobile horizontal category navigation */}
      <div className="mb-4 flex items-center gap-2 overflow-x-auto pb-2 lg:hidden">
        <button
          type="button"
          onClick={() => pushParams({ category: null })}
          className={cn(
            "shrink-0 rounded-full border px-3.5 py-2 text-xs font-medium cursor-pointer",
            currentCategory === "all"
              ? "border-foreground bg-foreground text-background"
              : "border-border bg-card text-muted-foreground",
          )}
        >
          All ({Object.values(categoryCounts).reduce((a, b) => a + b, 0)})
        </button>
        {visibleCategories.map((cat) => (
          <button
            key={cat.slug}
            type="button"
            onClick={() => pushParams({ category: cat.slug })}
            className={cn(
              "shrink-0 rounded-full border px-3.5 py-2 text-xs font-medium cursor-pointer",
              currentCategory === cat.slug
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-muted-foreground",
            )}
          >
            {cat.label} ({categoryCounts[cat.slug] ?? 0})
          </button>
        ))}
      </div>

      {/* Main layout: Desktop sidebar + content */}
      <div className="grid gap-8 lg:grid-cols-[228px_1fr]">
        {/* Desktop Category Sidebar */}
        <aside className="hidden lg:block">
          <div className="sticky top-22 space-y-6">
            <div>
              <h2 className="mb-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Categories
              </h2>
              <button
                type="button"
                onClick={() => pushParams({ category: null })}
                className={cn(
                  "flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-sm transition-colors cursor-pointer",
                  currentCategory === "all"
                    ? "bg-accent font-medium text-accent-foreground"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                )}
              >
                <span>All templates</span>
                <span className="font-mono text-xs">
                  {Object.values(categoryCounts).reduce((a, b) => a + b, 0)}
                </span>
              </button>
            </div>

            {TEMPLATE_CATEGORY_GROUPS.map((group) => {
              const items = group.categories.filter(
                (cat) => (categoryCounts[cat.slug] ?? 0) > 0,
              );
              if (items.length === 0) return null;
              return (
                <div key={group.id} className="space-y-1">
                  <p className="px-2.5 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
                    {group.label}
                  </p>
                  {items.map((cat) => (
                    <button
                      key={cat.slug}
                      type="button"
                      onClick={() => pushParams({ category: cat.slug })}
                      className={cn(
                        "flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-sm transition-colors cursor-pointer",
                        currentCategory === cat.slug
                          ? "bg-accent font-medium text-accent-foreground"
                          : "text-muted-foreground hover:bg-secondary hover:text-foreground",
                      )}
                    >
                      <span className="truncate">{cat.label}</span>
                      <span className="font-mono text-xs">
                        {categoryCounts[cat.slug]}
                      </span>
                    </button>
                  ))}
                </div>
              );
            })}
          </div>
        </aside>

        {/* Right Marketplace Area */}
        <div className={cn("min-w-0 space-y-10", isPending && "opacity-70 transition-opacity")}>
          {/* Search & Filters Bar */}
          <div className="space-y-3 rounded-2xl border border-border bg-card p-3.5 paper-shadow sm:p-4">
            <form onSubmit={handleSearchSubmit} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search templates by name, mood, festival, or tag..."
                  className="pl-9 pr-8"
                  aria-label="Search templates"
                />
                {searchInput && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => {
                      setSearchInput("");
                      pushParams({ search: null });
                    }}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>
              <Button type="submit" variant="secondary">
                Search
              </Button>
            </form>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter by fold type"
                value={currentFold}
                onChange={(e) => pushParams({ fold: e.target.value || null })}
                className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs outline-none focus-visible:border-ring"
              >
                <option value="">All folds</option>
                {FOLD_OPTIONS.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by orientation"
                value={currentOrientation}
                onChange={(e) =>
                  pushParams({ orientation: e.target.value || null })
                }
                className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs outline-none focus-visible:border-ring"
              >
                <option value="">All orientations</option>
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
                <option value="square">Square</option>
              </select>

              <select
                aria-label="Filter by tier"
                value={currentTier}
                onChange={(e) => pushParams({ tier: e.target.value })}
                className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs outline-none focus-visible:border-ring"
              >
                <option value="all">Free &amp; Premium</option>
                <option value="free">Free only</option>
                <option value="premium">Premium only</option>
              </select>

              <select
                aria-label="Filter by page count"
                value={currentPageCount}
                onChange={(e) =>
                  pushParams({ pageCount: e.target.value || null })
                }
                className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs outline-none focus-visible:border-ring"
              >
                <option value="">Any pages</option>
                <option value="2">2 pages</option>
                <option value="4">4 pages</option>
                <option value="5">5 pages</option>
                <option value="6">6 pages</option>
              </select>

              <div className="ml-auto flex items-center gap-2">
                {activeFilterCount > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setSearchInput("");
                      startTransition(() => router.push("/templates"));
                    }}
                  >
                    Clear ({activeFilterCount})
                  </Button>
                )}

                <select
                  aria-label="Sort templates"
                  value={currentSort}
                  onChange={(e) => pushParams({ sort: e.target.value })}
                  className="h-9 rounded-lg border border-input bg-background px-2.5 text-xs font-medium outline-none focus-visible:border-ring"
                >
                  <option value="featured">Featured</option>
                  <option value="popular">Popular</option>
                  <option value="recent">Recently added</option>
                  <option value="alphabetical">Alphabetical (A–Z)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Curated sections shown on default browse */}
          {isDefaultBrowse && featured.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-end justify-between gap-2">
                <h2 className="font-[family-name:var(--font-fraunces)] text-2xl font-semibold tracking-tight">
                  Featured &amp; Editor&apos;s Picks
                </h2>
                <span className="text-xs text-muted-foreground">
                  Hand-picked designs
                </span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {editorsPicks.map((tpl) => (
                  <TemplateCard key={`feat-${tpl.id}`} template={tpl} />
                ))}
              </div>
            </section>
          )}

          {isDefaultBrowse && popular.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-end justify-between gap-2">
                <h2 className="font-[family-name:var(--font-fraunces)] text-2xl font-semibold tracking-tight">
                  Popular right now
                </h2>
                <button
                  type="button"
                  onClick={() => pushParams({ sort: "popular" })}
                  className="text-xs font-medium text-primary hover:underline cursor-pointer"
                >
                  See all popular
                </button>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {popular.map((tpl) => (
                  <TemplateCard key={`pop-${tpl.id}`} template={tpl} />
                ))}
              </div>
            </section>
          )}

          {isDefaultBrowse && recent.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-end justify-between gap-2">
                <h2 className="font-[family-name:var(--font-fraunces)] text-2xl font-semibold tracking-tight">
                  Recently added
                </h2>
                <button
                  type="button"
                  onClick={() => pushParams({ sort: "recent" })}
                  className="text-xs font-medium text-primary hover:underline cursor-pointer"
                >
                  See newest
                </button>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {recent.map((tpl) => (
                  <TemplateCard key={`rec-${tpl.id}`} template={tpl} />
                ))}
              </div>
            </section>
          )}

          {/* All / Filtered Templates Grid */}
          <section className="space-y-4">
            <div className="flex items-end justify-between gap-2">
              <h2 className="font-[family-name:var(--font-fraunces)] text-2xl font-semibold tracking-tight">
                {isDefaultBrowse ? "All templates" : "Matching templates"}
              </h2>
              <span className="font-mono text-xs text-muted-foreground">
                {paginated.total} {paginated.total === 1 ? "result" : "results"}
              </span>
            </div>

            {paginated.items.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-card/60 px-6 py-16 text-center">
                <p className="text-base font-medium text-foreground">
                  No templates match your filters
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Try widening your search terms or clearing one of the active filters.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-4"
                  onClick={() => {
                    setSearchInput("");
                    startTransition(() => router.push("/templates"));
                  }}
                >
                  Reset filters
                </Button>
              </div>
            ) : (
              <>
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {paginated.items.map((tpl) => (
                    <TemplateCard key={tpl.id} template={tpl} />
                  ))}
                </div>

                {/* Pagination */}
                {paginated.totalPages > 1 && (
                  <nav
                    aria-label="Pagination"
                    className="flex items-center justify-center gap-2 pt-4"
                  >
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={paginated.page <= 1}
                      onClick={() =>
                        pushParams({ page: String(paginated.page - 1) })
                      }
                    >
                      <ChevronLeft className="size-4" />
                      Previous
                    </Button>
                    <span className="px-3 font-mono text-xs text-muted-foreground">
                      Page {paginated.page} of {paginated.totalPages}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={paginated.page >= paginated.totalPages}
                      onClick={() =>
                        pushParams({ page: String(paginated.page + 1) })
                      }
                    >
                      Next
                      <ChevronRight className="size-4" />
                    </Button>
                  </nav>
                )}
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
