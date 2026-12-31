"use client";

import { useRef } from "react";
import {
  Camera,
  Circle,
  Heart,
  Hexagon,
  ImagePlus,
  Minus,
  Square,
  Star,
  Type,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  createDefaultImage,
  createDefaultShape,
  createDefaultText,
  getCardCanvasSize,
} from "@/lib/editor/geometry";
import { useEditorStore } from "@/store/editor-store";
import type { ShapeKind } from "@/types/editor";

const SHAPES: Array<{
  kind: ShapeKind;
  label: string;
  icon: typeof Square;
}> = [
  { kind: "rect", label: "Rectangle", icon: Square },
  { kind: "circle", label: "Circle", icon: Circle },
  { kind: "star", label: "Star", icon: Star },
  { kind: "heart", label: "Heart", icon: Heart },
  { kind: "polygon", label: "Polygon", icon: Hexagon },
  { kind: "line", label: "Line", icon: Minus },
];

export function AddPanel({
  mode = "all",
  onAfterAdd,
}: {
  mode?: "all" | "import";
  onAfterAdd?: () => void;
}) {
  const widthMm = useEditorStore((s) => s.widthMm);
  const heightMm = useEditorStore((s) => s.heightMm);
  const addElement = useEditorStore((s) => s.addElement);

  const galleryInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const canvasSize = getCardCanvasSize(widthMm, heightMm);

  function handleImportFile(file: File | undefined) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Please choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image must be 5 MB or smaller.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      if (!dataUrl) return;
      const img = new window.Image();
      img.onload = () => {
        addElement(
          createDefaultImage(
            dataUrl,
            img.naturalWidth,
            img.naturalHeight,
            canvasSize,
            undefined,
            file.name.replace(/\.[^.]+$/, "").slice(0, 40) || "Photo",
          ),
        );
        onAfterAdd?.();
      };
      img.onerror = () => toast.error("Could not read that image file.");
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  }

  return (
    <div className="space-y-5">
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(e) => {
          handleImportFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={(e) => {
          handleImportFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      {mode === "all" && (
        <>
          <section className="space-y-2.5">
            <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Text
            </h3>
            <div className="grid gap-2">
              {(
                [
                  { preset: "heading", label: "Add heading", size: "text-base font-semibold" },
                  { preset: "subheading", label: "Add subheading", size: "text-sm font-medium" },
                  { preset: "body", label: "Add message text", size: "text-xs" },
                ] as const
              ).map((item) => (
                <button
                  key={item.preset}
                  type="button"
                  onClick={() => {
                    addElement(createDefaultText(item.preset, canvasSize));
                    onAfterAdd?.();
                  }}
                  className="flex min-h-11 items-center gap-3 rounded-xl border border-border bg-card px-3.5 text-left transition-colors hover:border-primary/40 hover:bg-secondary/50 cursor-pointer"
                >
                  <Type className="size-4 shrink-0 text-muted-foreground" />
                  <span className={item.size}>{item.label}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="space-y-2.5">
            <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              Shapes
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {SHAPES.map((shape) => {
                const Icon = shape.icon;
                return (
                  <button
                    key={shape.kind}
                    type="button"
                    onClick={() => {
                      addElement(createDefaultShape(shape.kind, canvasSize));
                      onAfterAdd?.();
                    }}
                    className="flex min-h-16 flex-col items-center justify-center gap-1.5 rounded-xl border border-border bg-card p-2 text-xs font-medium text-foreground transition-colors hover:border-primary/40 hover:bg-secondary/50 cursor-pointer"
                  >
                    <Icon className="size-5 text-foreground" />
                    <span>{shape.label}</span>
                  </button>
                );
              })}
            </div>
          </section>
        </>
      )}

      <section className="space-y-2.5">
        <h3 className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
          Import photo
        </h3>
        <div className="grid grid-cols-2 gap-2.5">
          <Button
            type="button"
            variant="outline"
            className="min-h-12 flex-col gap-1 py-3 h-auto"
            onClick={() => cameraInputRef.current?.click()}
          >
            <Camera className="size-5" />
            <span className="text-xs">Camera</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            className="min-h-12 flex-col gap-1 py-3 h-auto"
            onClick={() => galleryInputRef.current?.click()}
          >
            <ImagePlus className="size-5" />
            <span className="text-xs">Gallery</span>
          </Button>
        </div>
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Accepts JPG, PNG, or WebP up to 5 MB. Browser WebP compression and Neon Object Storage quotas (10 per user) wire in Phase 3.
        </p>
      </section>
    </div>
  );
}
