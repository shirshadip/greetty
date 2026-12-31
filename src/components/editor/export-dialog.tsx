"use client";

import { useState } from "react";
import { Download, FileImage, FileText, Link2, Loader2, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  buildCardPdfFile,
  buildPagePngFile,
  sharePreparedFile,
} from "@/lib/editor/export-card";
import { useEditorStore } from "@/store/editor-store";

export function ExportDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const title = useEditorStore((s) => s.title);
  const pages = useEditorStore((s) => s.pages);
  const activePageId = useEditorStore((s) => s.activePageId);
  const widthMm = useEditorStore((s) => s.widthMm);
  const heightMm = useEditorStore((s) => s.heightMm);
  const shareSlug = useEditorStore((s) => s.shareSlug);

  const [preparing, setPreparing] = useState<"png" | "pdf" | null>(null);
  const [preparedFile, setPreparedFile] = useState<File | null>(null);

  const activePage = pages.find((p) => p.id === activePageId) ?? pages[0];

  async function prepare(kind: "png" | "pdf") {
    if (!activePage) return;
    setPreparing(kind);
    setPreparedFile(null);
    try {
      const file =
        kind === "png"
          ? await buildPagePngFile(activePage, title, widthMm, heightMm)
          : await buildCardPdfFile(pages, title, widthMm, heightMm);
      setPreparedFile(file);
      toast.success(`${kind.toUpperCase()} ready`, {
        description: `${Math.max(1, Math.round(file.size / 1024))} KB · generated in browser`,
      });
    } catch {
      toast.error(`Could not build ${kind.toUpperCase()}. Please try again.`);
    } finally {
      setPreparing(null);
    }
  }

  function downloadPrepared() {
    if (!preparedFile) return;
    const url = URL.createObjectURL(preparedFile);
    const a = document.createElement("a");
    a.href = url;
    a.download = preparedFile.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function sharePrepared() {
    if (!preparedFile) return;
    const result = await sharePreparedFile(preparedFile, title);
    if (result === "unsupported") {
      downloadPrepared();
      toast.info("Device share unavailable — downloaded instead.");
    }
  }

  async function copyLink() {
    const shareUrl = `${window.location.origin}/c/${shareSlug}`;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title, url: shareUrl });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success("Card link copied");
    } catch {
      toast.error("Could not copy link");
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (!next) setPreparedFile(null);
      }}
    >
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Export &amp; share</DialogTitle>
          <DialogDescription>
            Files are generated in your browser and never stored on the server.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2.5">
            <Button
              type="button"
              variant="outline"
              className="min-h-16 flex-col gap-1.5 h-auto py-3"
              disabled={preparing !== null || !activePage}
              onClick={() => prepare("png")}
            >
              {preparing === "png" ? (
                <Loader2 className="size-5 animate-spin" />
              ) : (
                <FileImage className="size-5" />
              )}
              <span className="text-xs font-medium">Prepare PNG</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              className="min-h-16 flex-col gap-1.5 h-auto py-3"
              disabled={preparing !== null || pages.length === 0}
              onClick={() => prepare("pdf")}
            >
              {preparing === "pdf" ? (
                <Loader2 className="size-5 animate-spin" />
              ) : (
                <FileText className="size-5" />
              )}
              <span className="text-xs font-medium">Prepare PDF</span>
            </Button>
          </div>

          {preparedFile && (
            <div className="space-y-2.5 rounded-xl border border-primary/25 bg-accent/40 p-3.5">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="truncate font-semibold text-foreground">
                  {preparedFile.name}
                </span>
                <span className="shrink-0 font-mono text-muted-foreground">
                  {Math.max(1, Math.round(preparedFile.size / 1024))} KB
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button type="button" className="min-h-10" onClick={sharePrepared}>
                  <Share2 className="size-4" />
                  Share
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="min-h-10 bg-card"
                  onClick={downloadPrepared}
                >
                  <Download className="size-4" />
                  Download
                </Button>
              </div>
            </div>
          )}

          <div className="border-t border-border pt-3">
            <Button
              type="button"
              variant="secondary"
              className="min-h-10 w-full"
              onClick={copyLink}
            >
              <Link2 className="size-4" />
              Copy or share link
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
