"use client";

// Adapted from orcanva (MIT License, Copyright (c) 2026 OrcDev)
// See THIRD_PARTY_NOTICES.md for attribution.

import { useState } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  ClipboardPaste,
  Copy,
  CopyPlus,
  Link2,
  Lock,
  Maximize2,
  Minus,
  Pencil,
  Plus,
  Scissors,
  Trash2,
  Unlink2,
  Unlock,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  COLOR_SWATCHES,
  EDITOR_FONT_OPTIONS,
  getCardCanvasSize,
} from "@/lib/editor/geometry";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/store/editor-store";

export function PropertiesPanel({
  onEditText,
}: {
  onEditText?: (elementId: string) => void;
}) {
  const pages = useEditorStore((s) => s.pages);
  const activePageId = useEditorStore((s) => s.activePageId);
  const selectedId = useEditorStore((s) => s.selectedId);
  const widthMm = useEditorStore((s) => s.widthMm);
  const heightMm = useEditorStore((s) => s.heightMm);
  const clipboard = useEditorStore((s) => s.clipboard);
  const [lockRatio, setLockRatio] = useState(true);
  const updateElement = useEditorStore((s) => s.updateElement);
  const deleteElement = useEditorStore((s) => s.deleteElement);
  const duplicateElement = useEditorStore((s) => s.duplicateElement);
  const copyElement = useEditorStore((s) => s.copyElement);
  const cutElement = useEditorStore((s) => s.cutElement);
  const pasteElement = useEditorStore((s) => s.pasteElement);
  const reorderElement = useEditorStore((s) => s.reorderElement);
  const setPageBackground = useEditorStore((s) => s.setPageBackground);

  const activePage = pages.find((p) => p.id === activePageId);
  const selected = activePage?.content.elements.find((el) => el.id === selectedId);

  if (!activePage) return null;

  // Page properties when nothing is selected
  if (!selected) {
    const gradient = activePage.content.backgroundGradient;
    return (
      <div className="space-y-5">
        {clipboard && (
          <Button
            type="button"
            variant="secondary"
            className="min-h-10 w-full"
            onClick={() => {
              pasteElement();
              toast.success("Pasted onto current page");
            }}
          >
            <ClipboardPaste className="size-4" />
            Paste &ldquo;{clipboard.name}&rdquo;
          </Button>
        )}

        <section className="space-y-2.5">
          <Label className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Page background
          </Label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              aria-label="Page solid color"
              value={activePage.content.background}
              onChange={(e) => setPageBackground(e.target.value, null)}
              className="h-10 w-12 cursor-pointer rounded-lg border border-border bg-card p-1"
            />
            <Input
              value={activePage.content.background}
              onChange={(e) => setPageBackground(e.target.value, null)}
              className="font-mono text-xs"
              aria-label="Page color hex"
            />
          </div>

          <div className="grid grid-cols-6 gap-2 pt-1">
            {COLOR_SWATCHES.map((hex) => (
              <button
                key={hex}
                type="button"
                aria-label={`Set background ${hex}`}
                onClick={() => setPageBackground(hex, null)}
                className={cn(
                  "h-9 w-full rounded-lg border transition-transform active:scale-95 cursor-pointer",
                  !gradient && activePage.content.background.toLowerCase() === hex.toLowerCase()
                    ? "border-primary ring-2 ring-primary/30"
                    : "border-border",
                )}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
        </section>

        <section className="space-y-2.5">
          <div className="flex items-center justify-between">
            <Label className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Gradient
            </Label>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() =>
                gradient
                  ? setPageBackground(activePage.content.background, null)
                  : setPageBackground(activePage.content.background, {
                      from: "#FFF1EC",
                      to: "#EDE9FE",
                      angle: 135,
                    })
              }
            >
              {gradient ? "Remove" : "Enable"}
            </Button>
          </div>

          {gradient && (
            <div className="space-y-3 rounded-xl border border-border bg-background/70 p-3">
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-[11px] text-muted-foreground">From</Label>
                  <input
                    type="color"
                    value={gradient.from}
                    onChange={(e) =>
                      setPageBackground(activePage.content.background, {
                        ...gradient,
                        from: e.target.value,
                      })
                    }
                    className="h-9 w-full cursor-pointer rounded-lg border border-border bg-card p-1"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px] text-muted-foreground">To</Label>
                  <input
                    type="color"
                    value={gradient.to}
                    onChange={(e) =>
                      setPageBackground(activePage.content.background, {
                        ...gradient,
                        to: e.target.value,
                      })
                    }
                    className="h-9 w-full cursor-pointer rounded-lg border border-border bg-card p-1"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-muted-foreground">
                  <span>Angle</span>
                  <span className="font-mono">{gradient.angle}°</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={360}
                  step={15}
                  value={gradient.angle}
                  onChange={(e) =>
                    setPageBackground(activePage.content.background, {
                      ...gradient,
                      angle: Number(e.target.value),
                    })
                  }
                  className="w-full accent-primary"
                />
              </div>
            </div>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Editable element / layer name */}
      <div className="space-y-1.5">
        <Label htmlFor="el-name" className="text-xs text-muted-foreground">
          Layer name
        </Label>
        <Input
          id="el-name"
          value={selected.name}
          maxLength={60}
          onChange={(e) =>
            updateElement(selected.id, { name: e.target.value })
          }
          className="h-9 text-xs"
        />
      </div>

      {/* Cut / Copy / Paste / Duplicate actions */}
      <div className="grid grid-cols-4 gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-auto min-h-10 flex-col gap-0.5 px-1 text-[10px]"
          onClick={() => {
            if (cutElement(selected.id)) {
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
          className="h-auto min-h-10 flex-col gap-0.5 px-1 text-[10px]"
          onClick={() => {
            if (copyElement(selected.id)) {
              toast.success("Copied");
            }
          }}
        >
          <Copy className="size-3.5" />
          Copy
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!clipboard}
          className="h-auto min-h-10 flex-col gap-0.5 px-1 text-[10px]"
          onClick={() => {
            if (pasteElement()) {
              toast.success("Pasted");
            }
          }}
        >
          <ClipboardPaste className="size-3.5" />
          Paste
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-auto min-h-10 flex-col gap-0.5 px-1 text-[10px]"
          onClick={() => duplicateElement(selected.id)}
        >
          <CopyPlus className="size-3.5" />
          Duplicate
        </Button>
      </div>

      {/* Arrange / Lock row */}
      <div className="grid grid-cols-3 gap-1.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-auto min-h-9 gap-1 px-2 text-xs"
          onClick={() => reorderElement(selected.id, "up")}
        >
          <ArrowUp className="size-3.5" />
          Front
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-auto min-h-9 gap-1 px-2 text-xs"
          onClick={() => reorderElement(selected.id, "down")}
        >
          <ArrowDown className="size-3.5" />
          Back
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-auto min-h-9 gap-1 px-2 text-xs"
          onClick={() => updateElement(selected.id, { locked: !selected.locked })}
        >
          {selected.locked ? <Lock className="size-3.5" /> : <Unlock className="size-3.5" />}
          {selected.locked ? "Unlock" : "Lock"}
        </Button>
      </div>

      {/* Text-specific controls */}
      {selected.type === "text" && (
        <section className="space-y-3">
          {onEditText && (
            <Button
              type="button"
              className="min-h-10 w-full"
              onClick={() => onEditText(selected.id)}
            >
              <Pencil className="size-4" />
              Edit text
            </Button>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="el-text-content" className="text-xs text-muted-foreground">
              Text
            </Label>
            <textarea
              id="el-text-content"
              rows={3}
              value={selected.text}
              onChange={(e) =>
                updateElement(selected.id, { text: e.target.value })
              }
              className="w-full rounded-lg border border-input bg-card px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="el-font" className="text-xs text-muted-foreground">
              Font
            </Label>
            <select
              id="el-font"
              value={selected.fontFamily}
              onChange={(e) =>
                updateElement(selected.id, { fontFamily: e.target.value })
              }
              className="flex h-10 w-full rounded-lg border border-input bg-card px-3 text-sm outline-none focus-visible:border-ring"
            >
              {EDITOR_FONT_OPTIONS.map((font) => (
                <option key={font.value} value={font.value}>
                  {font.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <Label htmlFor="el-font-size" className="text-xs text-muted-foreground">
                Size
              </Label>
              <Input
                id="el-font-size"
                type="number"
                min={8}
                max={160}
                value={Math.round(selected.fontSize)}
                onChange={(e) =>
                  updateElement(selected.id, {
                    fontSize: Math.max(8, Math.min(160, Number(e.target.value) || 16)),
                  })
                }
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="el-font-weight" className="text-xs text-muted-foreground">
                Weight
              </Label>
              <select
                id="el-font-weight"
                value={selected.fontWeight}
                onChange={(e) =>
                  updateElement(selected.id, {
                    fontWeight: e.target.value as "400" | "500" | "600" | "700",
                  })
                }
                className="flex h-9.5 w-full rounded-lg border border-input bg-card px-2.5 text-sm outline-none"
              >
                <option value="400">Regular</option>
                <option value="500">Medium</option>
                <option value="600">Semibold</option>
                <option value="700">Bold</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {(
              [
                { align: "left", icon: AlignLeft },
                { align: "center", icon: AlignCenter },
                { align: "right", icon: AlignRight },
              ] as const
            ).map(({ align, icon: Icon }) => (
              <Button
                key={align}
                type="button"
                variant={selected.align === align ? "default" : "outline"}
                className="min-h-10 flex-1"
                aria-label={`Align ${align}`}
                onClick={() => updateElement(selected.id, { align })}
              >
                <Icon className="size-4" />
              </Button>
            ))}
          </div>
        </section>
      )}

      {/* Color for text & shapes */}
      {(selected.type === "text" || selected.type === "shape") && (
        <section className="space-y-2.5">
          <Label className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            Color
          </Label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={selected.fill}
              onChange={(e) =>
                updateElement(selected.id, {
                  fill: e.target.value,
                  ...(selected.type === "shape" && selected.shape === "line"
                    ? { stroke: e.target.value }
                    : {}),
                })
              }
              className="h-10 w-12 cursor-pointer rounded-lg border border-border bg-card p-1"
            />
            <Input
              value={selected.fill}
              onChange={(e) => updateElement(selected.id, { fill: e.target.value })}
              className="font-mono text-xs"
            />
          </div>
          <div className="grid grid-cols-6 gap-2">
            {COLOR_SWATCHES.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() =>
                  updateElement(selected.id, {
                    fill: hex,
                    ...(selected.type === "shape" && selected.shape === "line"
                      ? { stroke: hex }
                      : {}),
                  })
                }
                className={cn(
                  "h-8 w-full rounded-lg border cursor-pointer",
                  selected.fill.toLowerCase() === hex.toLowerCase()
                    ? "border-primary ring-2 ring-primary/30"
                    : "border-border",
                )}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
        </section>
      )}

      {/* Size & Resize controls for images and shapes */}
      {(selected.type === "image" || selected.type === "shape") && (() => {
        const cardSize = getCardCanvasSize(widthMm, heightMm);
        const ratio = selected.width / Math.max(1, selected.height);

        const applySize = (nextW: number, nextH: number, center?: boolean) => {
          const w = Math.max(16, Math.min(2000, Math.round(nextW)));
          const h = Math.max(16, Math.min(2000, Math.round(nextH)));
          updateElement(selected.id, {
            width: w,
            height: h,
            ...(center
              ? {
                  x: Math.round((cardSize.width - w) / 2),
                  y: Math.round((cardSize.height - h) / 2),
                }
              : {}),
          });
        };

        const scaleBy = (factor: number) => {
          const nextW = Math.max(16, Math.min(2000, Math.round(selected.width * factor)));
          const nextH = Math.max(16, Math.min(2000, Math.round(selected.height * factor)));
          const dx = (selected.width - nextW) / 2;
          const dy = (selected.height - nextH) / 2;
          updateElement(selected.id, {
            width: nextW,
            height: nextH,
            x: Math.round(selected.x + dx),
            y: Math.round(selected.y + dy),
          });
        };

        const fitWidth = () => {
          const w = cardSize.width;
          const h = w / Math.max(0.05, ratio);
          applySize(w, h, true);
        };

        const fillCard = () => {
          const scale = Math.max(
            cardSize.width / Math.max(1, selected.width),
            cardSize.height / Math.max(1, selected.height),
          );
          applySize(selected.width * scale, selected.height * scale, true);
        };

        const halfCard = () => {
          const w = Math.round(cardSize.width * 0.55);
          const h = w / Math.max(0.05, ratio);
          applySize(w, h, true);
        };

        const centerOnCard = () => {
          updateElement(selected.id, {
            x: Math.round((cardSize.width - selected.width) / 2),
            y: Math.round((cardSize.height - selected.height) / 2),
          });
        };

        return (
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Size &amp; Resize
              </Label>
              <button
                type="button"
                aria-pressed={lockRatio}
                onClick={() => setLockRatio((v) => !v)}
                className={cn(
                  "inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-medium cursor-pointer",
                  lockRatio
                    ? "border-primary/40 bg-accent text-accent-foreground"
                    : "border-border bg-card text-muted-foreground",
                )}
              >
                {lockRatio ? <Link2 className="size-3" /> : <Unlink2 className="size-3" />}
                Ratio
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label htmlFor="el-width" className="text-[11px] text-muted-foreground">
                  Width (px)
                </Label>
                <Input
                  id="el-width"
                  type="number"
                  min={16}
                  max={2000}
                  value={Math.round(selected.width)}
                  onChange={(e) => {
                    const nextW = Number(e.target.value) || 16;
                    const nextH = lockRatio
                      ? nextW / Math.max(0.05, ratio)
                      : selected.height;
                    applySize(nextW, nextH);
                  }}
                  className="h-9 font-mono text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="el-height" className="text-[11px] text-muted-foreground">
                  Height (px)
                </Label>
                <Input
                  id="el-height"
                  type="number"
                  min={16}
                  max={2000}
                  value={Math.round(selected.height)}
                  onChange={(e) => {
                    const nextH = Number(e.target.value) || 16;
                    const nextW = lockRatio ? nextH * ratio : selected.width;
                    applySize(nextW, nextH);
                  }}
                  className="h-9 font-mono text-xs"
                />
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-9 flex-1 gap-1 text-xs"
                onClick={() => scaleBy(0.85)}
              >
                <Minus className="size-3.5" />
                Smaller
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-9 flex-1 gap-1 text-xs"
                onClick={() => scaleBy(1.18)}
              >
                <Plus className="size-3.5" />
                Larger
              </Button>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-8 text-[11px]"
                onClick={fitWidth}
              >
                Fit width
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-8 gap-1 text-[11px]"
                onClick={fillCard}
              >
                <Maximize2 className="size-3" />
                Fill card
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-8 text-[11px]"
                onClick={halfCard}
              >
                Medium
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-8 text-[11px]"
                onClick={centerOnCard}
              >
                Center
              </Button>
            </div>
          </section>
        );
      })()}

      {/* Corner radius for rectangles and images */}
      {((selected.type === "shape" && selected.shape === "rect") ||
        selected.type === "image") && (
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Corner radius</span>
            <span className="font-mono">{selected.cornerRadius ?? 0}px</span>
          </div>
          <input
            type="range"
            min={0}
            max={selected.type === "image" ? 120 : 60}
            value={selected.cornerRadius ?? 0}
            onChange={(e) =>
              updateElement(selected.id, { cornerRadius: Number(e.target.value) })
            }
            className="w-full accent-primary"
          />
        </div>
      )}

      {/* Opacity & rotation */}
      <section className="space-y-3">
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Opacity</span>
            <span className="font-mono">{Math.round(selected.opacity * 100)}%</span>
          </div>
          <input
            type="range"
            min={0.1}
            max={1}
            step={0.05}
            value={selected.opacity}
            onChange={(e) =>
              updateElement(selected.id, { opacity: Number(e.target.value) })
            }
            className="w-full accent-primary"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>Rotation</span>
            <span className="font-mono">{Math.round(selected.rotation)}°</span>
          </div>
          <input
            type="range"
            min={-180}
            max={180}
            step={1}
            value={Math.round(selected.rotation)}
            onChange={(e) =>
              updateElement(selected.id, { rotation: Number(e.target.value) })
            }
            className="w-full accent-primary"
          />
        </div>
      </section>

      <Button
        type="button"
        variant="destructive"
        className="min-h-11 w-full"
        onClick={() => deleteElement(selected.id)}
      >
        <Trash2 className="size-4" />
        Delete element
      </Button>
    </div>
  );
}
