"use client";

// Mobile docked bottom-tab + swipeable sheet architecture adapted from orcanva
// (MIT License, Copyright (c) 2026 OrcDev). See THIRD_PARTY_NOTICES.md.

import { useState } from "react";
import Link from "next/link";
import { Drawer } from "vaul";
import {
  ArrowLeft,
  Box,
  ImagePlus,
  Layers,
  LayoutGrid,
  Plus,
  Redo2,
  Share2,
  SlidersHorizontal,
  Undo2,
  X,
} from "lucide-react";
import { AddPanel } from "@/components/editor/panels/add-panel";
import { LayersPanel } from "@/components/editor/panels/layers-panel";
import { PropertiesPanel } from "@/components/editor/panels/properties-panel";
import { PageStrip } from "@/components/editor/page-strip";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/store/editor-store";

type MobileSheet = "add" | "edit" | "layers" | "pages" | "import" | null;

export function MobileEditorChrome({
  canvas,
  preview3D,
  onTogglePreview,
  onShare,
}: {
  canvas: React.ReactNode;
  preview3D: boolean;
  onTogglePreview: () => void;
  onShare: () => void;
}) {
  const [sheet, setSheet] = useState<MobileSheet>(null);

  const title = useEditorStore((s) => s.title);
  const saveStatus = useEditorStore((s) => s.saveStatus);
  const selectedId = useEditorStore((s) => s.selectedId);
  const canUndo = useEditorStore((s) => s.past.length > 0);
  const canRedo = useEditorStore((s) => s.future.length > 0);
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);

  const editLabel = selectedId ? "Edit" : "Page";

  const sheetTitle: Record<Exclude<MobileSheet, null>, string> = {
    add: "Add elements",
    edit: selectedId ? "Edit element" : "Page background",
    layers: "Layers",
    pages: "Pages & order",
    import: "Import photo",
  };

  const tabs: Array<{
    id: Exclude<MobileSheet, null>;
    label: string;
    icon: typeof Plus;
  }> = [
    { id: "add", label: "Add", icon: Plus },
    { id: "edit", label: editLabel, icon: SlidersHorizontal },
    { id: "layers", label: "Layers", icon: Layers },
    { id: "pages", label: "Pages", icon: LayoutGrid },
    { id: "import", label: "Import", icon: ImagePlus },
  ];

  const statusColor =
    saveStatus === "saving"
      ? "bg-amber-500 animate-pulse"
      : saveStatus === "error"
        ? "bg-destructive"
        : "bg-emerald-500";

  return (
    <div className="flex h-[100dvh] w-full flex-col overflow-hidden overscroll-none bg-background md:hidden">
      {/* Sticky Top Bar (safe-area aware) */}
      <header className="flex shrink-0 items-center justify-between gap-1 border-b border-border bg-card px-2 pt-[max(0.375rem,env(safe-area-inset-top))] pb-1.5">
        <div className="flex min-w-0 flex-1 items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="size-11 shrink-0"
            aria-label="Back to dashboard"
            asChild
          >
            <Link href="/dashboard">
              <ArrowLeft className="size-5" />
            </Link>
          </Button>
          <div className="min-w-0 flex items-center gap-2">
            <span className="truncate text-sm font-semibold text-foreground">
              {title}
            </span>
            <span
              aria-label={`Save status: ${saveStatus}`}
              className={cn("size-2 shrink-0 rounded-full", statusColor)}
            />
          </div>
        </div>

        <div className="flex shrink-0 items-center">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-11"
            aria-label="Undo"
            disabled={!canUndo}
            onClick={undo}
          >
            <Undo2 className="size-5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-11"
            aria-label="Redo"
            disabled={!canRedo}
            onClick={redo}
          >
            <Redo2 className="size-5" />
          </Button>
          <Button
            type="button"
            variant={preview3D ? "default" : "ghost"}
            size="icon"
            className="size-11"
            aria-label={preview3D ? "Back to 2D editor" : "Open 3D preview"}
            aria-pressed={preview3D}
            onClick={onTogglePreview}
          >
            <Box className="size-5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-11 text-primary"
            aria-label="Export and share card"
            onClick={onShare}
          >
            <Share2 className="size-5" />
          </Button>
        </div>
      </header>

      {/* Full-screen Canvas */}
      <main className="relative min-h-0 flex-1">{canvas}</main>

      {/* Compact Horizontal Page Strip */}
      <div className="shrink-0 border-t border-border bg-card/95 backdrop-blur-xs">
        <PageStrip compact />
      </div>

      {/* Bottom Tab Bar (safe-area aware, >=48px targets) */}
      <nav
        aria-label="Editor tools"
        className="grid shrink-0 grid-cols-5 border-t border-border bg-card px-1 pt-1 pb-[max(0.375rem,env(safe-area-inset-bottom))]"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = sheet === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSheet(active ? null : tab.id)}
              aria-pressed={active}
              className={cn(
                "flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-medium transition-colors cursor-pointer",
                active
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground active:bg-secondary",
              )}
            >
              <Icon className="size-5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Swipeable Vaul Bottom Sheet */}
      <Drawer.Root
        open={sheet !== null}
        onOpenChange={(open) => {
          if (!open) setSheet(null);
        }}
        modal={false}
      >
        <Drawer.Portal>
          <Drawer.Content
            className="fixed inset-x-0 bottom-0 z-50 flex max-h-[68dvh] flex-col rounded-t-3xl border-t border-border bg-card outline-none paper-shadow-lg pb-[max(1rem,env(safe-area-inset-bottom))] md:hidden"
          >
            {/* Drag handle */}
            <div className="mx-auto mt-2.5 h-1.5 w-12 shrink-0 rounded-full bg-border" />

            <div className="flex shrink-0 items-center justify-between border-b border-border px-4 py-3">
              <Drawer.Title className="text-sm font-semibold text-foreground">
                {sheet ? sheetTitle[sheet] : ""}
              </Drawer.Title>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="size-9"
                aria-label="Close sheet"
                onClick={() => setSheet(null)}
              >
                <X className="size-4" />
              </Button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              {sheet === "add" && <AddPanel onAfterAdd={() => setSheet(null)} />}
              {sheet === "import" && (
                <AddPanel mode="import" onAfterAdd={() => setSheet(null)} />
              )}
              {sheet === "edit" && <PropertiesPanel />}
              {sheet === "layers" && (
                <LayersPanel onSelect={() => setSheet("edit")} />
              )}
              {sheet === "pages" && (
                <div className="space-y-3">
                  <PageStrip />
                  <p className="text-xs text-muted-foreground">
                    Use the controls above to add, duplicate, reorder, or remove panels.
                  </p>
                </div>
              )}
            </div>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    </div>
  );
}
