"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Search, X } from "lucide-react";
import { TemplateCard } from "@/components/templates/template-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { TemplateSummary } from "@/types/template";

export function FavoritesClient({
  initialItems,
}: {
  initialItems: TemplateSummary[];
}) {
  const [items, setItems] = useState(initialItems);
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (tpl) =>
        tpl.name.toLowerCase().includes(q) ||
        tpl.description.toLowerCase().includes(q) ||
        tpl.category.toLowerCase().includes(q) ||
        tpl.tags.some((t) => t.toLowerCase().includes(q)),
    );
  }, [items, search]);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <Button
            variant="ghost"
            size="sm"
            asChild
            className="-ml-2 text-muted-foreground"
          >
            <Link href="/templates">
              <ArrowLeft className="size-4" />
              Back to templates
            </Link>
          </Button>
          <h1 className="font-[family-name:var(--font-fraunces)] text-3xl font-semibold tracking-tight sm:text-4xl">
            Saved templates
          </h1>
          <p className="text-sm text-muted-foreground">
            Your personal collection of favourite card designs.
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search saved templates..."
            className="pl-9 pr-8"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear search"
              className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border bg-card/60 px-6 py-20 text-center">
          <h2 className="font-[family-name:var(--font-fraunces)] text-2xl font-semibold">
            No saved templates yet
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Tap the heart icon on any template to collect ideas here for later.
          </p>
          <Button asChild className="mt-6">
            <Link href="/templates">Browse templates</Link>
          </Button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card/60 px-6 py-14 text-center">
          <p className="text-sm font-medium">No saved templates match your search.</p>
          <Button
            variant="outline"
            size="sm"
            className="mt-3"
            onClick={() => setSearch("")}
          >
            Clear search
          </Button>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((tpl) => (
            <TemplateCard
              key={tpl.id}
              template={tpl}
              onFavoriteChanged={(id, nextFav) => {
                if (!nextFav) {
                  setItems((prev) => prev.filter((item) => item.id !== id));
                }
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
