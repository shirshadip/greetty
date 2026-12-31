"use client";

// Adapted from orcanva (MIT License, Copyright (c) 2026 OrcDev)
// See THIRD_PARTY_NOTICES.md for attribution.

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Copy, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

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
  const canDelete = pages.length > 1;

  const confirmIndex = confirmDeleteId
    ? pages.findIndex((p) => p.id === confirmDeleteId)
    : -1;
  const confirmPage = confirmIndex >= 0 ? pages[confirmIndex] : null;

  function performDelete(pageId: string) {
    deletePage(pageId);
    setConfirmDeleteId(null);
    toast.success("Page deleted", {
      action: {
        label: "Undo",
        onClick: () => useEditorStore.getState().undo(),
      },
    });
  }

  function requestDelete(pageId: string) {
    if (pages.length <= 1) return;
    const target = pages.find((p) => p.id === pageId);
    if (!target) return;
    if ((target.content.elements?.length ?? 0) === 0) {
      performDelete(pageId);
      return;
    }
    setConfirmDeleteId(pageId);
  }

  return (
    <>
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
              <div key={page.id} className="group relative shrink-0">
                <button
                  ref={isActive ? activeRef : undefined}
                  type="button"
                  onClick={() => setActivePage(page.id)}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "flex flex-col items-center gap-1 rounded-xl border px-2 py-1.5 transition-all cursor-pointer",
                    isActive
                      ? "border-primary bg-accent/50 ring-1 ring-primary/30"
                      : "border-border bg-card hover:border-primary/40",
                  )}
                >
                  <span
                    className="flex items-center justify-center rounded border border-border/80 text-[10px] font-mono text-muted-foreground shadow-xs"
                    style={{ width: tileW, height: tileH, ...bgStyle }}
                  >
                    {page.content.elements.length > 0
                      ? page.content.elements.length
                      : index + 1}
                  </span>
                  {!compact && (
                    <span className="max-w-[78px] truncate text-[10px] font-medium text-foreground">
                      {PAGE_ROLE_LABELS[page.role]}
                    </span>
                  )}
                </button>

                {!compact && canDelete && (
                  <button
                    type="button"
                    aria-label={`Delete page ${index + 1}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      requestDelete(page.id);
                    }}
                    className={cn(
                      "absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-xs transition-opacity hover:border-destructive hover:bg-destructive hover:text-destructive-foreground cursor-pointer",
                      isActive
                        ? "opacity-100"
                        : "opacity-100 md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100",
                    )}
                  >
                    <X className="size-3" />
                  </button>
                )}
              </div>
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

          {compact && activePageId && (
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              className="size-10 text-destructive hover:text-destructive"
              aria-label="Delete active page"
              disabled={!canDelete}
              onClick={() => requestDelete(activePageId)}
            >
              <Trash2 className="size-4" />
            </Button>
          )}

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
                aria-label="Delete active page"
                disabled={!canDelete}
                onClick={() => requestDelete(activePageId)}
                className="text-destructive hover:text-destructive"
              >
                <Trash2 className="size-3.5" />
              </Button>
            </>
          )}
        </div>
      </div>

      <Dialog
        open={Boolean(confirmPage)}
        onOpenChange={(open) => {
          if (!open) setConfirmDeleteId(null);
        }}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>
              Delete page {confirmIndex + 1}?
            </DialogTitle>
            <DialogDescription>
              {confirmPage
                ? `This ${PAGE_ROLE_LABELS[confirmPage.role].toLowerCase()} has ${confirmPage.content.elements.length} ${confirmPage.content.elements.length === 1 ? "element" : "elements"}. You can still use Undo right after deleting.`
                : ""}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setConfirmDeleteId(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                if (confirmPage) performDelete(confirmPage.id);
              }}
            >
              <Trash2 className="size-4" />
              Delete page
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
