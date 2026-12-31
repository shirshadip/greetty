"use client";

// Browser-only HD video exporter (WebM / MP4 via MediaRecorder) for Greetty's
// 3D card open/close and all-pages flip animations. Reuses the exact same fold
// rig, role-based panel mapper, and timeline as Preview3D & GIF export.
// Never uploads video files to the server.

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
  type CardAnimationEasing,
  type CardAnimationMode,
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

export type VideoFormatPreference = "auto" | "mp4" | "webm";

export interface VideoExportSettings {
  mode: CardAnimationMode;
  easing: CardAnimationEasing;
  width: number;
  height: number;
  fps: number;
  background: string;
  format: VideoFormatPreference;
}

export interface VideoExportProgress {
  phase: "textures" | "recording" | "finalizing";
  done: number;
  total: number;
}

export const VIDEO_SIZE_PRESETS = [
  { id: "hd", label: "1280 × 720 (HD)", hint: "Landscape", width: 1280, height: 720 },
  { id: "sq", label: "1080 × 1080", hint: "Square / Social", width: 1080, height: 1080 },
  { id: "port", label: "720 × 1280", hint: "Reels / Stories", width: 720, height: 1280 },
] as const;

export function pickSupportedVideoMime(
  preference: VideoFormatPreference = "auto",
): { mimeType: string; ext: "mp4" | "webm" } {
  if (typeof MediaRecorder === "undefined") {
    throw new Error("Video recording (MediaRecorder) is not supported in this browser.");
  }

  const mp4Candidates = [
    "video/mp4;codecs=avc1.42E01E",
    "video/mp4;codecs=h264",
    "video/mp4",
  ];
  const webmCandidates = [
    "video/webm;codecs=vp9",
    "video/webm;codecs=vp8",
    "video/webm",
  ];

  const ordered =
    preference === "mp4"
      ? [...mp4Candidates, ...webmCandidates]
      : preference === "webm"
        ? [...webmCandidates, ...mp4Candidates]
        : [...mp4Candidates, ...webmCandidates];

  for (const candidate of ordered) {
    if (MediaRecorder.isTypeSupported(candidate)) {
      return {
        mimeType: candidate,
        ext: candidate.startsWith("video/mp4") ? "mp4" : "webm",
      };
    }
  }

  return { mimeType: "", ext: "webm" };
}

function safeFilename(title: string): string {
  const cleaned = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return cleaned || "greetty-card";
}

function checkAborted(signal?: AbortSignal) {
  if (signal?.aborted) {
    throw new DOMException("Video export cancelled", "AbortError");
  }
}

async function loadSequentialPageTextures(
  pages: readonly CardPageRecord[],
  widthMm: number,
  heightMm: number,
  pixelRatio: number,
  onProgress?: (progress: VideoExportProgress) => void,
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

export async function buildCardAnimationVideoFile({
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
  title: string;
  widthMm: number;
  heightMm: number;
  settings: VideoExportSettings;
  onProgress?: (progress: VideoExportProgress) => void;
  signal?: AbortSignal;
}): Promise<File> {
  const { mimeType, ext } = pickSupportedVideoMime(settings.format);

  const sortedPages = pages
    .map((p, idx) => ({ p, idx }))
    .sort((a, b) => a.p.position - b.p.position || a.idx - b.idx)
    .map(({ p }) => p);

  const fps = Math.max(24, Math.min(60, Math.round(settings.fps)));
  const aspectHeight = Math.max(0.5, Math.min(2.2, heightMm / Math.max(1, widthMm)));
  const useFlipDeck =
    settings.mode === "all-pages" ||
    needsFlipDeckForAllPages(fold, sortedPages);

  onProgress?.({ phase: "textures", done: 0, total: Math.max(1, sortedPages.length) });
  checkAborted(signal);

  let panelTextures: PanelTexturePair[] = [];
  let deckTextures: Texture[] = [];

  try {
    const textureRatio = sortedPages.length > 6 ? 1.9 : 2.4;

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

    checkAborted(signal);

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
        powerPreference: "high-performance",
      });
    } catch {
      throw new Error(
        "WebGL is unavailable in this browser, so the HD video could not be rendered.",
      );
    }

    const rigFold: FoldType = useFlipDeck ? "single" : fold;
    const rig = buildFoldingCardRig(rigFold, panelTextures, aspectHeight);
    let stream: MediaStream | null = null;
    let recorder: MediaRecorder | null = null;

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

      const slots = mapPagesToPanelSlots(fold, sortedPages);
      const hasBackCover =
        !useFlipDeck &&
        fold !== "single" &&
        slots.some((s, idx) => idx > 0 && s.out !== null) &&
        settings.mode === "open-close";

      const baseOpts = {
        ...DEFAULT_CARD_ANIMATION_OPTIONS[settings.mode],
        easing: settings.easing,
      };
      const baseDur = getCardTimelineDurationSec(baseOpts);
      const backRevealDur = hasBackCover ? 2.0 : 0;

      const pageCount = deckTextures.length;
      const holdSec = 0.75;
      const flipSec = 0.85;
      const stepSec = holdSec + flipSec;
      const deckSteps = pageCount <= 1 ? 1 : pageCount;
      const totalDuration = useFlipDeck
        ? deckSteps * stepSec
        : baseDur + backRevealDur;

      const assignFace = (side: "in" | "out", tex: Texture) => {
        const mat = side === "in" ? rig.centerInMaterial : rig.centerOutMaterial;
        if (mat.map !== tex) {
          mat.map = tex;
          mat.color.set("#ffffff");
          mat.needsUpdate = true;
        }
      };

      const renderAtTime = (timeSec: number) => {
        if (useFlipDeck) {
          const dist = 3.65 * Math.max(0.85, Math.min(1.35, aspectHeight / 1.35));
          const stepIndex = Math.min(deckSteps - 1, Math.floor(timeSec / stepSec));
          const local = timeSec - stepIndex * stepSec;
          const flipT =
            pageCount <= 1 || local <= holdSec
              ? 0
              : Math.min(1, (local - holdSec) / flipSec);
          const eased = applyCardEasing(flipT, settings.easing);
          const currentIdx = stepIndex % pageCount;
          const nextIdx = (stepIndex + 1) % pageCount;

          if (pageCount === 1) {
            assignFace("in", deckTextures[0]);
            const sway = Math.sin((timeSec / Math.max(0.1, totalDuration)) * Math.PI * 2) * 0.36;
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
        } else {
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
        }

        renderer.render(scene, camera);
      };

      // Draw frame 0 before starting captureStream so the encoder has immediate content.
      renderAtTime(0);

      stream = glCanvas.captureStream(fps);
      const chunks: BlobPart[] = [];
      recorder = new MediaRecorder(
        stream,
        mimeType
          ? { mimeType, videoBitsPerSecond: 6_000_000 }
          : { videoBitsPerSecond: 6_000_000 },
      );

      const stoppedPromise = new Promise<Blob>((resolve, reject) => {
        if (!recorder) return reject(new Error("Recorder failed to start."));
        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) chunks.push(ev.data);
        };
        recorder.onerror = () =>
          reject(new Error("Video encoding failed in this browser."));
        recorder.onstop = () => {
          const finalType = mimeType || recorder?.mimeType || `video/${ext}`;
          resolve(new Blob(chunks, { type: finalType }));
        };
      });

      recorder.start(100);
      const startMs = performance.now();
      const totalMs = totalDuration * 1000;

      await new Promise<void>((resolve, reject) => {
        const tick = () => {
          if (signal?.aborted) {
            reject(new DOMException("Video export cancelled", "AbortError"));
            return;
          }
          const elapsedMs = performance.now() - startMs;
          const clampedSec = Math.min(totalDuration, elapsedMs / 1000);
          renderAtTime(clampedSec);

          onProgress?.({
            phase: "recording",
            done: Math.min(Math.round(elapsedMs / 100), Math.round(totalMs / 100)),
            total: Math.max(1, Math.round(totalMs / 100)),
          });

          if (elapsedMs >= totalMs) {
            resolve();
            return;
          }
          requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });

      onProgress?.({ phase: "finalizing", done: 1, total: 1 });
      if (recorder.state !== "inactive") {
        recorder.stop();
      }
      const blob = await stoppedPromise;
      checkAborted(signal);

      return new File([blob], `${safeFilename(title)}-${settings.mode}.${ext}`, {
        type: blob.type || `video/${ext}`,
      });
    } finally {
      if (recorder && recorder.state !== "inactive") {
        try {
          recorder.stop();
        } catch {}
      }
      if (stream) {
        for (const track of stream.getTracks()) track.stop();
      }
      disposeFoldingCardRig(rig);
      renderer.dispose();
      renderer.forceContextLoss();
    }
  } finally {
    disposePanelTexturePairs(panelTextures);
    for (const tex of deckTextures) tex.dispose();
  }
}
