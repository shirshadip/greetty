"use client";

// Browser-only animated GIF exporter for Greetty's 3D card open/close animations.
// Reuses the exact Three.js folding rig, role-based panel mapper, and shared
// timeline used by Preview3D, encoding locally with `gifenc` (never uploaded).
//
// Sequential abortable progress flow adapted from orcanva's render-queue pattern (MIT).

import {
  Color,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  TextureLoader,
  WebGLRenderer,
  type Texture,
} from "three";
import {
  DEFAULT_CARD_ANIMATION_OPTIONS,
  applyCardEasing,
  computeCameraForFoldState,
  getCardTimelineDurationSec,
  sampleCardOpenProgress,
  type GifExportProgress,
  type GifExportSettings,
} from "@/lib/editor/card-timeline";
import {
  applyFoldOpenToRig,
  buildFoldingCardRig,
  disposeFoldingCardRig,
  disposePanelTexturePairs,
  loadFoldPanelTextures,
  type PanelTexturePair,
} from "@/lib/editor/fold-scene";
import { renderPageToDataUrl } from "@/lib/editor/render-page";
import type { CardPageRecord, FoldType } from "@/types/card";

function safeFilename(title: string): string {
  const cleaned = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return cleaned || "greetty-card";
}

function yieldToUi(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}

function checkAborted(signal?: AbortSignal) {
  if (signal?.aborted) {
    throw new DOMException("GIF export cancelled", "AbortError");
  }
}

async function loadSequentialPageTextures(
  pages: readonly CardPageRecord[],
  widthMm: number,
  heightMm: number,
  signal?: AbortSignal,
): Promise<Texture[]> {
  const loader = new TextureLoader();
  const textures: Texture[] = [];
  for (const page of pages) {
    checkAborted(signal);
    const dataUrl = await renderPageToDataUrl(page.content, widthMm, heightMm, 1.75);
    const tex = await loader.loadAsync(dataUrl);
    tex.colorSpace = SRGBColorSpace;
    tex.needsUpdate = true;
    textures.push(tex);
  }
  return textures;
}

export async function buildCardAnimationGifFile({
  fold,
  pages,
  title,
  widthMm,
  heightMm,
  settings,
  onProgress,
  signal,
}: {
  fold: FoldType;
  pages: CardPageRecord[];
  activePageId?: string;
  title: string;
  widthMm: number;
  heightMm: number;
  settings: GifExportSettings;
  onProgress?: (progress: GifExportProgress) => void;
  signal?: AbortSignal;
}): Promise<File> {
  const { GIFEncoder, quantize, applyPalette } = await import("gifenc");

  const sortedPages = [...pages].sort((a, b) => a.position - b.position);
  const fps = Math.max(6, Math.min(24, Math.round(settings.fps)));
  const frameDelayMs = Math.round(1000 / fps);
  const aspectHeight = Math.max(0.5, Math.min(2.2, heightMm / Math.max(1, widthMm)));
  const isSingleDeck = fold === "single" && sortedPages.length >= 3;

  onProgress?.({ phase: "textures", done: 0, total: 1 });
  checkAborted(signal);

  let panelTextures: PanelTexturePair[] = [];
  let deckTextures: Texture[] = [];

  try {
    if (isSingleDeck) {
      deckTextures = await loadSequentialPageTextures(
        sortedPages,
        widthMm,
        heightMm,
        signal,
      );
      panelTextures = [{ in: deckTextures[0] ?? null, out: deckTextures[1] ?? null }];
    } else {
      panelTextures = await loadFoldPanelTextures(
        fold,
        sortedPages,
        widthMm,
        heightMm,
        1.75,
        signal,
      );
    }
    onProgress?.({ phase: "textures", done: 1, total: 1 });

    const glCanvas = document.createElement("canvas");
    glCanvas.width = settings.width;
    glCanvas.height = settings.height;

    let renderer: WebGLRenderer;
    try {
      renderer = new WebGLRenderer({
        canvas: glCanvas,
        antialias: true,
        alpha: false,
        preserveDrawingBuffer: true,
        powerPreference: "default",
      });
    } catch {
      throw new Error(
        "WebGL is unavailable in this browser, so the animated 3D GIF could not be rendered.",
      );
    }

    const rig = buildFoldingCardRig(fold, panelTextures, aspectHeight);

    try {
      renderer.setPixelRatio(1);
      renderer.setSize(settings.width, settings.height, false);
      renderer.outputColorSpace = SRGBColorSpace;

      const scene = new Scene();
      scene.background = new Color(settings.background);
      scene.add(rig.root);

      const camera = new PerspectiveCamera(
        42,
        settings.width / settings.height,
        0.1,
        100,
      );

      const frameCanvas = document.createElement("canvas");
      frameCanvas.width = settings.width;
      frameCanvas.height = settings.height;
      const ctx = frameCanvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) {
        throw new Error("Could not initialize 2D canvas context for GIF encoding.");
      }

      const encoder = GIFEncoder();

      if (isSingleDeck) {
        // Cycle cleanly through EVERY page of a 3+-page single card by flipping 180°
        // per transition and swapping the hidden face texture only while edge-on.
        const pageCount = deckTextures.length;
        const holdSec = 0.65;
        const flipSec = 0.85;
        const stepSec = holdSec + flipSec;
        const steps = settings.loop ? pageCount : Math.max(1, pageCount - 1);
        const totalDuration = steps * stepSec;
        const frameCount = Math.max(4, Math.round(totalDuration * fps));
        const dist = 3.65 * Math.max(0.85, Math.min(1.35, aspectHeight / 1.35));

        const assignFace = (side: "in" | "out", tex: Texture) => {
          const mat = side === "in" ? rig.centerInMaterial : rig.centerOutMaterial;
          if (mat.map !== tex) {
            mat.map = tex;
            mat.color.set("#ffffff");
            mat.needsUpdate = true;
          }
        };

        for (let i = 0; i < frameCount; i++) {
          checkAborted(signal);
          const t = (i / Math.max(1, frameCount - 1)) * totalDuration;
          const stepIndex = Math.min(steps - 1, Math.floor(t / stepSec));
          const local = t - stepIndex * stepSec;
          const flipT =
            local <= holdSec ? 0 : Math.min(1, (local - holdSec) / flipSec);
          const eased = applyCardEasing(flipT, settings.easing);
          const currentIdx = stepIndex % pageCount;
          const nextIdx = (stepIndex + 1) % pageCount;

          // Alternate faces on each half-turn so the viewer never sees a swap.
          if (stepIndex % 2 === 0) {
            assignFace("in", deckTextures[currentIdx]);
            assignFace("out", deckTextures[nextIdx]);
          } else {
            assignFace("out", deckTextures[currentIdx]);
            assignFace("in", deckTextures[nextIdx]);
          }

          const azimuth = (stepIndex + eased) * Math.PI;
          const elevation = 0.08 + Math.sin(eased * Math.PI) * 0.05;
          camera.position.set(
            Math.sin(azimuth) * Math.cos(elevation) * dist,
            Math.sin(elevation) * dist,
            Math.cos(azimuth) * Math.cos(elevation) * dist,
          );
          camera.lookAt(0, 0, 0);

          renderer.render(scene, camera);
          ctx.drawImage(glCanvas, 0, 0, settings.width, settings.height);

          const rgba = ctx.getImageData(0, 0, settings.width, settings.height).data;
          const palette = quantize(rgba, 256, { format: "rgb565" });
          const index = applyPalette(rgba, palette, "rgb565");

          encoder.writeFrame(index, settings.width, settings.height, {
            palette,
            delay: frameDelayMs,
            repeat: settings.loop ? 0 : -1,
          });

          onProgress?.({
            phase: i === frameCount - 1 ? "encoding" : "frames",
            done: i + 1,
            total: frameCount,
          });
          await yieldToUi();
        }
      } else {
        const options = {
          ...DEFAULT_CARD_ANIMATION_OPTIONS[settings.mode],
          easing: settings.easing,
        };
        const durationSec = getCardTimelineDurationSec(options);
        const frameCount = Math.max(2, Math.round(durationSec * fps));

        for (let i = 0; i < frameCount; i++) {
          checkAborted(signal);
          const timeSec = (i / Math.max(1, frameCount - 1)) * durationSec;
          const openProgress = sampleCardOpenProgress(timeSec, options);
          applyFoldOpenToRig(rig, fold, openProgress);

          const cam = computeCameraForFoldState(
            fold,
            openProgress,
            aspectHeight,
            timeSec,
            settings.mode,
            sortedPages.length,
          );
          camera.position.set(cam.position[0], cam.position[1], cam.position[2]);
          camera.lookAt(cam.lookAt[0], cam.lookAt[1], cam.lookAt[2]);

          renderer.render(scene, camera);
          ctx.drawImage(glCanvas, 0, 0, settings.width, settings.height);

          const rgba = ctx.getImageData(0, 0, settings.width, settings.height).data;
          const palette = quantize(rgba, 256, { format: "rgb565" });
          const index = applyPalette(rgba, palette, "rgb565");

          encoder.writeFrame(index, settings.width, settings.height, {
            palette,
            delay: frameDelayMs,
            repeat: settings.loop ? 0 : -1,
          });

          onProgress?.({
            phase: i === frameCount - 1 ? "encoding" : "frames",
            done: i + 1,
            total: frameCount,
          });
          await yieldToUi();
        }
      }

      checkAborted(signal);
      encoder.finish();
      const bytes = encoder.bytes();
      const blob = new Blob([new Uint8Array(bytes)], { type: "image/gif" });
      return new File([blob], `${safeFilename(title)}-${settings.mode}.gif`, {
        type: "image/gif",
      });
    } finally {
      disposeFoldingCardRig(rig);
      renderer.dispose();
      renderer.forceContextLoss();
    }
  } finally {
    disposePanelTexturePairs(panelTextures);
    for (const tex of deckTextures) tex.dispose();
  }
}
