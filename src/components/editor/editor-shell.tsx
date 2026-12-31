"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { DesktopEditorChrome } from "@/components/editor/desktop-editor-chrome";
import { ExportDialog } from "@/components/editor/export-dialog";
import {
  MobileEditorChrome,
  type MobileSheet,
} from "@/components/editor/mobile-editor-chrome";
import { TextEditDialog } from "@/components/editor/text-edit-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useEditorStore } from "@/store/editor-store";
import type { CardDetail } from "@/types/card";

const CardCanvas = dynamic(
  () => import("@/components/editor/card-canvas").then((m) => m.CardCanvas),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center craft-grid text-xs text-muted-foreground">
        Loading canvas...
      </div>
    ),
  },
);

// Lazy-load Three.js 3D preview only when toggled on
const Preview3D = dynamic(
  () => import("@/components/editor/preview-3d").then((m) => m.Preview3D),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center craft-grid text-xs text-muted-foreground">
        Loading 3D preview...
      </div>
    ),
  },
);

function RenameCardModal({
  open,
  initialTitle,
  onOpenChange,
  onSave,
}: {
  open: boolean;
  initialTitle: string;
  onOpenChange: (open: boolean) => void;
  onSave: (title: string) => void;
}) {
  const [draft, setDraft] = useState(initialTitle);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-4 max-w-sm translate-y-0 sm:top-[25%]">
        <DialogHeader>
          <DialogTitle>Rename card</DialogTitle>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSave(draft.trim() || "Untitled card");
            onOpenChange(false);
          }}
          className="space-y-4"
        >
          <Input
            autoFocus
            value={draft}
            maxLength={120}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Card title"
            aria-label="Card title"
          />
          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit">Save</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function EditorShell({ card }: { card: CardDetail }) {
  const router = useRouter();
  const hydratedCardIdRef = useRef<string | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hasOverlayHistoryRef = useRef(false);

  const [preview3D, setPreview3D] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);
  const [mobileSheet, setMobileSheet] = useState<MobileSheet>(null);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);

  const hydrate = useEditorStore((s) => s.hydrate);
  const title = useEditorStore((s) => s.title);
  const pages = useEditorStore((s) => s.pages);
  const isDirty = useEditorStore((s) => s.isDirty);
  const cardId = useEditorStore((s) => s.cardId);
  const setTitle = useEditorStore((s) => s.setTitle);
  const setSaveStatus = useEditorStore((s) => s.setSaveStatus);
  const markSaved = useEditorStore((s) => s.markSaved);

  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);
  const selectedId = useEditorStore((s) => s.selectedId);
  const deleteElement = useEditorStore((s) => s.deleteElement);
  const duplicateElement = useEditorStore((s) => s.duplicateElement);
  const copyElement = useEditorStore((s) => s.copyElement);
  const cutElement = useEditorStore((s) => s.cutElement);
  const pasteElement = useEditorStore((s) => s.pasteElement);
  const selectElement = useEditorStore((s) => s.selectElement);
  const updateElement = useEditorStore((s) => s.updateElement);

  // Hydrate Zustand store once per cardId
  useEffect(() => {
    if (hydratedCardIdRef.current !== card.id) {
      hydratedCardIdRef.current = card.id;
      hydrate(card);
    }
  }, [card, hydrate]);

  // Debounced autosave to Neon Postgres
  useEffect(() => {
    if (!isDirty || !cardId) return;

    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(async () => {
      setSaveStatus("saving");
      try {
        const res = await fetch(`/api/cards/${cardId}/pages`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: title.trim() || "Untitled card",
            pages: pages.map((p, index) => ({
              id: p.id,
              position: index,
              role: p.role,
              content: p.content,
            })),
          }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        markSaved();
      } catch {
        setSaveStatus("error");
      }
    }, 1100);

    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [cardId, isDirty, markSaved, pages, setSaveStatus, title]);

  // Step backward through open UI state before leaving the editor route.
  const stepBackOneState = useCallback((): boolean => {
    if (renameOpen) {
      setRenameOpen(false);
      return true;
    }
    if (exportOpen) {
      setExportOpen(false);
      return true;
    }
    if (editingTextId) {
      setEditingTextId(null);
      return true;
    }
    if (mobileSheet) {
      setMobileSheet(null);
      return true;
    }
    if (preview3D) {
      setPreview3D(false);
      return true;
    }
    if (selectedId) {
      selectElement(null);
      return true;
    }
    return false;
  }, [editingTextId, exportOpen, mobileSheet, preview3D, renameOpen, selectElement, selectedId]);

  const handleBack = useCallback(() => {
    if (stepBackOneState()) return;
    if (typeof window !== "undefined") {
      const sameOriginReferrer =
        document.referrer &&
        document.referrer.startsWith(window.location.origin);
      if (window.history.length > 1 && sameOriginReferrer) {
        router.back();
        return;
      }
    }
    router.push("/dashboard");
  }, [router, stepBackOneState]);

  const hasOpenOverlay =
    renameOpen || exportOpen || Boolean(editingTextId) || Boolean(mobileSheet) || preview3D;

  // Keep phone hardware/browser Back button inside the editor when an overlay, sheet, or 3D preview is open.
  useEffect(() => {
    if (hasOpenOverlay && !hasOverlayHistoryRef.current) {
      window.history.pushState({ greettyEditorOverlay: true }, "");
      hasOverlayHistoryRef.current = true;
    } else if (!hasOpenOverlay) {
      hasOverlayHistoryRef.current = false;
    }
  }, [hasOpenOverlay]);

  useEffect(() => {
    function onPopState() {
      if (stepBackOneState()) {
        hasOverlayHistoryRef.current = false;
      }
    }
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [stepBackOneState]);

  const backLabel = renameOpen
    ? "Close rename dialog"
    : exportOpen
      ? "Close export dialog"
      : editingTextId
        ? "Close text editor"
        : mobileSheet
          ? "Close tool panel"
          : preview3D
            ? "Back to 2D editor"
            : selectedId
              ? "Deselect element"
              : "Go back";

  // Keyboard shortcuts
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable;
      if (isTyping) return;

      const mod = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();
      if (mod && key === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (mod && key === "c" && selectedId && !preview3D) {
        e.preventDefault();
        if (copyElement(selectedId)) toast.success("Copied");
        return;
      }
      if (mod && key === "x" && selectedId && !preview3D) {
        e.preventDefault();
        if (cutElement(selectedId)) toast.success("Cut — switch page or press Ctrl+V");
        return;
      }
      if (mod && key === "v" && !preview3D) {
        if (useEditorStore.getState().clipboard) {
          e.preventDefault();
          if (pasteElement()) toast.success("Pasted");
        }
        return;
      }
      if (mod && key === "d" && selectedId) {
        e.preventDefault();
        duplicateElement(selectedId);
        return;
      }
      if (e.key === "Escape") {
        stepBackOneState();
        return;
      }
      if ((e.key === "Delete" || e.key === "Backspace") && selectedId && !preview3D) {
        e.preventDefault();
        deleteElement(selectedId);
        return;
      }
      if (
        selectedId &&
        !preview3D &&
        ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)
      ) {
        const active = useEditorStore
          .getState()
          .pages.find((p) => p.id === useEditorStore.getState().activePageId);
        const el = active?.content.elements.find((item) => item.id === selectedId);
        if (!el || el.locked) return;
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        updateElement(selectedId, {
          x:
            el.x +
            (e.key === "ArrowRight" ? step : e.key === "ArrowLeft" ? -step : 0),
          y:
            el.y +
            (e.key === "ArrowDown" ? step : e.key === "ArrowUp" ? -step : 0),
        });
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    copyElement,
    cutElement,
    deleteElement,
    duplicateElement,
    pasteElement,
    preview3D,
    redo,
    stepBackOneState,
    undo,
    updateElement,
    selectedId,
  ]);

  const stageNode = preview3D ? (
    <Preview3D />
  ) : (
    <CardCanvas onEditText={(id) => setEditingTextId(id)} />
  );

  return (
    <>
      <MobileEditorChrome
        canvas={stageNode}
        preview3D={preview3D}
        sheet={mobileSheet}
        onSheetChange={setMobileSheet}
        onTogglePreview={() => setPreview3D((v) => !v)}
        onShare={() => setExportOpen(true)}
        onBack={handleBack}
        backLabel={backLabel}
        onRenameCard={() => setRenameOpen(true)}
        onEditText={(id) => setEditingTextId(id)}
      />
      <DesktopEditorChrome
        canvas={stageNode}
        preview3D={preview3D}
        onTogglePreview={() => setPreview3D((v) => !v)}
        onShare={() => setExportOpen(true)}
        onBack={handleBack}
        backLabel={backLabel}
        onEditText={(id) => setEditingTextId(id)}
      />
      <RenameCardModal
        key={renameOpen ? title : "closed"}
        open={renameOpen}
        initialTitle={title}
        onOpenChange={setRenameOpen}
        onSave={(next) => {
          setTitle(next);
          toast.success("Card renamed");
        }}
      />
      <TextEditDialog
        elementId={editingTextId}
        onClose={() => setEditingTextId(null)}
      />
      <ExportDialog open={exportOpen} onOpenChange={setExportOpen} />
    </>
  );
}
