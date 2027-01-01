"use client";

import Link from "next/link";
import { motion } from "motion/react";
import {
  Copy,
  ExternalLink,
  Globe,
  Lock,
  MoreHorizontal,
  PencilLine,
  SquarePen,
  Trash2,
} from "lucide-react";
import { FoldPreview } from "@/components/fold-preview";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  FOLD_META_BY_VALUE,
  formatCardDimensions,
  getCardCoverAccent,
} from "@/lib/cards";
import { cn, formatRelativeDate } from "@/lib/utils";
import type { CardSummary } from "@/types/card";

interface CardTileProps {
  card: CardSummary;
  onRename: (card: CardSummary) => void;
  onDuplicate: (card: CardSummary) => void;
  onDelete: (card: CardSummary) => void;
  isBusy?: boolean;
}

export function CardTile({
  card,
  onRename,
  onDuplicate,
  onDelete,
  isBusy,
}: CardTileProps) {
  const accent = getCardCoverAccent(card.id);
  const foldMeta = FOLD_META_BY_VALUE[card.fold];

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.22 }}
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card paper-shadow transition-all hover:border-primary/35 hover:shadow-md",
        isBusy && "pointer-events-none opacity-65",
      )}
    >
      {/* Tactile Card Preview Surface */}
      <Link
        href={`/editor/${card.id}`}
        className={cn(
          "relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-gradient-to-br p-6 transition-transform",
          accent.surface,
        )}
      >
        <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-1.5">
          <Badge
            variant="outline"
            className="border-white/70 bg-white/85 text-[10px] font-semibold text-stone-700 backdrop-blur-xs"
          >
            {foldMeta.shortLabel}
          </Badge>
        </div>

        <div className="pointer-events-none absolute top-3 right-3">
          {card.isPublic ? (
            <Badge variant="success" className="gap-1 bg-white/90 text-[10px]">
              <Globe className="size-2.5" />
              Public
            </Badge>
          ) : (
            <span
              title="Private card"
              className="inline-flex size-6 items-center justify-center rounded-full bg-white/80 text-stone-600 backdrop-blur-xs"
            >
              <Lock className="size-3" />
            </span>
          )}
        </div>

        {/* Mock paper card thumbnail */}
        <div className="relative flex flex-col items-center gap-2 rounded-xl border border-white/80 bg-white/85 px-6 py-5 shadow-[0_14px_28px_-14px_rgba(28,25,23,0.22)] transition-transform duration-300 group-hover:-translate-y-1 group-hover:rotate-[-1.2deg]">
          <FoldPreview fold={card.fold} accent={accent.ribbon} className="h-12 w-20" />
          <span
            className="h-1 w-8 rounded-full opacity-70"
            style={{ backgroundColor: accent.ribbon }}
          />
          <span
            className="max-w-[140px] truncate text-center font-[family-name:var(--font-fraunces)] text-xs font-medium"
            style={{ color: accent.ink }}
          >
            {card.title}
          </span>
        </div>

        {/* Hover CTA overlay pill */}
        <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-foreground/90 px-3 py-1 text-[11px] font-medium text-background shadow-sm">
            <SquarePen className="size-3" />
            Open studio
          </span>
        </div>
      </Link>

      {/* Metadata & Actions */}
      <div className="flex flex-1 flex-col justify-between gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <Link
              href={`/editor/${card.id}`}
              className="block truncate text-sm font-semibold text-foreground transition-colors hover:text-primary"
            >
              {card.title}
            </Link>
            <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">
              {formatCardDimensions(card.widthMm, card.heightMm)} · {card.pageCount}{" "}
              {card.pageCount === 1 ? "page" : "pages"}
            </p>
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon-sm"
                className="-mr-1 shrink-0 text-muted-foreground hover:text-foreground"
                aria-label={`Actions for ${card.title}`}
              >
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <Link href={`/editor/${card.id}`}>
                  <SquarePen className="size-4" />
                  Open in editor
                </Link>
              </DropdownMenuItem>
              {card.isPublic && (
                <DropdownMenuItem asChild>
                  <Link
                    href={`/c/${card.shareSlug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <ExternalLink className="size-4" />
                    Open public preview
                  </Link>
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onSelect={() => onRename(card)}>
                <PencilLine className="size-4" />
                Rename
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => onDuplicate(card)}>
                <Copy className="size-4" />
                Duplicate
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                onSelect={() => onDelete(card)}
              >
                <Trash2 className="size-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="flex items-center justify-between pt-1 text-[11px] text-muted-foreground">
          <span>Edited {formatRelativeDate(card.updatedAt)}</span>
        </div>
      </div>
    </motion.article>
  );
}
