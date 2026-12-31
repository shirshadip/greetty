"use client";

// Browser-only animated GIF exporter for Greetty's 3D card open/close & all-pages
// flip animations. Encodes locally with `gifenc` (never uploaded to the server).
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
import {
  mapPagesToPanelSlots,
  needsFlipDeckForAllPages,
} from "@/lib/editor/folds";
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
  pixelRatio: number,
  onProgress?: (progress: GifExportProgress) => void,
  signal?: AbortSignal,
): Promise<Texture[]> {
  const loader = new TextureLoader();
  const textures: Texture[] = [];
  for (let i = 0; i < pages.length; i++) {
    checkAborted(signal);
    const dataUrl = await renderPageToDataUrl(
      pages[i].content,
      widthMm,
      heightMm,
      pixelRatio,
    );
    const tex = await loader.loadAsync(dataUrl);
    tex.colorSpace = SRGBColorSpace;
    tex.needsUpdate = true;
    textures.push(tex);
    onProgress?.({ phase: "textures", done: i + 1, total: pages.length });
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

  // Preserve page order safely even when positions tie.
  const sortedPages = pages
    .map((p, idx) => ({ p, idx }))
    .sort((a, b) => a.p.position - b.p.position || a.idx - b.idx)
    .map(({ p }) => p);

  const requestedFps = Math.max(6, Math.min(24, Math.round(settings.fps)));
  const aspectHeight = Math.max(0.5, Math.min(2.2, heightMm / Math.max(1, widthMm)));
  const useFlipDeck =
    settings.mode === "all-pages" ||
    needsFlipDeckForAllPages(fold, sortedPages);

  onProgress?.({ phase: "textures", done: 0, total: Math.max(1, sortedPages.length) });
  checkAborted(signal);

  let panelTextures: PanelTexturePair[] = [];
  let deckTextures: Texture[] = [];

  try {
    // Slightly lighter texture ratio on long multi-page cards so browser memory stays safe.
    const textureRatio = sortedPages.length > 5 ? 1.25 : 1.65;

    if (useFlipDeck) {
      deckTextures = await loadSequentialPageTextures(
        sortedPages,
        widthMm,
        heightMm,
        textureRatio,
        onProgress,
        signal,
      );
      panelTextures = [{ in: deckTextures[0] ?? null, out: deckTextures[1] ?? null }];
    } else {
      panelTextures = await loadFoldPanelTextures(
        fold,
        sortedPages,
        widthMm,
        heightMm,
        textureRatio,
        signal,
      );
      onProgress?.({ phase: "textures", done: 1, total: 1 });
    }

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

    // In flip-deck mode always use a single flat plane so every page 1..N shows full-size in order.
    const rigFold: FoldType = useFlipDeck ? "single" : fold;
    const rig = buildFoldingCardRig(rigFold, panelTextures, aspectHeight);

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

      if (useFlipDeck) {
        const pageCount = deckTextures.length;
        const holdSec = pageCount >= 6 ? 0.5 : 0.65;
        const flipSec = pageCount >= 6 ? 0.55 : 0.7;
        const stepSec = holdSec + flipSec;
        const steps =
          pageCount <= 1
            ? 1
            : settings.loop
              ? pageCount
              : pageCount - 1;
        const totalDuration = steps * stepSec;

        // Cap total frames at 140 so 6-12 page GIFs encode cleanly without crashing mobile RAM.
        const maxFrames = 140;
        const effectiveFps = Math.max(
          6,
          Math.min(requestedFps, Math.floor(maxFrames / Math.max(0.5, totalDuration))),
        );
        const frameDelayMs = Math.round(1000 / effectiveFps);
        const frameCount = Math.max(4, Math.min(maxFrames, Math.round(totalDuration * effectiveFps)));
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
          // Avoid wrapping the exact final frame of a loop back onto step 0 duplicate.
          const progressRatio =
            settings.loop && pageCount > 1
              ? i / frameCount
              : i / Math.max(1, frameCount - 1);
          const t = progressRatio * totalDuration;
          const stepIndex = Math.min(steps - 1, Math.floor(t / stepSec));
          const local = t - stepIndex * stepSec;
          const flipT =
            pageCount <= 1 || local <= holdSec
              ? 0
              : Math.min(1, (local - holdSec) / flipSec);
          const eased = applyCardEasing(flipT, settings.easing);
          const currentIdx = stepIndex % pageCount;
          const nextIdx = (stepIndex + 1) % pageCount;

          if (pageCount === 1) {
            assignFace("in", deckTextures[0]);
            const sway = Math.sin(progressRatio * Math.PI * 2) * 0.36;
            camera.position.set(
              Math.sin(sway) * dist,
              0.24,
              Math.cos(sway) * dist,
            );
          } else {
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
          }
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
        const slots = mapPagesToPanelSlots(fold, sortedPages);
        const hasBackCover =
          fold !== "single" &&
          slots.some((s, idx) => idx > 0 && s.out !== null) &&
          settings.mode === "open-close";

        const baseOpts = {
          ...DEFAULT_CARD_ANIMATION_OPTIONS[settings.mode],
          easing: settings.easing,
        };
        const baseDur = getCardTimelineDurationSec(baseOpts);
        // When a folded card has a back cover, rotate smoothly around to reveal it after closing.
        const backRevealDur = hasBackCover ? 1.8 : 0;
        const totalDuration = baseDur + backRevealDur;
        const frameDelayMs = Math.round(1000 / requestedFps);
        const frameCount = Math.max(2, Math.round(totalDuration * requestedFps));

        for (let i = 0; i < frameCount; i++) {
          checkAborted(signal);
          const timeSec = (i / Math.max(1, frameCount - 1)) * totalDuration;
          const openProgress =
            timeSec <= baseDur
              ? sampleCardOpenProgress(timeSec, baseOpts)
              : 0;
          applyFoldOpenToRig(rig, fold, openProgress);

          if (timeSec > baseDur && hasBackCover) {
            const localBack = (timeSec - baseDur) / backRevealDur;
            const turn = applyCardEasing(
              localBack < 0.45
                ? localBack / 0.45
                : localBack > 0.7
                  ? (1 - localBack) / 0.3
                  : 1,
              "smooth",
            );
            const azimuth = 0.28 + turn * (Math.PI - 0.28);
            const dist =
              (fold === "accordion" ? 5.6 : 3.9) *
              Math.max(0.85, Math.min(1.35, aspectHeight / 1.35));
            camera.position.set(
              Math.sin(azimuth) * dist,
              0.38,
              Math.cos(azimuth) * dist,
            );
            camera.lookAt(0, 0, 0);
          } else {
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
          }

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
