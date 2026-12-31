"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { Eye, Heart, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  customizeTemplateAction,
  toggleTemplateFavoriteAction,
} from "@/actions/templates";
import { TemplateCanvasPreview } from "@/components/templates/template-canvas-preview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FOLD_META_BY_VALUE } from "@/lib/cards";
import { getCategoryLabel } from "@/lib/template-categories";
import { cn } from "@/lib/utils";
import type { TemplateSummary } from "@/types/template";

export function TemplateCard({
  template,
  onFavoriteChanged,
}: {
  template: TemplateSummary;
  onFavoriteChanged?: (templateId: string, favorited: boolean) => void;
}) {
  const router = useRouter();
  const [favorited, setFavorited] = useState(Boolean(template.isFavorited));
  const [isCustomizing, startCustomize] = useTransition();
  const [isFavPending, startFav] = useTransition();

  const foldLabel = FOLD_META_BY_VALUE[template.fold]?.shortLabel ?? template.fold;
  const aspectStyle = {
    aspectRatio: `${template.widthMm} / ${template.heightMm}`,
  };

  function handleFavorite(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();

    const previous = favorited;
    const optimistic = !previous;
    setFavorited(optimistic);

    startFav(async () => {
      const result = await toggleTemplateFavoriteAction(template.id);
      if (!result.ok) {
        setFavorited(previous);
        if (result.unauthenticated) {
          toast.info("Sign in to save favourites");
          router.push(`/sign-in?redirect_url=${encodeURIComponent("/templates")}`);
          return;
        }
        toast.error(result.error);
        return;
      }
      setFavorited(result.data.favorited);
      onFavoriteChanged?.(template.id, result.data.favorited);
    });
  }

  function handleUse(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();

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
      toast.success("Template copied to your cards");
      router.push(`/editor/${result.data.cardId}`);
    });
  }

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card paper-shadow transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/35 hover:shadow-md"
    >
      {/* Live Document Preview Area */}
      <Link
        href={`/templates/${template.id}`}
        className="relative flex aspect-[4/4.4] items-center justify-center overflow-hidden bg-secondary/45 p-5"
      >
        <div
          style={aspectStyle}
          className="relative max-h-full max-w-full overflow-hidden rounded-md shadow-[0_14px_30px_-14px_rgba(28,25,23,0.28)] ring-1 ring-black/5 transition-transform duration-300 group-hover:scale-[1.03]"
        >
          <TemplateCanvasPreview
            content={template.coverPreview}
            widthMm={template.widthMm}
            heightMm={template.heightMm}
            thumbnailUrl={template.thumbnailUrl}
            alt={template.name}
          />
        </div>

        {/* Tier badge */}
        <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-1.5">
          {template.isPremium ? (
            <Badge className="bg-[#1C1917] text-[#F6E7C8] border-transparent text-[10px]">
              Premium
            </Badge>
          ) : (
            <Badge variant="outline" className="bg-white/90 text-[10px] backdrop-blur-xs">
              Free
            </Badge>
          )}
        </div>

        {/* Favourite toggle button */}
        <button
          type="button"
          onClick={handleFavorite}
          disabled={isFavPending}
          aria-label={favorited ? "Remove from favourites" : "Add to favourites"}
          aria-pressed={favorited}
          className={cn(
            "absolute top-3 right-3 inline-flex size-9 items-center justify-center rounded-full border bg-white/92 backdrop-blur-xs transition-all cursor-pointer hover:scale-105",
            favorited
              ? "border-primary/30 text-primary"
              : "border-border text-muted-foreground hover:text-foreground",
          )}
        >
          <Heart className={cn("size-4", favorited && "fill-primary")} />
        </button>

        {/* Hover action overlay */}
        <div className="absolute inset-x-3 bottom-3 flex items-center gap-2 opacity-0 translate-y-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-y-0">
          <Button
            type="button"
            size="sm"
            className="flex-1 shadow-sm"
            disabled={isCustomizing}
            onClick={handleUse}
          >
            {isCustomizing && <Loader2 className="size-3.5 animate-spin" />}
            Use template
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="icon-sm"
            className="bg-white/95 text-foreground shadow-sm hover:bg-white"
            aria-label={`Preview ${template.name}`}
          >
            <Eye className="size-3.5" />
          </Button>
        </div>
      </Link>

      {/* Metadata */}
      <div className="flex flex-1 flex-col justify-between gap-1.5 p-4">
        <div className="min-w-0">
          <Link
            href={`/templates/${template.id}`}
            className="block truncate text-sm font-semibold text-foreground transition-colors hover:text-primary"
          >
            {template.name}
          </Link>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">
            {getCategoryLabel(template.category)} · {foldLabel} · {template.orientation}
          </p>
        </div>
        <div className="flex items-center justify-between pt-1 text-[11px] text-muted-foreground">
          <span className="truncate">{template.authorName}</span>
          <span className="font-mono shrink-0">{template.pageCount}p</span>
        </div>
      </div>
    </motion.article>
  );
}
