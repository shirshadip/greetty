"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { DesktopEditorChrome } from "@/components/editor/desktop-editor-chrome";
import { ExportDialog } from "@/components/editor/export-dialog";
import { MobileEditorChrome } from "@/components/editor/mobile-editor-chrome";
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

export function EditorShell({ card }: { card: CardDetail }) {
  const hydratedCardIdRef = useRef<string | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [preview3D, setPreview3D] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  const hydrate = useEditorStore((s) => s.hydrate);
  const title = useEditorStore((s) => s.title);
  const pages = useEditorStore((s) => s.pages);
  const isDirty = useEditorStore((s) => s.isDirty);
  const cardId = useEditorStore((s) => s.cardId);
  const setSaveStatus = useEditorStore((s) => s.setSaveStatus);
  const markSaved = useEditorStore((s) => s.markSaved);

  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);
  const selectedId = useEditorStore((s) => s.selectedId);
  const deleteElement = useEditorStore((s) => s.deleteElement);
  const duplicateElement = useEditorStore((s) => s.duplicateElement);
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
      if (mod && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (mod && e.key.toLowerCase() === "d" && selectedId) {
        e.preventDefault();
        duplicateElement(selectedId);
        return;
      }
      if (e.key === "Escape") {
        if (preview3D) setPreview3D(false);
        else selectElement(null);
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
    deleteElement,
    duplicateElement,
    preview3D,
    redo,
    selectElement,
    undo,
    updateElement,
    selectedId,
  ]);

  const stageNode = preview3D ? <Preview3D /> : <CardCanvas />;

  return (
    <>
      <MobileEditorChrome
        canvas={stageNode}
        preview3D={preview3D}
        onTogglePreview={() => setPreview3D((v) => !v)}
        onShare={() => setExportOpen(true)}
      />
      <DesktopEditorChrome
        canvas={stageNode}
        preview3D={preview3D}
        onTogglePreview={() => setPreview3D((v) => !v)}
        onShare={() => setExportOpen(true)}
      />
      <ExportDialog open={exportOpen} onOpenChange={setExportOpen} />
    </>
  );
}
