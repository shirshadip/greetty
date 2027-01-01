"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Box,
  Check,
  Copy,
  Layers,
  Share2,
} from "lucide-react";
import { toast } from "sonner";
import { TemplateCanvasPreview } from "@/components/templates/template-canvas-preview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FOLD_META_BY_VALUE, PAGE_ROLE_LABELS } from "@/lib/cards";
import { cn, formatRelativeDate } from "@/lib/utils";
import type { PublicCardDetail } from "@/types/card";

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

const KonvaPagePreview = dynamic(
  () =>
    import("@/components/cards/konva-page-preview").then(
      (m) => m.KonvaPagePreview,
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-card text-xs text-muted-foreground">
        Rendering preview...
      </div>
    ),
  },
);

export function PublicCardViewer({ card }: { card: PublicCardDetail }) {
  const [mode, setMode] = useState<"2d" | "3d">(
    card.fold === "single" ? "2d" : "3d",
  );
  const [activeIndex, setActiveIndex] = useState(0);
  const [copied, setCopied] = useState(false);

  const activePage = card.pages[activeIndex] ?? card.pages[0];
  const foldLabel = FOLD_META_BY_VALUE[card.fold]?.label ?? card.fold;
  const aspectStyle = {
    aspectRatio: `${card.widthMm} / ${card.heightMm}`,
  };
  const creatorLabel =
    card.creator.displayName?.trim() || `@${card.creator.username}`;

  async function handleCopyLink() {
    const shareUrl = `${window.location.origin}/c/${card.shareSlug}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast.success("Preview link copied");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Could not copy link");
    }
  }

  async function handleShare() {
    const shareUrl = `${window.location.origin}/c/${card.shareSlug}`;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: card.title,
          text: `View "${card.title}" on Greetty`,
          url: shareUrl,
        });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
      }
    }
    await handleCopyLink();
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
      {/* Header Row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{foldLabel}</Badge>
            <span className="text-xs text-muted-foreground">
              By <span className="font-medium text-foreground">{creatorLabel}</span>
            </span>
          </div>
          <h1 className="truncate font-[family-name:var(--font-fraunces)] text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            {card.title}
          </h1>
          <p className="text-xs text-muted-foreground">
            {card.widthMm} × {card.heightMm} mm · {card.pages.length}{" "}
            {card.pages.length === 1 ? "page" : "pages"} · Updated{" "}
            {formatRelativeDate(card.updatedAt)}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={handleCopyLink}>
            {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
            {copied ? "Copied" : "Copy link"}
          </Button>
          <Button type="button" size="sm" onClick={handleShare}>
            <Share2 className="size-4" />
            Share
          </Button>
        </div>
      </div>

      {/* Mode Switch + Page Nav */}
      <div className="flex flex-wrap items-center justify-between gap-2">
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
            2D Pages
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

        {mode === "2d" && card.pages.length > 1 && (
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
              {activeIndex + 1} / {card.pages.length}
            </span>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="Next page"
              disabled={activeIndex >= card.pages.length - 1}
              onClick={() =>
                setActiveIndex((i) => Math.min(card.pages.length - 1, i + 1))
              }
            >
              <ArrowRight className="size-3.5" />
            </Button>
          </div>
        )}
      </div>

      {/* Preview Stage */}
      <div className="relative overflow-hidden rounded-3xl border border-border bg-secondary/45 paper-shadow">
        {mode === "3d" ? (
          <div className="h-[460px] w-full sm:h-[560px]">
            <FoldingCardPreview3D
              fold={card.fold}
              pages={card.pages}
              activePageId={activePage?.id}
              widthMm={card.widthMm}
              heightMm={card.heightMm}
            />
          </div>
        ) : (
          <div className="flex min-h-[420px] items-center justify-center p-6 sm:min-h-[520px] sm:p-10 craft-grid">
            <div
              style={aspectStyle}
              className="w-full max-w-[400px] overflow-hidden rounded-lg shadow-[0_22px_50px_-20px_rgba(28,25,23,0.3)] ring-1 ring-black/5"
            >
              <KonvaPagePreview
                content={activePage?.content ?? null}
                widthMm={card.widthMm}
                heightMm={card.heightMm}
                alt={`${card.title} - ${PAGE_ROLE_LABELS[activePage?.role ?? "flat"]}`}
              />
            </div>
          </div>
        )}
      </div>

      {/* Multi-page Thumbnail Switcher */}
      {card.pages.length > 1 && (
        <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
          <span className="inline-flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
            <Layers className="size-3.5" />
            Pages
          </span>
          {card.pages.map((page, index) => (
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
                  widthMm={card.widthMm}
                  heightMm={card.heightMm}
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

      {/* Subtle CTA */}
      <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5 text-center sm:flex-row sm:text-left">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-foreground">
            Want to design your own foldable greeting card?
          </p>
          <p className="text-xs text-muted-foreground">
            Create, animate in 3D, export as HD video or PDF, and share a live preview link.
          </p>
        </div>
        <Button asChild size="sm" className="shrink-0">
          <Link href="/templates">Explore templates</Link>
        </Button>
      </div>
    </div>
  );
}
