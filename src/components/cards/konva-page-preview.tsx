"use client";

import { useEffect, useState } from "react";
import { renderPageToDataUrl } from "@/lib/editor/render-page";
import { cn } from "@/lib/utils";
import type { PageContent } from "@/types/editor";

/**
 * Renders a single card page using Greetty's exact Konva off-screen renderer so
 * the 2D public preview matches the editor, 3D folding view, PNG, PDF, GIF, and
 * video outputs pixel-for-pixel (including word wrapping, emojis, strokes, shadows).
 */
export function KonvaPagePreview({
  content,
  widthMm,
  heightMm,
  alt,
  className,
  pixelRatio = 2,
}: {
  content: PageContent | null;
  widthMm: number;
  heightMm: number;
  alt: string;
  className?: string;
  pixelRatio?: number;
}) {
  const [rendered, setRendered] = useState<{
    key: string;
    url: string | null;
  }>({ key: "", url: null });

  const renderKey = content ? JSON.stringify(content) + `|${widthMm}x${heightMm}@${pixelRatio}` : "";

  useEffect(() => {
    if (!content) return;
    let cancelled = false;

    renderPageToDataUrl(content, widthMm, heightMm, pixelRatio)
      .then((url) => {
        if (!cancelled) setRendered({ key: renderKey, url });
      })
      .catch(() => {
        if (!cancelled) setRendered({ key: renderKey, url: null });
      });

    return () => {
      cancelled = true;
    };
  }, [content, heightMm, pixelRatio, renderKey, widthMm]);

  if (!content || rendered.key !== renderKey || !rendered.url) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={cn(
          "flex h-full w-full items-center justify-center bg-card text-xs text-muted-foreground",
          className,
        )}
      >
        Rendering preview...
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={rendered.url}
      alt={alt}
      className={cn("h-full w-full object-contain", className)}
    />
  );
}
