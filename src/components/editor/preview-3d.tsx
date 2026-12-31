"use client";

// Adapted from greetty-phase3.zip (components/Preview3D.js) and upgraded to use
// Greetty's shared fold rig and deterministic open/close animation timeline.

import {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
} from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { Book, BookOpen, Pause, Play, Repeat } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DEFAULT_CARD_ANIMATION_OPTIONS,
  applyCardEasing,
  getCardTimelineDurationSec,
  sampleCardOpenProgress,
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
import { useEditorStore } from "@/store/editor-store";
import { cn } from "@/lib/utils";
import type { FoldType, PageRole } from "@/types/card";
import type { PageContent } from "@/types/editor";

export interface Preview3DPageInput {
  id: string;
  position: number;
  role: PageRole;
  content: PageContent;
}

interface PlaybackState {
  playing: boolean;
  mode: CardAnimationMode;
  loop: boolean;
  speed: number;
  timeSec: number;
  /** Manual target when user clicks Open or Close once. */
  targetOpen: number | null;
  targetStartOpen: number;
  targetElapsed: number;
  open: number;
}

function FoldingCardRigMesh({
  fold,
  panelTextures,
  aspectHeight,
  playbackRef,
  onSyncOpen,
  onPlaybackStop,
}: {
  fold: FoldType;
  panelTextures: PanelTexturePair[];
  aspectHeight: number;
  playbackRef: MutableRefObject<PlaybackState>;
  onSyncOpen: (value: number) => void;
  onPlaybackStop: () => void;
}) {
  const pointerDownRef = useRef<{ x: number; y: number } | null>(null);
  const lastSyncRef = useRef(0);

  const rig = useMemo(
    () => buildFoldingCardRig(fold, panelTextures, aspectHeight),
    [fold, panelTextures, aspectHeight],
  );

  useEffect(() => {
    applyFoldOpenToRig(rig, fold, playbackRef.current.open);
    return () => {
      disposeFoldingCardRig(rig);
    };
  }, [fold, playbackRef, rig]);

  useFrame((_state, delta) => {
    const dt = Math.min(0.05, delta);
    const pb = playbackRef.current;

    if (pb.targetOpen !== null) {
      const dur = 0.9 / Math.max(0.25, pb.speed);
      pb.targetElapsed += dt;
      const t = Math.min(1, pb.targetElapsed / dur);
      const eased = applyCardEasing(t, "smooth");
      pb.open = pb.targetStartOpen + (pb.targetOpen - pb.targetStartOpen) * eased;
      if (t >= 1) {
        pb.open = pb.targetOpen;
        pb.targetOpen = null;
        pb.playing = false;
        onSyncOpen(pb.open);
        onPlaybackStop();
      } else {
        lastSyncRef.current += dt;
        if (lastSyncRef.current >= 0.08) {
          lastSyncRef.current = 0;
          onSyncOpen(pb.open);
        }
      }
      applyFoldOpenToRig(rig, fold, pb.open);
      return;
    }

    if (pb.playing) {
      const opts = DEFAULT_CARD_ANIMATION_OPTIONS[pb.mode];
      const total = getCardTimelineDurationSec(opts);
      pb.timeSec += dt * pb.speed;

      if (pb.timeSec >= total) {
        if (pb.loop) {
          pb.timeSec %= total;
        } else {
          pb.timeSec = total;
          pb.playing = false;
          pb.open = sampleCardOpenProgress(pb.timeSec, opts);
          applyFoldOpenToRig(rig, fold, pb.open);
          onSyncOpen(pb.open);
          onPlaybackStop();
          return;
        }
      }

      pb.open = sampleCardOpenProgress(pb.timeSec, opts);
      applyFoldOpenToRig(rig, fold, pb.open);
      lastSyncRef.current += dt;
      if (lastSyncRef.current >= 0.08) {
        lastSyncRef.current = 0;
        onSyncOpen(pb.open);
      }
      return;
    }

    applyFoldOpenToRig(rig, fold, pb.open);
  });

  function handlePointerDown(e: { clientX: number; clientY: number }) {
    pointerDownRef.current = { x: e.clientX, y: e.clientY };
  }

  function handlePointerUp(e: { clientX: number; clientY: number }) {
    const start = pointerDownRef.current;
    pointerDownRef.current = null;
    if (!start || fold === "single") return;
    const dist = Math.hypot(e.clientX - start.x, e.clientY - start.y);
    if (dist > 6) return; // user was orbiting, not clicking

    const pb = playbackRef.current;
    pb.targetStartOpen = pb.open;
    pb.targetOpen = pb.open >= 0.5 ? 0 : 1;
    pb.targetElapsed = 0;
    pb.playing = false;
  }

  return (
    <primitive
      object={rig.root}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
    />
  );
}

/**
 * Reusable 3D folding preview used by both the editor and /templates/[templateId].
 * Includes open/close playback driven by the shared card-timeline module.
 */
export function FoldingCardPreview3D({
  fold,
  pages,
  widthMm,
  heightMm,
}: {
  fold: FoldType;
  pages: Preview3DPageInput[];
  activePageId?: string;
  widthMm: number;
  heightMm: number;
}) {
  const initialOpen = fold === "single" ? 1 : 0.72;
  const [open, setOpen] = useState(initialOpen);
  const [playing, setPlaying] = useState(false);
  const [mode, setMode] = useState<CardAnimationMode>("open-close");
  const [loop, setLoop] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [panelTextures, setPanelTextures] = useState<PanelTexturePair[]>([]);
  const [loading, setLoading] = useState(true);

  const playbackRef = useRef<PlaybackState>({
    playing: false,
    mode: "open-close",
    loop: true,
    speed: 1,
    timeSec: 0,
    targetOpen: null,
    targetStartOpen: initialOpen,
    targetElapsed: 0,
    open: initialOpen,
  });

  const aspectHeight = useMemo(
    () => Math.max(0.5, Math.min(2.2, heightMm / Math.max(1, widthMm))),
    [heightMm, widthMm],
  );

  useEffect(() => {
    let cancelled = false;
    let allocated: PanelTexturePair[] = [];

    loadFoldPanelTextures(fold, pages, widthMm, heightMm, 1.5)
      .then((loaded) => {
        allocated = loaded;
        if (cancelled) {
          disposePanelTexturePairs(loaded);
          return;
        }
        setPanelTextures(loaded);
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      disposePanelTexturePairs(allocated);
    };
  }, [fold, heightMm, pages, widthMm]);

  function handleSliderChange(next: number) {
    const pb = playbackRef.current;
    pb.playing = false;
    pb.targetOpen = null;
    pb.open = next;
    setPlaying(false);
    setOpen(next);
  }

  function handlePlayPause() {
    const pb = playbackRef.current;
    if (playing) {
      pb.playing = false;
      setPlaying(false);
      return;
    }

    const opts = DEFAULT_CARD_ANIMATION_OPTIONS[mode];
    const total = getCardTimelineDurationSec(opts);
    pb.mode = mode;
    pb.loop = loop;
    pb.speed = speed;
    pb.targetOpen = null;
    if (pb.timeSec >= total - 0.01) {
      pb.timeSec = 0;
    } else if (pb.timeSec === 0) {
      pb.open = sampleCardOpenProgress(0, opts);
      setOpen(pb.open);
    }
    pb.playing = true;
    setPlaying(true);
  }

  function animateTo(target: 0 | 1) {
    const pb = playbackRef.current;
    pb.speed = speed;
    pb.targetStartOpen = pb.open;
    pb.targetOpen = target;
    pb.targetElapsed = 0;
    pb.playing = false;
    setPlaying(false);
  }

  function handleModeChange(next: CardAnimationMode) {
    const pb = playbackRef.current;
    pb.mode = next;
    pb.timeSec = 0;
    setMode(next);
  }

  function handleLoopToggle() {
    const next = !loop;
    playbackRef.current.loop = next;
    setLoop(next);
  }

  function handleSpeedChange(next: number) {
    playbackRef.current.speed = next;
    setSpeed(next);
  }

  return (
    <div className="relative flex h-full w-full flex-col craft-grid">
      <div className="relative min-h-0 flex-1">
        {loading && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center text-xs text-muted-foreground">
            Rendering 3D panels...
          </div>
        )}
        <Canvas
          camera={{ position: [0, 0, fold === "accordion" ? 6.2 : 4.2], fov: 42 }}
          className="h-full w-full"
        >
          <Suspense fallback={null}>
            <FoldingCardRigMesh
              fold={fold}
              panelTextures={panelTextures}
              aspectHeight={aspectHeight}
              playbackRef={playbackRef}
              onSyncOpen={setOpen}
              onPlaybackStop={() => setPlaying(false)}
            />
          </Suspense>
          <OrbitControls
            enablePan={false}
            minDistance={1.8}
            maxDistance={9}
          />
        </Canvas>
      </div>

      <div className="shrink-0 space-y-2.5 border-t border-border bg-card/95 px-3 py-3 backdrop-blur-xs sm:px-4">
        {fold !== "single" ? (
          <>
            <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
              <Button
                type="button"
                size="sm"
                onClick={handlePlayPause}
                className="min-h-8 gap-1.5 px-3"
              >
                {playing ? (
                  <Pause className="size-3.5" />
                ) : (
                  <Play className="size-3.5" />
                )}
                {playing ? "Pause" : "Animate"}
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-8 gap-1 px-2.5"
                onClick={() => animateTo(0)}
                aria-label="Close card"
              >
                <Book className="size-3.5" />
                <span className="hidden sm:inline">Close</span>
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-8 gap-1 px-2.5"
                onClick={() => animateTo(1)}
                aria-label="Open card"
              >
                <BookOpen className="size-3.5" />
                <span className="hidden sm:inline">Open</span>
              </Button>

              <select
                aria-label="Animation sequence"
                value={mode}
                onChange={(e) => handleModeChange(e.target.value as CardAnimationMode)}
                className="h-8 rounded-lg border border-input bg-background px-2 text-xs text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="open-close">Open &amp; close</option>
                <option value="open">Open</option>
                <option value="close">Close</option>
              </select>

              <select
                aria-label="Playback speed"
                value={speed}
                onChange={(e) => handleSpeedChange(Number(e.target.value))}
                className="h-8 rounded-lg border border-input bg-background px-2 text-xs text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value={0.75}>0.75×</option>
                <option value={1}>1×</option>
                <option value={1.5}>1.5×</option>
              </select>

              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label="Loop animation"
                aria-pressed={loop}
                onClick={handleLoopToggle}
                className={cn(
                  "size-8",
                  loop && "border-primary/40 bg-accent text-accent-foreground",
                )}
              >
                <Repeat className="size-3.5" />
              </Button>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <span className="hidden text-[11px] text-muted-foreground sm:inline">
                Drag to rotate · click card to toggle
              </span>
              <label className="flex items-center gap-2 text-xs font-medium text-foreground">
                <span>Open</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={open}
                  onChange={(e) => handleSliderChange(Number(e.target.value))}
                  className="w-36 accent-primary sm:w-48"
                />
                <span className="w-9 font-mono text-[11px] text-muted-foreground">
                  {Math.round(open * 100)}%
                </span>
              </label>
            </div>
          </>
        ) : (
          <div className="flex items-center justify-center text-xs text-muted-foreground">
            Drag to rotate card · export a 3D turntable GIF from Export
          </div>
        )}
      </div>
    </div>
  );
}

export function Preview3D() {
  const fold = useEditorStore((s) => s.fold);
  const pages = useEditorStore((s) => s.pages);
  const activePageId = useEditorStore((s) => s.activePageId);
  const widthMm = useEditorStore((s) => s.widthMm);
  const heightMm = useEditorStore((s) => s.heightMm);

  return (
    <FoldingCardPreview3D
      fold={fold}
      pages={pages}
      activePageId={activePageId}
      widthMm={widthMm}
      heightMm={heightMm}
    />
  );
}
