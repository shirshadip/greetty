"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Plus, RectangleHorizontal, RectangleVertical } from "lucide-react";
import { createCardAction } from "@/actions/cards";
import { FoldPreview } from "@/components/fold-preview";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FOLD_OPTIONS, SIZE_PRESETS } from "@/lib/cards";
import { cn } from "@/lib/utils";
import type { CardOrientation, CardSummary, FoldType } from "@/types/card";

interface CreateCardDialogProps {
  onCreated?: (card: CardSummary) => void;
  trigger?: React.ReactNode;
  disabled?: boolean;
}

export function CreateCardDialog({
  onCreated,
  trigger,
  disabled,
}: CreateCardDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const [title, setTitle] = useState("Untitled card");
  const [fold, setFold] = useState<FoldType>("bifold");
  const [presetId, setPresetId] = useState<string>("5x7");
  const [orientation, setOrientation] = useState<CardOrientation>("portrait");
  const [widthMm, setWidthMm] = useState<number>(127);
  const [heightMm, setHeightMm] = useState<number>(178);
  const [error, setError] = useState<string | null>(null);

  function selectPreset(id: string) {
    setPresetId(id);
    const preset = SIZE_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    if (preset.widthMm === preset.heightMm) {
      setWidthMm(preset.widthMm);
      setHeightMm(preset.heightMm);
      return;
    }
    const shortSide = Math.min(preset.widthMm, preset.heightMm);
    const longSide = Math.max(preset.widthMm, preset.heightMm);
    setWidthMm(orientation === "portrait" ? shortSide : longSide);
    setHeightMm(orientation === "portrait" ? longSide : shortSide);
  }

  function selectOrientation(next: CardOrientation) {
    setOrientation(next);
    if (widthMm === heightMm) return;
    const shortSide = Math.min(widthMm, heightMm);
    const longSide = Math.max(widthMm, heightMm);
    setWidthMm(next === "portrait" ? shortSide : longSide);
    setHeightMm(next === "portrait" ? longSide : shortSide);
  }

  function resetForm() {
    setTitle("Untitled card");
    setFold("bifold");
    setPresetId("5x7");
    setOrientation("portrait");
    setWidthMm(127);
    setHeightMm(178);
    setError(null);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const result = await createCardAction({
        title: title.trim() || "Untitled card",
        fold,
        widthMm,
        heightMm,
      });

      if (!result.ok) {
        setError(result.error);
        toast.error(result.error);
        return;
      }

      toast.success("Card created", {
        description: `Opening "${result.data.title}" in the studio.`,
      });
      onCreated?.(result.data);
      setOpen(false);
      resetForm();
      router.push(`/editor/${result.data.id}`);
    });
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setError(null);
      }}
    >
      <DialogTrigger asChild>
        {trigger ?? (
          <Button disabled={disabled} className="gap-1.5">
            <Plus className="size-4" />
            New card
          </Button>
        )}
      </DialogTrigger>

      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-[family-name:var(--font-fraunces)] text-xl">
            Create a new card
          </DialogTitle>
          <DialogDescription>
            Choose a fold style and panel size. You can adjust pages and details anytime.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="card-title">Card title</Label>
            <Input
              id="card-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Maya's 30th Birthday"
              maxLength={120}
              required
            />
          </div>

          <div className="space-y-2.5">
            <Label>Fold format</Label>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {FOLD_OPTIONS.map((option) => {
                const selected = fold === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setFold(option.value)}
                    className={cn(
                      "flex flex-col items-center gap-1.5 rounded-xl border p-3 text-center transition-all cursor-pointer",
                      selected
                        ? "border-primary bg-accent/60 ring-2 ring-primary/20"
                        : "border-border bg-background/60 hover:border-primary/40 hover:bg-card",
                    )}
                  >
                    <FoldPreview fold={option.value} className="h-10 w-16" />
                    <span className="text-xs font-semibold text-foreground">
                      {option.label}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      {option.defaultPages.length}{" "}
                      {option.defaultPages.length === 1 ? "page" : "pages"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <Label>Panel size</Label>
              <div className="inline-flex rounded-lg border border-border bg-secondary/50 p-0.5">
                <button
                  type="button"
                  onClick={() => selectOrientation("portrait")}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                    orientation === "portrait"
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <RectangleVertical className="size-3.5" />
                  Portrait
                </button>
                <button
                  type="button"
                  onClick={() => selectOrientation("landscape")}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                    orientation === "landscape"
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <RectangleHorizontal className="size-3.5" />
                  Landscape
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {SIZE_PRESETS.map((preset) => {
                const selected = presetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => selectPreset(preset.id)}
                    className={cn(
                      "rounded-lg border px-2.5 py-2 text-left transition-all cursor-pointer",
                      selected
                        ? "border-primary bg-accent/60"
                        : "border-border bg-background/60 hover:border-primary/40",
                    )}
                  >
                    <div className="text-xs font-semibold text-foreground">
                      {preset.label}
                    </div>
                    <div className="font-mono text-[10px] text-muted-foreground">
                      {preset.dimensionsLabel}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="space-y-1.5">
                <Label htmlFor="card-width" className="text-xs text-muted-foreground">
                  Width (mm)
                </Label>
                <Input
                  id="card-width"
                  type="number"
                  min={40}
                  max={600}
                  value={widthMm}
                  onChange={(e) => {
                    setPresetId("custom");
                    setWidthMm(Number(e.target.value));
                  }}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="card-height" className="text-xs text-muted-foreground">
                  Height (mm)
                </Label>
                <Input
                  id="card-height"
                  type="number"
                  min={40}
                  max={600}
                  value={heightMm}
                  onChange={(e) => {
                    setPresetId("custom");
                    setHeightMm(Number(e.target.value));
                  }}
                />
              </div>
            </div>
          </div>

          {error && (
            <p className="rounded-lg border border-destructive/30 bg-destructive/8 px-3 py-2 text-xs text-destructive">
              {error}
            </p>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending && <Loader2 className="size-4 animate-spin" />}
              Create card
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
