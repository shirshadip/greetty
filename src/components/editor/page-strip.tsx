"use client";

// Adapted from orcanva (MIT License, Copyright (c) 2026 OrcDev)
// See THIRD_PARTY_NOTICES.md for attribution.

import { useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, Copy, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PAGE_ROLE_LABELS } from "@/lib/cards";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/store/editor-store";

export function PageStrip({ compact = false }: { compact?: boolean }) {
  const pages = useEditorStore((s) => s.pages);
  const activePageId = useEditorStore((s) => s.activePageId);
  const widthMm = useEditorStore((s) => s.widthMm);
  const heightMm = useEditorStore((s) => s.heightMm);
  const setActivePage = useEditorStore((s) => s.setActivePage);
  const addPage = useEditorStore((s) => s.addPage);
  const duplicatePage = useEditorStore((s) => s.duplicatePage);
  const movePage = useEditorStore((s) => s.movePage);
  const deletePage = useEditorStore((s) => s.deletePage);

  const activeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    activeRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
      inline: "center",
    });
  }, [activePageId]);

  const aspect = widthMm / Math.max(1, heightMm);
  const tileH = compact ? 38 : 48;
  const tileW = Math.max(28, Math.min(84, Math.round(tileH * aspect)));
  const activeIdx = pages.findIndex((p) => p.id === activePageId);

  return (
    <div className="flex items-center gap-2 overflow-x-auto px-3 py-2">
      <div className="flex items-center gap-2">
        {pages.map((page, index) => {
          const isActive = page.id === activePageId;
          const gradient = page.content.backgroundGradient;
          const bgStyle = gradient
            ? {
                backgroundImage: `linear-gradient(${gradient.angle}deg, ${gradient.from}, ${gradient.to})`,
              }
            : { backgroundColor: page.content.background || "#FFFFFF" };

          return (
            <button
              key={page.id}
              ref={isActive ? activeRef : undefined}
              type="button"
              onClick={() => setActivePage(page.id)}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "group flex shrink-0 flex-col items-center gap-1 rounded-xl border px-2 py-1.5 transition-all cursor-pointer",
                isActive
                  ? "border-primary bg-accent/50 ring-1 ring-primary/30"
                  : "border-border bg-card hover:border-primary/40",
              )}
            >
              <span
                className="flex items-center justify-center rounded border border-border/80 shadow-xs text-[10px] font-mono text-muted-foreground"
                style={{ width: tileW, height: tileH, ...bgStyle }}
              >
                {page.content.elements.length > 0 ? page.content.elements.length : index + 1}
              </span>
              {!compact && (
                <span className="max-w-[78px] truncate text-[10px] font-medium text-foreground">
                  {PAGE_ROLE_LABELS[page.role]}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="flex shrink-0 items-center gap-1 border-l border-border pl-2">
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          className={compact ? "size-10" : "size-8"}
          aria-label="Add page"
          disabled={pages.length >= 12}
          onClick={() => addPage("inside")}
        >
          <Plus className="size-4" />
        </Button>

        {!compact && activePageId && (
          <>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Move page left"
              disabled={activeIdx <= 0}
              onClick={() => movePage(activePageId, "left")}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Move page right"
              disabled={activeIdx === -1 || activeIdx >= pages.length - 1}
              onClick={() => movePage(activePageId, "right")}
            >
              <ChevronRight className="size-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Duplicate page"
              disabled={pages.length >= 12}
              onClick={() => duplicatePage(activePageId)}
            >
              <Copy className="size-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Delete page"
              disabled={pages.length <= 1}
              onClick={() => deletePage(activePageId)}
              className="text-destructive hover:text-destructive"
            >
              <Trash2 className="size-3.5" />
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
