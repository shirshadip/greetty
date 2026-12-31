"use client";

import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Minus,
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { COLOR_SWATCHES, EDITOR_FONT_OPTIONS } from "@/lib/editor/geometry";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/store/editor-store";

/**
 * Top-anchored quick text editor so the virtual keyboard on mobile never hides
 * the text field while typing, with one-tap size, bold, alignment, and color controls.
 */
export function TextEditDialog({
  elementId,
  onClose,
}: {
  elementId: string | null;
  onClose: () => void;
}) {
  const pages = useEditorStore((s) => s.pages);
  const activePageId = useEditorStore((s) => s.activePageId);
  const updateElement = useEditorStore((s) => s.updateElement);

  const activePage = pages.find((p) => p.id === activePageId);
  const element = elementId
    ? activePage?.content.elements.find(
        (el) => el.id === elementId && el.type === "text",
      )
    : null;

  if (!element || element.type !== "text") return null;

  const isBold = element.fontWeight === "600" || element.fontWeight === "700";

  return (
    <Dialog
      open={Boolean(elementId)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="top-4 max-w-md translate-y-0 gap-3 rounded-2xl p-4 sm:top-[20%] sm:p-5">
        <DialogHeader className="text-left">
          <DialogTitle className="text-base">Edit text</DialogTitle>
        </DialogHeader>

        <textarea
          autoFocus
          rows={3}
          value={element.text}
          onChange={(e) => updateElement(element.id, { text: e.target.value })}
          placeholder="Write your message..."
          className="w-full rounded-xl border border-input bg-background px-3 py-2.5 text-base leading-snug text-foreground outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25"
        />

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Font family"
            value={element.fontFamily}
            onChange={(e) =>
              updateElement(element.id, { fontFamily: e.target.value })
            }
            className="h-9 min-w-0 flex-1 rounded-lg border border-input bg-card px-2.5 text-xs text-foreground outline-none focus-visible:border-ring"
          >
            {EDITOR_FONT_OPTIONS.map((font) => (
              <option key={font.value} value={font.value}>
                {font.label}
              </option>
            ))}
          </select>

          <div className="flex items-center rounded-lg border border-input bg-card">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="size-9"
              aria-label="Decrease font size"
              onClick={() =>
                updateElement(element.id, {
                  fontSize: Math.max(8, Math.round(element.fontSize - 2)),
                })
              }
            >
              <Minus className="size-3.5" />
            </Button>
            <span className="min-w-8 text-center font-mono text-xs text-foreground">
              {Math.round(element.fontSize)}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="size-9"
              aria-label="Increase font size"
              onClick={() =>
                updateElement(element.id, {
                  fontSize: Math.min(160, Math.round(element.fontSize + 2)),
                })
              }
            >
              <Plus className="size-3.5" />
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            variant={isBold ? "default" : "outline"}
            size="icon-sm"
            className="size-10"
            aria-label="Toggle bold"
            aria-pressed={isBold}
            onClick={() =>
              updateElement(element.id, {
                fontWeight: isBold ? "400" : "700",
              })
            }
          >
            <Bold className="size-4" />
          </Button>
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
              variant={element.align === align ? "default" : "outline"}
              size="icon-sm"
              className="size-10"
              aria-label={`Align ${align}`}
              onClick={() => updateElement(element.id, { align })}
            >
              <Icon className="size-4" />
            </Button>
          ))}
          <input
            type="color"
            aria-label="Text color"
            value={element.fill}
            onChange={(e) =>
              updateElement(element.id, { fill: e.target.value })
            }
            className="ml-auto h-10 w-12 cursor-pointer rounded-lg border border-border bg-card p-1"
          />
        </div>

        <div className="grid grid-cols-6 gap-1.5">
          {COLOR_SWATCHES.slice(0, 6).map((hex) => (
            <button
              key={hex}
              type="button"
              aria-label={`Set text color ${hex}`}
              onClick={() => updateElement(element.id, { fill: hex })}
              style={{ backgroundColor: hex }}
              className={cn(
                "h-8 w-full rounded-lg border cursor-pointer",
                element.fill.toLowerCase() === hex.toLowerCase()
                  ? "border-primary ring-2 ring-primary/30"
                  : "border-border",
              )}
            />
          ))}
        </div>

        <div className="flex justify-end pt-1">
          <Button type="button" className="min-h-10 px-6" onClick={onClose}>
            Done
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
