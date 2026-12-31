"use client";

// Mobile docked bottom-tab + swipeable sheet architecture adapted from orcanva
// (MIT License, Copyright (c) 2026 OrcDev). See THIRD_PARTY_NOTICES.md.

import { Drawer } from "vaul";
import {
  ArrowLeft,
  Box,
  ClipboardPaste,
  Copy,
  ImagePlus,
  Layers,
  LayoutGrid,
  Pencil,
  Plus,
  Redo2,
  Scissors,
  Share2,
  SlidersHorizontal,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { AddPanel } from "@/components/editor/panels/add-panel";
import { LayersPanel } from "@/components/editor/panels/layers-panel";
import { PropertiesPanel } from "@/components/editor/panels/properties-panel";
import { PageStrip } from "@/components/editor/page-strip";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/store/editor-store";

export type MobileSheet = "add" | "edit" | "layers" | "pages" | "import" | null;

export function MobileEditorChrome({
  canvas,
  preview3D,
  sheet,
  onSheetChange,
  onTogglePreview,
  onShare,
  onBack,
  backLabel,
  onRenameCard,
  onEditText,
}: {
  canvas: React.ReactNode;
  preview3D: boolean;
  sheet: MobileSheet;
  onSheetChange: (next: MobileSheet) => void;
  onTogglePreview: () => void;
  onShare: () => void;
  onBack: () => void;
  backLabel: string;
  onRenameCard: () => void;
  onEditText: (elementId: string) => void;
}) {
  const title = useEditorStore((s) => s.title);
  const saveStatus = useEditorStore((s) => s.saveStatus);
  const pages = useEditorStore((s) => s.pages);
  const activePageId = useEditorStore((s) => s.activePageId);
  const selectedId = useEditorStore((s) => s.selectedId);
  const clipboard = useEditorStore((s) => s.clipboard);
  const canUndo = useEditorStore((s) => s.past.length > 0);
  const canRedo = useEditorStore((s) => s.future.length > 0);
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);
  const copyElement = useEditorStore((s) => s.copyElement);
  const cutElement = useEditorStore((s) => s.cutElement);
  const pasteElement = useEditorStore((s) => s.pasteElement);
  const deleteElement = useEditorStore((s) => s.deleteElement);

  const activePage = pages.find((p) => p.id === activePageId);
  const selectedElement = selectedId
    ? activePage?.content.elements.find((el) => el.id === selectedId) ?? null
    : null;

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
      {/* Sticky Top Bar (safe-area aware, back steps through previous state) */}
      <header className="flex shrink-0 items-center justify-between gap-1 border-b border-border bg-card px-1.5 pt-[max(0.375rem,env(safe-area-inset-top))] pb-1.5">
        <div className="flex min-w-0 flex-1 items-center gap-0.5">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-10 shrink-0"
            aria-label={backLabel}
            onClick={onBack}
          >
            <ArrowLeft className="size-5" />
          </Button>
          <button
            type="button"
            onClick={onRenameCard}
            aria-label={`Rename card: ${title}`}
            className="flex min-w-0 flex-1 items-center gap-1.5 rounded-lg px-1.5 py-1.5 text-left active:bg-secondary cursor-pointer"
          >
            <span className="truncate text-sm font-semibold text-foreground">
              {title}
            </span>
            <Pencil className="size-3 shrink-0 text-muted-foreground" />
            <span
              aria-label={`Save status: ${saveStatus}`}
              className={cn("size-2 shrink-0 rounded-full", statusColor)}
            />
          </button>
        </div>

        <div className="flex shrink-0 items-center">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-10"
            aria-label="Undo"
            disabled={!canUndo}
            onClick={undo}
          >
            <Undo2 className="size-4.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-10"
            aria-label="Redo"
            disabled={!canRedo}
            onClick={redo}
          >
            <Redo2 className="size-4.5" />
          </Button>
          <Button
            type="button"
            variant={preview3D ? "default" : "ghost"}
            size="icon"
            className="size-10"
            aria-label={preview3D ? "Back to 2D editor" : "Open 3D preview"}
            aria-pressed={preview3D}
            onClick={onTogglePreview}
          >
            <Box className="size-4.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-10 text-primary"
            aria-label="Export and share card"
            onClick={onShare}
          >
            <Share2 className="size-4.5" />
          </Button>
        </div>
      </header>

      {/* Full-screen Canvas */}
      <main className="relative min-h-0 flex-1">{canvas}</main>

      {/* One-tap selection / clipboard bar on mobile */}
      {!preview3D && (selectedElement || clipboard) && (
        <div className="flex shrink-0 items-center gap-1.5 overflow-x-auto border-t border-border bg-card px-2 py-1.5">
          {selectedElement?.type === "text" && (
            <Button
              type="button"
              size="sm"
              className="min-h-9 shrink-0 gap-1.5 px-3 text-xs"
              onClick={() => onEditText(selectedElement.id)}
            >
              <Pencil className="size-3.5" />
              Edit text
            </Button>
          )}
          {selectedElement && (
            <>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-9 shrink-0 gap-1 px-2.5 text-xs"
                onClick={() => {
                  if (cutElement(selectedElement.id)) {
                    toast.success("Cut — switch page or tap Paste");
                  }
                }}
              >
                <Scissors className="size-3.5" />
                Cut
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-9 shrink-0 gap-1 px-2.5 text-xs"
                onClick={() => {
                  if (copyElement(selectedElement.id)) toast.success("Copied");
                }}
              >
                <Copy className="size-3.5" />
                Copy
              </Button>
            </>
          )}
          {clipboard && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="min-h-9 shrink-0 gap-1 px-2.5 text-xs"
              onClick={() => {
                if (pasteElement()) toast.success("Pasted");
              }}
            >
              <ClipboardPaste className="size-3.5" />
              Paste
            </Button>
          )}
          {selectedElement && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="ml-auto min-h-9 shrink-0 gap-1 px-2.5 text-xs text-destructive hover:text-destructive"
              onClick={() => deleteElement(selectedElement.id)}
              aria-label="Delete selected element"
            >
              <Trash2 className="size-3.5" />
              Delete
            </Button>
          )}
        </div>
      )}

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
              onClick={() => onSheetChange(active ? null : tab.id)}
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
          if (!open) onSheetChange(null);
        }}
        modal={false}
      >
        <Drawer.Portal>
          <Drawer.Content
            aria-describedby={undefined}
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
                onClick={() => onSheetChange(null)}
              >
                <X className="size-4" />
              </Button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              {sheet === "add" && (
                <AddPanel onAfterAdd={() => onSheetChange(null)} />
              )}
              {sheet === "import" && (
                <AddPanel mode="import" onAfterAdd={() => onSheetChange(null)} />
              )}
              {sheet === "edit" && (
                <PropertiesPanel
                  onEditText={(id) => {
                    onSheetChange(null);
                    onEditText(id);
                  }}
                />
              )}
              {sheet === "layers" && (
                <LayersPanel onSelect={() => onSheetChange("edit")} />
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
