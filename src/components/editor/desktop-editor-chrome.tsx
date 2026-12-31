"use client";

// Toolbar & panel layout adapted from orcanva (MIT License, Copyright (c) 2026 OrcDev)
// See THIRD_PARTY_NOTICES.md for attribution.

import { useState } from "react";
import {
  ArrowLeft,
  Box,
  Layers,
  Minus,
  Plus,
  Redo2,
  Share2,
  Undo2,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { AddPanel } from "@/components/editor/panels/add-panel";
import { LayersPanel } from "@/components/editor/panels/layers-panel";
import { PropertiesPanel } from "@/components/editor/panels/properties-panel";
import { PageStrip } from "@/components/editor/page-strip";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/store/editor-store";

export function DesktopEditorChrome({
  canvas,
  preview3D,
  onTogglePreview,
  onShare,
  onBack,
  backLabel,
  onEditText,
}: {
  canvas: React.ReactNode;
  preview3D: boolean;
  onTogglePreview: () => void;
  onShare: () => void;
  onBack: () => void;
  backLabel: string;
  onEditText: (elementId: string) => void;
}) {
  const [leftTab, setLeftTab] = useState<"add" | "layers">("add");

  const title = useEditorStore((s) => s.title);
  const saveStatus = useEditorStore((s) => s.saveStatus);
  const zoom = useEditorStore((s) => s.zoom);
  const canUndo = useEditorStore((s) => s.past.length > 0);
  const canRedo = useEditorStore((s) => s.future.length > 0);

  const setTitle = useEditorStore((s) => s.setTitle);
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);
  const setZoom = useEditorStore((s) => s.setZoom);
  const setPan = useEditorStore((s) => s.setPan);

  const saveLabel =
    saveStatus === "saving"
      ? "Saving..."
      : saveStatus === "error"
        ? "Save failed"
        : saveStatus === "saved"
          ? "Saved"
          : "Unsaved changes";

  return (
    <div className="hidden h-screen w-full flex-col overflow-hidden bg-background md:flex">
      {/* Top Toolbar */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-border bg-card px-4">
        <div className="flex min-w-0 items-center gap-3">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={backLabel}
            onClick={onBack}
          >
            <ArrowLeft className="size-4" />
          </Button>
          <BrandLogo showWordmark={false} href="/dashboard" />
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={120}
            aria-label="Card title"
            className="h-8 w-56 border-transparent bg-transparent font-semibold hover:border-border focus-visible:border-ring focus-visible:bg-background"
          />
          <span
            className={cn(
              "text-xs",
              saveStatus === "error"
                ? "text-destructive"
                : "text-muted-foreground",
            )}
          >
            {saveLabel}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Undo"
            disabled={!canUndo}
            onClick={undo}
          >
            <Undo2 className="size-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Redo"
            disabled={!canRedo}
            onClick={redo}
          >
            <Redo2 className="size-4" />
          </Button>

          <div className="mx-2 h-5 w-px bg-border" />

          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Zoom out"
            onClick={() => setZoom(zoom * 0.85)}
          >
            <Minus className="size-3.5" />
          </Button>
          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setPan({ x: 0, y: 0 });
            }}
            className="min-w-12 rounded-md px-1.5 py-1 font-mono text-xs text-muted-foreground hover:bg-secondary hover:text-foreground cursor-pointer"
          >
            {Math.round(zoom * 100)}%
          </button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Zoom in"
            onClick={() => setZoom(zoom * 1.15)}
          >
            <Plus className="size-3.5" />
          </Button>

          <div className="mx-2 h-5 w-px bg-border" />

          <Button
            type="button"
            variant={preview3D ? "default" : "outline"}
            size="sm"
            aria-pressed={preview3D}
            onClick={onTogglePreview}
          >
            <Box className="size-3.5" />
            {preview3D ? "Back to editing" : "3D preview"}
          </Button>

          <Button type="button" size="sm" onClick={onShare}>
            <Share2 className="size-3.5" />
            Export &amp; share
          </Button>
        </div>
      </header>

      {/* Main 3-column Studio */}
      <div className="flex min-h-0 flex-1">
        {/* Left Tools Rail + Panel */}
        <aside className="flex w-72 shrink-0 flex-col border-r border-border bg-card">
          <div className="grid grid-cols-2 border-b border-border p-1.5 gap-1">
            <button
              type="button"
              onClick={() => setLeftTab("add")}
              className={cn(
                "flex min-h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer",
                leftTab === "add"
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:bg-secondary",
              )}
            >
              <Plus className="size-3.5" />
              Add
            </button>
            <button
              type="button"
              onClick={() => setLeftTab("layers")}
              className={cn(
                "flex min-h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer",
                leftTab === "layers"
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:bg-secondary",
              )}
            >
              <Layers className="size-3.5" />
              Layers
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            {leftTab === "add" ? <AddPanel /> : <LayersPanel />}
          </div>
        </aside>

        {/* Center Canvas */}
        <main className="relative min-w-0 flex-1">{canvas}</main>

        {/* Right Properties Panel */}
        <aside className="flex w-72 shrink-0 flex-col border-l border-border bg-card">
          <div className="border-b border-border px-4 py-3 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Properties
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            <PropertiesPanel onEditText={onEditText} />
          </div>
        </aside>
      </div>

      {/* Bottom Page Strip */}
      <footer className="shrink-0 border-t border-border bg-card">
        <PageStrip />
      </footer>
    </div>
  );
}
