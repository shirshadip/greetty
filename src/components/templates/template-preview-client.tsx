"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Box,
  Heart,
  Layers,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import {
  customizeTemplateAction,
  toggleTemplateFavoriteAction,
} from "@/actions/templates";
import { TemplateCanvasPreview } from "@/components/templates/template-canvas-preview";
import { TemplateCard } from "@/components/templates/template-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FOLD_META_BY_VALUE, PAGE_ROLE_LABELS } from "@/lib/cards";
import { getCategoryLabel } from "@/lib/template-categories";
import { cn } from "@/lib/utils";
import type { TemplateDocument, TemplateSummary } from "@/types/template";

const FoldingCardPreview3D = dynamic(
  () =>
    import("@/components/editor/preview-3d").then((m) => m.FoldingCardPreview3D),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center craft-grid text-xs text-muted-foreground">
        Loading 3D preview...
      </div>
    ),
  },
);

export function TemplatePreviewClient({
  template,
  initialFavorited,
  related,
}: {
  template: TemplateDocument;
  initialFavorited: boolean;
  related: TemplateSummary[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const autoStartedRef = useRef(false);

  const [mode, setMode] = useState<"2d" | "3d">("2d");
  const [activeIndex, setActiveIndex] = useState(0);
  const [favorited, setFavorited] = useState(initialFavorited);
  const [isCustomizing, startCustomize] = useTransition();
  const [isFavPending, startFav] = useTransition();

  const activePage = template.pages[activeIndex] ?? template.pages[0];
  const foldLabel = FOLD_META_BY_VALUE[template.fold]?.label ?? template.fold;
  const aspectStyle = {
    aspectRatio: `${template.dimensions.width} / ${template.dimensions.height}`,
  };

  function handleCustomize() {
    if (isCustomizing) return;
    startCustomize(async () => {
      const result = await customizeTemplateAction(template.id);
      if (!result.ok) {
        if (result.unauthenticated) {
          router.push(
            `/sign-in?redirect_url=${encodeURIComponent(`/templates/${template.id}?customize=1`)}`,
          );
          return;
        }
        toast.error(result.error);
        return;
      }
      toast.success("Template copied to your dashboard");
      router.push(`/editor/${result.data.cardId}`);
    });
  }

  // Resume intended Customize action after returning from /sign-in
  useEffect(() => {
    if (searchParams.get("customize") === "1" && !autoStartedRef.current) {
      autoStartedRef.current = true;
      handleCustomize();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  function handleFavorite() {
    const prev = favorited;
    setFavorited(!prev);
    startFav(async () => {
      const result = await toggleTemplateFavoriteAction(template.id);
      if (!result.ok) {
        setFavorited(prev);
        if (result.unauthenticated) {
          router.push(
            `/sign-in?redirect_url=${encodeURIComponent(`/templates/${template.id}`)}`,
          );
          return;
        }
        toast.error(result.error);
        return;
      }
      setFavorited(result.data.favorited);
    });
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-12 px-4 py-8 sm:px-6 sm:py-10">
      <div>
        <Button variant="ghost" size="sm" asChild className="-ml-2 text-muted-foreground">
          <Link href="/templates">
            <ArrowLeft className="size-4" />
            Back to templates
          </Link>
        </Button>
      </div>

      {/* Main Preview + Details Split */}
      <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-start">
        {/* Preview Stage */}
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex rounded-xl border border-border bg-card p-1">
              <button
                type="button"
                onClick={() => setMode("2d")}
                className={cn(
                  "rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                  mode === "2d"
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                2D Preview
              </button>
              <button
                type="button"
                onClick={() => setMode("3d")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                  mode === "3d"
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Box className="size-3.5" />
                3D Folding
              </button>
            </div>

            {mode === "2d" && template.pages.length > 1 && (
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  aria-label="Previous page"
                  disabled={activeIndex <= 0}
                  onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
                >
                  <ArrowLeft className="size-3.5" />
                </Button>
                <span className="px-2 font-mono text-xs text-muted-foreground">
                  {activeIndex + 1} / {template.pages.length}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  aria-label="Next page"
                  disabled={activeIndex >= template.pages.length - 1}
                  onClick={() =>
                    setActiveIndex((i) =>
                      Math.min(template.pages.length - 1, i + 1),
                    )
                  }
                >
                  <ArrowRight className="size-3.5" />
                </Button>
              </div>
            )}
          </div>

          <div className="relative overflow-hidden rounded-3xl border border-border bg-secondary/45 paper-shadow">
            {mode === "3d" ? (
              <div className="h-[460px] w-full sm:h-[520px]">
                <FoldingCardPreview3D
                  fold={template.fold}
                  pages={template.pages}
                  activePageId={activePage?.id ?? template.pages[0]?.id ?? ""}
                  widthMm={template.dimensions.width}
                  heightMm={template.dimensions.height}
                />
              </div>
            ) : (
              <div className="flex min-h-[420px] items-center justify-center p-6 sm:min-h-[500px] sm:p-10 craft-grid">
                <div
                  style={aspectStyle}
                  className="w-full max-w-[360px] overflow-hidden rounded-lg shadow-[0_22px_50px_-20px_rgba(28,25,23,0.3)] ring-1 ring-black/5"
                >
                  <TemplateCanvasPreview
                    content={activePage?.content ?? null}
                    widthMm={template.dimensions.width}
                    heightMm={template.dimensions.height}
                    alt={`${template.name} - ${PAGE_ROLE_LABELS[activePage?.role ?? "flat"]}`}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Multi-page thumbnail switcher */}
          {template.pages.length > 1 && (
            <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
              <span className="inline-flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
                <Layers className="size-3.5" />
                Pages
              </span>
              {template.pages.map((page, index) => (
                <button
                  key={page.id}
                  type="button"
                  onClick={() => {
                    setActiveIndex(index);
                    setMode("2d");
                  }}
                  className={cn(
                    "flex shrink-0 flex-col items-center gap-1 rounded-xl border p-1.5 transition-all cursor-pointer",
                    activeIndex === index && mode === "2d"
                      ? "border-primary bg-accent/50 ring-1 ring-primary/30"
                      : "border-border bg-card hover:border-primary/40",
                  )}
                >
                  <div
                    style={aspectStyle}
                    className="h-14 overflow-hidden rounded border border-border/80"
                  >
                    <TemplateCanvasPreview
                      content={page.content}
                      widthMm={template.dimensions.width}
                      heightMm={template.dimensions.height}
                      alt={PAGE_ROLE_LABELS[page.role]}
                    />
                  </div>
                  <span className="text-[10px] font-medium text-foreground">
                    {PAGE_ROLE_LABELS[page.role]}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details & Customize Panel */}
        <aside className="space-y-6 rounded-3xl border border-border bg-card p-6 paper-shadow sm:p-7">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">
                {getCategoryLabel(template.category)}
              </Badge>
              {template.metadata.isPremium ? (
                <Badge className="bg-[#1C1917] text-[#F6E7C8] border-transparent">
                  Premium
                </Badge>
              ) : (
                <Badge variant="outline">Free</Badge>
              )}
              {!template.metadata.isPublished && (
                <Badge variant="outline" className="border-amber-400 text-amber-700">
                  Draft
                </Badge>
              )}
            </div>

            <h1 className="font-[family-name:var(--font-fraunces)] text-3xl font-semibold tracking-tight text-foreground">
              {template.name}
            </h1>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {template.description}
            </p>
          </div>

          {/* Primary Actions */}
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <Button
              type="button"
              size="lg"
              className="flex-1"
              disabled={isCustomizing}
              onClick={handleCustomize}
            >
              {isCustomizing ? (
                <Loader2 className="size-4 animate-spin" />
              ) : null}
              Customize this template
            </Button>
            <Button
              type="button"
              variant="outline"
              size="lg"
              disabled={isFavPending}
              onClick={handleFavorite}
              aria-label={favorited ? "Remove from favourites" : "Save to favourites"}
              aria-pressed={favorited}
              className={cn(favorited && "border-primary/40 text-primary")}
            >
              <Heart className={cn("size-4", favorited && "fill-primary")} />
              <span className="sm:sr-only">
                {favorited ? "Saved" : "Save"}
              </span>
            </Button>
          </div>

          <p className="text-[11px] leading-relaxed text-muted-foreground">
            Creates an editable copy inside your personal dashboard. The original template is never modified.
          </p>

          {/* Specs Grid */}
          <dl className="grid grid-cols-2 gap-3 border-t border-border pt-5 text-xs">
            <div>
              <dt className="text-muted-foreground">Fold format</dt>
              <dd className="mt-0.5 font-semibold text-foreground">{foldLabel}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Orientation</dt>
              <dd className="mt-0.5 font-semibold text-foreground capitalize">
                {template.orientation}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Dimensions</dt>
              <dd className="mt-0.5 font-mono font-semibold text-foreground">
                {template.dimensions.width} × {template.dimensions.height} mm
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Pages</dt>
              <dd className="mt-0.5 font-semibold text-foreground">
                {template.pages.length}{" "}
                {template.pages.length === 1 ? "panel" : "panels"}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Author</dt>
              <dd className="mt-0.5 font-semibold text-foreground">
                {template.metadata.author}
              </dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Times used</dt>
              <dd className="mt-0.5 font-mono font-semibold text-foreground">
                {template.metadata.usageCount}
              </dd>
            </div>
          </dl>

          {/* Tags */}
          {template.tags.length > 0 && (
            <div className="space-y-2 border-t border-border pt-5">
              <p className="text-xs font-medium text-muted-foreground">Tags</p>
              <div className="flex flex-wrap gap-1.5">
                {template.tags.map((tag) => (
                  <Link
                    key={tag}
                    href={`/templates?tag=${encodeURIComponent(tag)}`}
                    className="rounded-full border border-border bg-background px-2.5 py-0.5 text-[11px] text-muted-foreground hover:border-primary/40 hover:text-foreground"
                  >
                    {tag}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Related Templates */}
      {related.length > 0 && (
        <section className="space-y-4 border-t border-border pt-10">
          <h2 className="font-[family-name:var(--font-fraunces)] text-2xl font-semibold tracking-tight">
            Related templates
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((tpl) => (
              <TemplateCard key={tpl.id} template={tpl} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
