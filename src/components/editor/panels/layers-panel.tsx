"use client";

// Adapted from orcanva (MIT License, Copyright (c) 2026 OrcDev)
// See THIRD_PARTY_NOTICES.md for attribution.

import { useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  Circle,
  Eye,
  EyeOff,
  Heart,
  Hexagon,
  Image as ImageIcon,
  Lock,
  Minus,
  Square,
  Star,
  Trash2,
  Type,
  Unlock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/store/editor-store";
import type { CanvasElement } from "@/types/editor";

function LayerTypeIcon({ element }: { element: CanvasElement }) {
  if (element.type === "text") return <Type className="size-4 shrink-0 text-muted-foreground" />;
  if (element.type === "image") return <ImageIcon className="size-4 shrink-0 text-muted-foreground" />;
  switch (element.shape) {
    case "circle":
      return <Circle className="size-4 shrink-0 text-muted-foreground" />;
    case "star":
      return <Star className="size-4 shrink-0 text-muted-foreground" />;
    case "heart":
      return <Heart className="size-4 shrink-0 text-muted-foreground" />;
    case "polygon":
      return <Hexagon className="size-4 shrink-0 text-muted-foreground" />;
    case "line":
      return <Minus className="size-4 shrink-0 text-muted-foreground" />;
    default:
      return <Square className="size-4 shrink-0 text-muted-foreground" />;
  }
}

export function LayersPanel({ onSelect }: { onSelect?: () => void }) {
  const pages = useEditorStore((s) => s.pages);
  const activePageId = useEditorStore((s) => s.activePageId);
  const selectedId = useEditorStore((s) => s.selectedId);
  const selectElement = useEditorStore((s) => s.selectElement);
  const updateElement = useEditorStore((s) => s.updateElement);
  const reorderElement = useEditorStore((s) => s.reorderElement);
  const deleteElement = useEditorStore((s) => s.deleteElement);

  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");

  const activePage = pages.find((p) => p.id === activePageId);
  const elements = activePage?.content.elements ?? [];
  // Show top-most layer first in the list (matches orcanva & design tools).
  const reversed = [...elements].reverse();

  if (reversed.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
        No elements on this page yet. Add text, a shape, or a photo to start.
      </div>
    );
  }

  function commitRename(id: string) {
    const trimmed = draftName.trim().slice(0, 60);
    setRenamingId(null);
    if (trimmed) updateElement(id, { name: trimmed });
  }

  return (
    <ul className="space-y-1.5" aria-label="Layers">
      {reversed.map((el, revIdx) => {
        const isSelected = el.id === selectedId;
        const isTop = revIdx === 0;
        const isBottom = revIdx === reversed.length - 1;

        return (
          <li
            key={el.id}
            className={cn(
              "flex min-h-11 items-center gap-1.5 rounded-xl border px-2 py-1 transition-colors",
              isSelected
                ? "border-primary bg-accent/60"
                : "border-border bg-card hover:bg-secondary/40",
            )}
          >
            <button
              type="button"
              onClick={() => {
                selectElement(el.id);
                onSelect?.();
              }}
              onDoubleClick={() => {
                setRenamingId(el.id);
                setDraftName(el.name);
              }}
              className="flex min-h-9 min-w-0 flex-1 items-center gap-2 px-1 text-left cursor-pointer"
            >
              <LayerTypeIcon element={el} />
              {renamingId === el.id ? (
                <Input
                  autoFocus
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  onBlur={() => commitRename(el.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") commitRename(el.id);
                    if (e.key === "Escape") setRenamingId(null);
                  }}
                  className="h-7 px-2 text-xs"
                />
              ) : (
                <span
                  className={cn(
                    "truncate text-xs font-medium",
                    !el.visible && "opacity-45 line-through",
                  )}
                >
                  {el.name}
                </span>
              )}
            </button>

            <div className="flex shrink-0 items-center">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="size-8"
                aria-label="Bring forward"
                disabled={isTop}
                onClick={() => reorderElement(el.id, "up")}
              >
                <ArrowUp className="size-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="size-8"
                aria-label="Send backward"
                disabled={isBottom}
                onClick={() => reorderElement(el.id, "down")}
              >
                <ArrowDown className="size-3.5" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="size-8"
                aria-label={el.visible ? "Hide layer" : "Show layer"}
                onClick={() => updateElement(el.id, { visible: !el.visible })}
              >
                {el.visible ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="size-8"
                aria-label={el.locked ? "Unlock layer" : "Lock layer"}
                onClick={() => updateElement(el.id, { locked: !el.locked })}
              >
                {el.locked ? <Lock className="size-3.5" /> : <Unlock className="size-3.5" />}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="size-8 text-destructive hover:text-destructive"
                aria-label="Delete layer"
                onClick={() => deleteElement(el.id)}
              >
                <Trash2 className="size-3.5" />
              </Button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
