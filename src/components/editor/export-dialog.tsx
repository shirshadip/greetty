"use client";

import { useEffect, useRef, useState } from "react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileImage,
  FileText,
  Film,
  Globe,
  Link2,
  Loader2,
  Lock,
  RefreshCw,
  Share2,
  Video,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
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
import {
  GIF_BACKGROUND_PRESETS,
  GIF_SIZE_PRESETS,
  type CardAnimationEasing,
  type CardAnimationMode,
  type GifExportProgress,
  type GifExportSettings,
} from "@/lib/editor/card-timeline";
import { getAnimatedPanelSummary } from "@/lib/editor/folds";
import type {
  VideoExportProgress,
  VideoFormatPreference,
} from "@/lib/editor/export-video";
import { useEditorStore } from "@/store/editor-store";
import { cn } from "@/lib/utils";

const VIDEO_SIZE_OPTIONS = [
  { id: "hd", label: "1280 × 720 (HD)", hint: "Landscape", width: 1280, height: 720 },
  { id: "sq", label: "1080 × 1080", hint: "Square", width: 1080, height: 1080 },
  { id: "port", label: "720 × 1280", hint: "Reels / Stories", width: 720, height: 1280 },
] as const;

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function ExportDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const cardId = useEditorStore((s) => s.cardId);
  const title = useEditorStore((s) => s.title);
  const fold = useEditorStore((s) => s.fold);
  const pages = useEditorStore((s) => s.pages);
  const activePageId = useEditorStore((s) => s.activePageId);
  const widthMm = useEditorStore((s) => s.widthMm);
  const heightMm = useEditorStore((s) => s.heightMm);
  const isPublic = useEditorStore((s) => s.isPublic);
  const shareSlug = useEditorStore((s) => s.shareSlug);
  const setSharing = useEditorStore((s) => s.setSharing);

  const abortRef = useRef<AbortController | null>(null);
  const previewUrlRef = useRef<string | null>(null);

  const [preparing, setPreparing] = useState<"png" | "pdf" | "gif" | "video" | null>(null);
  const [panel, setPanel] = useState<"gif" | "video" | null>(null);
  const [progress, setProgress] = useState<
    | (GifExportProgress & { kind: "gif" })
    | (VideoExportProgress & { kind: "video" })
    | null
  >(null);

  const [gifSettings, setGifSettings] = useState<GifExportSettings>({
    mode: "open-close",
    easing: "smooth",
    width: GIF_SIZE_PRESETS[1].width,
    height: GIF_SIZE_PRESETS[1].height,
    fps: 12,
    background: GIF_BACKGROUND_PRESETS[0].value,
    loop: true,
  });

  const [videoMode, setVideoMode] = useState<CardAnimationMode>("open-close");
  const [videoEasing, setVideoEasing] = useState<CardAnimationEasing>("smooth");
  const [videoSize, setVideoSize] = useState<(typeof VIDEO_SIZE_OPTIONS)[number]>(
    VIDEO_SIZE_OPTIONS[0],
  );
  const [videoFormat, setVideoFormat] = useState<VideoFormatPreference>("auto");
  const [videoBg, setVideoBg] = useState<string>(GIF_BACKGROUND_PRESETS[0].value);

  const [preparedFile, setPreparedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [shareBusy, setShareBusy] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const activePage = pages.find((p) => p.id === activePageId) ?? pages[0];

  function updatePreparedFile(file: File | null) {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setPreparedFile(file);
    if (
      file &&
      (file.type === "image/gif" || file.type.startsWith("video/"))
    ) {
      const nextUrl = URL.createObjectURL(file);
      previewUrlRef.current = nextUrl;
      setPreviewUrl(nextUrl);
    } else {
      setPreviewUrl(null);
    }
  }

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }
    };
  }, []);

  function cancelActiveExport() {
    abortRef.current?.abort();
    abortRef.current = null;
  }

  async function prepareStatic(kind: "png" | "pdf") {
    if (!activePage) return;
    setPanel(null);
    setPreparing(kind);
    setProgress(null);
    updatePreparedFile(null);
    try {
      const file =
        kind === "png"
          ? await buildPagePngFile(activePage, title, widthMm, heightMm)
          : await buildCardPdfFile(pages, title, widthMm, heightMm);
      updatePreparedFile(file);
      toast.success(`${kind.toUpperCase()} ready`, {
        description: `${formatFileSize(file.size)} · generated in browser`,
      });
    } catch {
      toast.error(`Could not build ${kind.toUpperCase()}. Please try again.`);
    } finally {
      setPreparing(null);
    }
  }

  async function prepareVideo() {
    if (pages.length === 0) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setPreparing("video");
    setProgress({ kind: "video", phase: "textures", done: 0, total: pages.length });
    updatePreparedFile(null);

    try {
      const { buildCardAnimationVideoFile } = await import(
        "@/lib/editor/export-video"
      );
      const file = await buildCardAnimationVideoFile({
        fold,
        pages,
        title,
        widthMm,
        heightMm,
        settings: {
          mode: videoMode,
          easing: videoEasing,
          width: videoSize.width,
          height: videoSize.height,
          fps: 30,
          background: videoBg,
          format: videoFormat,
        },
        onProgress: (p) => setProgress({ ...p, kind: "video" }),
        signal: controller.signal,
      });
      updatePreparedFile(file);
      toast.success("HD video ready", {
        description: `${formatFileSize(file.size)} · generated in browser`,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        toast.info("Video export cancelled");
      } else {
        toast.error(
          err instanceof Error
            ? err.message
            : "Could not record HD video. Try WebM or a smaller resolution.",
        );
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setPreparing(null);
      setProgress(null);
    }
  }

  async function prepareGif() {
    if (pages.length === 0) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setPreparing("gif");
    setProgress({ kind: "gif", phase: "textures", done: 0, total: pages.length });
    updatePreparedFile(null);

    try {
      const { buildCardAnimationGifFile } = await import("@/lib/editor/export-gif");
      const file = await buildCardAnimationGifFile({
        fold,
        pages,
        activePageId: activePage?.id ?? pages[0].id,
        title,
        widthMm,
        heightMm,
        settings: gifSettings,
        onProgress: (p) => setProgress({ ...p, kind: "gif" }),
        signal: controller.signal,
      });
      updatePreparedFile(file);
      toast.success("Animated GIF ready", {
        description: `${formatFileSize(file.size)} · generated in browser`,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        toast.info("GIF export cancelled");
      } else {
        toast.error(
          err instanceof Error
            ? err.message
            : "Could not build animated GIF. Please try again.",
        );
      }
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setPreparing(null);
      setProgress(null);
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

  const publicPath = shareSlug ? `/c/${shareSlug}` : "";

  function getPublicUrl(slug = shareSlug): string {
    if (!slug || typeof window === "undefined") return "";
    return `${window.location.origin}/c/${slug}`;
  }

  async function updatePublicSharing(payload: {
    isPublic?: boolean;
    regenerateShareSlug?: boolean;
  }) {
    if (!cardId) return;
    setShareBusy(true);
    try {
      const res = await fetch(`/api/cards/${cardId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(data?.error ?? `HTTP ${res.status}`);
      }
      const data = (await res.json()) as {
        card: { isPublic: boolean; shareSlug: string };
      };
      setSharing({
        isPublic: data.card.isPublic,
        shareSlug: data.card.shareSlug,
      });

      if (payload.regenerateShareSlug) {
        toast.success("New preview link created", {
          description: "The previous URL no longer works.",
        });
      } else if (data.card.isPublic) {
        toast.success("Public preview link enabled");
      } else {
        toast.success("Public link turned off (card is private)");
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not update sharing settings",
      );
    } finally {
      setShareBusy(false);
    }
  }

  async function copyPublicLink() {
    const url = getPublicUrl();
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      toast.success("Public preview link copied");
      setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      toast.error("Could not copy link");
    }
  }

  async function sharePublicLink() {
    const shareUrl = getPublicUrl();
    if (!shareUrl) return;
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({ title, url: shareUrl });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
      }
    }
    await copyPublicLink();
  }

  const progressPct =
    progress && progress.total > 0
      ? Math.round((progress.done / progress.total) * 100)
      : 0;

  const isVideoPreview = preparedFile?.type.startsWith("video/") ?? false;

  const modeSelectOptions = (
    <>
      <option value="open-close">
        {fold === "single"
          ? pages.length >= 2
            ? "Flip front & back"
            : "Showcase loop"
          : "Open, close & back"}
      </option>
      {pages.length >= 3 && (
        <option value="all-pages">Flip all {pages.length} pages</option>
      )}
      <option value="open">
        {fold === "single"
          ? pages.length >= 2
            ? "Flip forward"
            : "Tilt right"
          : "Open card"}
      </option>
      <option value="close">
        {fold === "single"
          ? pages.length >= 2
            ? "Flip back"
            : "Tilt left"
          : "Close card"}
      </option>
    </>
  );

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          cancelActiveExport();
          updatePreparedFile(null);
          setProgress(null);
          setPanel(null);
        }
        onOpenChange(next);
      }}
    >
      <DialogContent className="max-h-[90dvh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Export &amp; share</DialogTitle>
          <DialogDescription>
            Files are generated in your browser and never stored on the server.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Button
              type="button"
              variant="outline"
              className="h-auto min-h-16 flex-col gap-1.5 py-2.5"
              disabled={preparing !== null || !activePage}
              onClick={() => prepareStatic("png")}
            >
              {preparing === "png" ? (
                <Loader2 className="size-4.5 animate-spin" />
              ) : (
                <FileImage className="size-4.5" />
              )}
              <span className="text-xs font-medium">PNG</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              className="h-auto min-h-16 flex-col gap-1.5 py-2.5"
              disabled={preparing !== null || pages.length === 0}
              onClick={() => prepareStatic("pdf")}
            >
              {preparing === "pdf" ? (
                <Loader2 className="size-4.5 animate-spin" />
              ) : (
                <FileText className="size-4.5" />
              )}
              <span className="text-xs font-medium">PDF</span>
            </Button>

            <Button
              type="button"
              variant={panel === "video" ? "default" : "outline"}
              className="h-auto min-h-16 flex-col gap-1.5 py-2.5"
              disabled={preparing !== null || pages.length === 0}
              onClick={() => {
                updatePreparedFile(null);
                setPanel((prev) => (prev === "video" ? null : "video"));
              }}
            >
              {preparing === "video" ? (
                <Loader2 className="size-4.5 animate-spin" />
              ) : (
                <Video className="size-4.5" />
              )}
              <span className="text-xs font-medium">HD Video</span>
            </Button>

            <Button
              type="button"
              variant={panel === "gif" ? "default" : "outline"}
              className="h-auto min-h-16 flex-col gap-1.5 py-2.5"
              disabled={preparing !== null || pages.length === 0}
              onClick={() => {
                updatePreparedFile(null);
                setPanel((prev) => (prev === "gif" ? null : "gif"));
              }}
            >
              {preparing === "gif" ? (
                <Loader2 className="size-4.5 animate-spin" />
              ) : (
                <Film className="size-4.5" />
              )}
              <span className="text-xs font-medium">GIF</span>
            </Button>
          </div>

          {/* HD Video Panel */}
          {panel === "video" && (
            <div className="space-y-3 rounded-xl border border-border bg-secondary/35 p-3.5">
              <p className="text-[11px] text-muted-foreground">
                Full true-color 30 fps video (much sharper than GIF). Included:{" "}
                <span className="font-medium text-foreground">
                  {getAnimatedPanelSummary(fold, pages, videoMode)}
                </span>
              </p>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <label className="space-y-1">
                  <span className="font-medium text-muted-foreground">
                    Animation
                  </span>
                  <select
                    value={videoMode}
                    disabled={preparing === "video"}
                    onChange={(e) =>
                      setVideoMode(e.target.value as CardAnimationMode)
                    }
                    className="h-9 w-full rounded-lg border border-input bg-background px-2 text-xs text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {modeSelectOptions}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-medium text-muted-foreground">
                    Motion curve
                  </span>
                  <select
                    value={videoEasing}
                    disabled={preparing === "video"}
                    onChange={(e) =>
                      setVideoEasing(e.target.value as CardAnimationEasing)
                    }
                    className="h-9 w-full rounded-lg border border-input bg-background px-2 text-xs text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <option value="smooth">Smooth</option>
                    <option value="gentle">Gentle</option>
                    <option value="spring">Spring</option>
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-medium text-muted-foreground">
                    Resolution
                  </span>
                  <select
                    value={videoSize.id}
                    disabled={preparing === "video"}
                    onChange={(e) => {
                      const next =
                        VIDEO_SIZE_OPTIONS.find((s) => s.id === e.target.value) ??
                        VIDEO_SIZE_OPTIONS[0];
                      setVideoSize(next);
                    }}
                    className="h-9 w-full rounded-lg border border-input bg-background px-2 text-xs text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {VIDEO_SIZE_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-medium text-muted-foreground">
                    Format
                  </span>
                  <select
                    value={videoFormat}
                    disabled={preparing === "video"}
                    onChange={(e) =>
                      setVideoFormat(e.target.value as VideoFormatPreference)
                    }
                    className="h-9 w-full rounded-lg border border-input bg-background px-2 text-xs text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <option value="auto">Auto (MP4/WebM)</option>
                    <option value="mp4">MP4 (preferred)</option>
                    <option value="webm">WebM</option>
                  </select>
                </label>
              </div>

              <div className="flex items-center gap-1.5 text-xs">
                <span className="font-medium text-muted-foreground">Bg</span>
                {GIF_BACKGROUND_PRESETS.map((bg) => (
                  <button
                    key={bg.value}
                    type="button"
                    disabled={preparing === "video"}
                    aria-label={`${bg.label} background`}
                    title={bg.label}
                    onClick={() => setVideoBg(bg.value)}
                    style={{ backgroundColor: bg.value }}
                    className={cn(
                      "size-6 cursor-pointer rounded-full border transition-transform",
                      videoBg === bg.value
                        ? "scale-110 border-primary ring-2 ring-primary/30"
                        : "border-border",
                    )}
                  />
                ))}
              </div>

              {preparing === "video" && progress ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>
                      {progress.phase === "textures"
                        ? `Preparing page ${progress.done} / ${progress.total}...`
                        : progress.phase === "finalizing"
                          ? "Finalizing video..."
                          : "Recording HD video..."}
                    </span>
                    <span className="font-mono">{progressPct}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-border">
                    <div
                      className="h-full bg-primary transition-all duration-150"
                      style={{ width: `${Math.max(4, progressPct)}%` }}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={cancelActiveExport}
                  >
                    <X className="size-3.5" />
                    Cancel
                  </Button>
                </div>
              ) : (
                <Button
                  type="button"
                  className="min-h-10 w-full"
                  disabled={preparing !== null}
                  onClick={prepareVideo}
                >
                  <Video className="size-4" />
                  Record HD video
                </Button>
              )}
            </div>
          )}

          {/* GIF Panel */}
          {panel === "gif" && (
            <div className="space-y-3 rounded-xl border border-border bg-secondary/35 p-3.5">
              <p className="text-[11px] text-muted-foreground">
                Included:{" "}
                <span className="font-medium text-foreground">
                  {getAnimatedPanelSummary(fold, pages, gifSettings.mode)}
                </span>
                . Need sharper colors? Try <strong>HD Video</strong>.
              </p>

              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <label className="space-y-1">
                  <span className="font-medium text-muted-foreground">
                    Animation
                  </span>
                  <select
                    value={gifSettings.mode}
                    disabled={preparing === "gif"}
                    onChange={(e) =>
                      setGifSettings((s) => ({
                        ...s,
                        mode: e.target.value as CardAnimationMode,
                      }))
                    }
                    className="h-9 w-full rounded-lg border border-input bg-background px-2 text-xs text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {modeSelectOptions}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-medium text-muted-foreground">
                    Motion curve
                  </span>
                  <select
                    value={gifSettings.easing}
                    disabled={preparing === "gif"}
                    onChange={(e) =>
                      setGifSettings((s) => ({
                        ...s,
                        easing: e.target.value as CardAnimationEasing,
                      }))
                    }
                    className="h-9 w-full rounded-lg border border-input bg-background px-2 text-xs text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <option value="smooth">Smooth</option>
                    <option value="gentle">Gentle</option>
                    <option value="spring">Spring</option>
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-medium text-muted-foreground">Size</span>
                  <select
                    value={`${gifSettings.width}x${gifSettings.height}`}
                    disabled={preparing === "gif"}
                    onChange={(e) => {
                      const preset =
                        GIF_SIZE_PRESETS.find(
                          (p) => `${p.width}x${p.height}` === e.target.value,
                        ) ?? GIF_SIZE_PRESETS[1];
                      setGifSettings((s) => ({
                        ...s,
                        width: preset.width,
                        height: preset.height,
                      }));
                    }}
                    className="h-9 w-full rounded-lg border border-input bg-background px-2 text-xs text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {GIF_SIZE_PRESETS.map((p) => (
                      <option key={p.id} value={`${p.width}x${p.height}`}>
                        {p.label} ({p.hint})
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-medium text-muted-foreground">
                    Frame rate
                  </span>
                  <select
                    value={gifSettings.fps}
                    disabled={preparing === "gif"}
                    onChange={(e) =>
                      setGifSettings((s) => ({
                        ...s,
                        fps: Number(e.target.value),
                      }))
                    }
                    className="h-9 w-full rounded-lg border border-input bg-background px-2 text-xs text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <option value={12}>12 fps (Smaller)</option>
                    <option value={15}>15 fps (Balanced)</option>
                    <option value={20}>20 fps (Smoother)</option>
                  </select>
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-1.5">
                  <span className="font-medium text-muted-foreground">Bg</span>
                  {GIF_BACKGROUND_PRESETS.map((bg) => (
                    <button
                      key={bg.value}
                      type="button"
                      disabled={preparing === "gif"}
                      aria-label={`${bg.label} background`}
                      title={bg.label}
                      onClick={() =>
                        setGifSettings((s) => ({ ...s, background: bg.value }))
                      }
                      style={{ backgroundColor: bg.value }}
                      className={cn(
                        "size-6 cursor-pointer rounded-full border transition-transform",
                        gifSettings.background === bg.value
                          ? "scale-110 border-primary ring-2 ring-primary/30"
                          : "border-border",
                      )}
                    />
                  ))}
                </div>

                <label className="flex cursor-pointer items-center gap-1.5 text-xs text-foreground">
                  <input
                    type="checkbox"
                    checked={gifSettings.loop}
                    disabled={preparing === "gif"}
                    onChange={(e) =>
                      setGifSettings((s) => ({ ...s, loop: e.target.checked }))
                    }
                    className="accent-primary"
                  />
                  Loop forever
                </label>
              </div>

              {preparing === "gif" && progress ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>
                      {progress.phase === "textures"
                        ? `Preparing page ${progress.done} / ${progress.total}...`
                        : progress.phase === "encoding"
                          ? "Finishing GIF..."
                          : `Rendering frame ${progress.done} / ${progress.total}`}
                    </span>
                    <span className="font-mono">{progressPct}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-border">
                    <div
                      className="h-full bg-primary transition-all duration-150"
                      style={{ width: `${Math.max(4, progressPct)}%` }}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-full"
                    onClick={cancelActiveExport}
                  >
                    <X className="size-3.5" />
                    Cancel
                  </Button>
                </div>
              ) : (
                <Button
                  type="button"
                  className="min-h-10 w-full"
                  disabled={preparing !== null}
                  onClick={prepareGif}
                >
                  <Film className="size-4" />
                  Generate animated GIF
                </Button>
              )}
            </div>
          )}

          {preparedFile && (
            <div className="space-y-2.5 rounded-xl border border-primary/25 bg-accent/40 p-3.5">
              {previewUrl && isVideoPreview && (
                <div className="overflow-hidden rounded-lg border border-border bg-black">
                  <video
                    src={previewUrl}
                    controls
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="mx-auto max-h-56 w-full object-contain"
                  />
                </div>
              )}
              {previewUrl && !isVideoPreview && (
                <div className="overflow-hidden rounded-lg border border-border bg-card">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewUrl}
                    alt={`${title} animated GIF preview`}
                    className="mx-auto max-h-56 w-auto object-contain"
                  />
                </div>
              )}
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="truncate font-semibold text-foreground">
                  {preparedFile.name}
                </span>
                <span className="shrink-0 font-mono text-muted-foreground">
                  {formatFileSize(preparedFile.size)}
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

          {/* Public Preview Link Section */}
          <div className="space-y-3 rounded-xl border border-border bg-card p-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-foreground">
                    Public preview link
                  </span>
                  {isPublic ? (
                    <Badge variant="success" className="gap-1 text-[10px]">
                      <Globe className="size-2.5" />
                      Public
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="gap-1 text-[10px]">
                      <Lock className="size-2.5" />
                      Private
                    </Badge>
                  )}
                </div>
                <p className="text-[11px] leading-snug text-muted-foreground">
                  {isPublic
                    ? "Anyone with this URL can preview the card in 2D and 3D without signing in."
                    : "Only you can open this card until you turn on a public preview URL."}
                </p>
              </div>
            </div>

            {isPublic && shareSlug ? (
              <div className="space-y-2">
                <div className="flex items-center gap-1.5">
                  <input
                    readOnly
                    aria-label="Public preview URL"
                    value={publicPath}
                    onFocus={(e) => e.currentTarget.select()}
                    className="h-9 min-w-0 flex-1 rounded-lg border border-input bg-background px-2.5 font-mono text-[11px] text-foreground outline-none"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    className="size-9 shrink-0"
                    aria-label="Copy public link"
                    onClick={copyPublicLink}
                  >
                    {copiedLink ? (
                      <Check className="size-3.5" />
                    ) : (
                      <Copy className="size-3.5" />
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    className="size-9 shrink-0"
                    aria-label="Open public preview"
                    asChild
                  >
                    <a
                      href={publicPath}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <ExternalLink className="size-3.5" />
                    </a>
                  </Button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    size="sm"
                    className="min-h-9"
                    onClick={sharePublicLink}
                  >
                    <Link2 className="size-3.5" />
                    Share link
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="min-h-9"
                    disabled={shareBusy}
                    onClick={() =>
                      updatePublicSharing({ regenerateShareSlug: true })
                    }
                  >
                    {shareBusy ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <RefreshCw className="size-3.5" />
                    )}
                    New link
                  </Button>
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="min-h-8 w-full text-xs text-muted-foreground hover:text-destructive"
                  disabled={shareBusy}
                  onClick={() => updatePublicSharing({ isPublic: false })}
                >
                  <Lock className="size-3.5" />
                  Turn off public link
                </Button>
              </div>
            ) : (
              <Button
                type="button"
                variant="secondary"
                className="min-h-10 w-full"
                disabled={shareBusy || !cardId}
                onClick={() => updatePublicSharing({ isPublic: true })}
              >
                {shareBusy ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Globe className="size-4" />
                )}
                Create public preview link
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
