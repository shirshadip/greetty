"use client";

// Adapted from greetty-phase3.zip (components/Preview3D.js) for Greetty's
// TypeScript schema, dynamic DB pages, editor store, and template preview page.

import { Suspense, useEffect, useMemo, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { SRGBColorSpace, Texture, TextureLoader } from "three";
import { FOLD_GEOMETRIES } from "@/lib/editor/folds";
import { renderPageToDataUrl } from "@/lib/editor/render-page";
import { useEditorStore } from "@/store/editor-store";
import type { FoldType, PageRole } from "@/types/card";
import type { PageContent } from "@/types/editor";

export interface Preview3DPageInput {
  id: string;
  position: number;
  role: PageRole;
  content: PageContent;
}

function FoldingCardMesh({
  fold,
  textures,
  aspectHeight,
  open,
}: {
  fold: FoldType;
  textures: Array<Texture | null>;
  aspectHeight: number;
  open: number;
}) {
  const { panels, center } = FOLD_GEOMETRIES[fold];
  const closed = (1 - open) * Math.PI;

  const renderFaces = (index: number) => {
    const w = panels[index].w;
    const outTex = fold === "single" ? null : (textures[index * 2] ?? null);
    const inTex =
      fold === "single" ? (textures[0] ?? null) : (textures[index * 2 + 1] ?? null);

    return (
      <>
        <mesh position-z={0.002}>
          <planeGeometry args={[w, aspectHeight]} />
          <meshBasicMaterial
            key={inTex ? `in-${index}` : `in-plain-${index}`}
            map={inTex ?? undefined}
            color={inTex ? "#ffffff" : "#faf8f5"}
            toneMapped={false}
          />
        </mesh>
        <mesh position-z={-0.002} rotation-y={Math.PI}>
          <planeGeometry args={[w, aspectHeight]} />
          <meshBasicMaterial
            key={outTex ? `out-${index}` : `out-plain-${index}`}
            map={outTex ?? undefined}
            color={outTex ? "#ffffff" : "#f4efe8"}
            toneMapped={false}
          />
        </mesh>
      </>
    );
  };

  const renderWing = (index: number, dir: -1 | 1): React.ReactNode => {
    if (index < 0 || index >= panels.length) return null;
    const step = Math.abs(index - center);
    const parentW = panels[index - dir].w;
    const zig = fold === "accordion" && step % 2 === 0 ? -1 : 1;
    const zOffset =
      fold === "accordion"
        ? step % 2
          ? 0.014
          : -0.014
        : dir < 0
          ? 0.02
          : 0.01;

    return (
      <group
        position={[dir * (parentW / 2), 0, zOffset]}
        rotation-y={-dir * zig * closed}
      >
        <group position-x={dir * (panels[index].w / 2)}>
          {renderFaces(index)}
          {renderWing(index + dir, dir)}
        </group>
      </group>
    );
  };

  const shiftX = fold === "accordion" ? -1.5 * open : 0;

  return (
    <group position-x={shiftX}>
      {renderFaces(center)}
      {renderWing(center - 1, -1)}
      {renderWing(center + 1, 1)}
    </group>
  );
}

function createTexturesFromPages(
  fold: FoldType,
  pages: Preview3DPageInput[],
  activePageId: string,
  widthMm: number,
  heightMm: number,
): Promise<Array<Texture | null>> {
  const loader = new TextureLoader();
  const active = pages.find((p) => p.id === activePageId) ?? pages[0];
  const { panels } = FOLD_GEOMETRIES[fold];
  const list: Array<Preview3DPageInput | null> =
    fold === "single"
      ? [active ?? null]
      : Array.from({ length: panels.length * 2 }, (_, i) => pages[i] ?? null);

  return Promise.all(
    list.map(async (page) => {
      if (!page) return null;
      const dataUrl = await renderPageToDataUrl(page.content, widthMm, heightMm, 1.5);
      const texture = await loader.loadAsync(dataUrl);
      texture.colorSpace = SRGBColorSpace;
      texture.needsUpdate = true;
      return texture;
    }),
  );
}

/**
 * Reusable 3D folding preview used by both the editor and /templates/[templateId].
 */
export function FoldingCardPreview3D({
  fold,
  pages,
  activePageId,
  widthMm,
  heightMm,
}: {
  fold: FoldType;
  pages: Preview3DPageInput[];
  activePageId: string;
  widthMm: number;
  heightMm: number;
}) {
  const [open, setOpen] = useState(fold === "single" ? 1 : 0.72);
  const [textures, setTextures] = useState<Array<Texture | null>>([]);
  const [loading, setLoading] = useState(true);

  const aspectHeight = useMemo(
    () => Math.max(0.5, Math.min(2.2, heightMm / Math.max(1, widthMm))),
    [heightMm, widthMm],
  );

  useEffect(() => {
    let cancelled = false;
    let allocated: Array<Texture | null> = [];

    createTexturesFromPages(fold, pages, activePageId, widthMm, heightMm)
      .then((loaded) => {
        allocated = loaded;
        if (cancelled) {
          loaded.forEach((t) => t?.dispose());
          return;
        }
        setTextures(loaded);
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      allocated.forEach((t) => t?.dispose());
    };
  }, [activePageId, fold, heightMm, pages, widthMm]);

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
            <FoldingCardMesh
              fold={fold}
              textures={textures}
              aspectHeight={aspectHeight}
              open={open}
            />
          </Suspense>
          <OrbitControls
            enablePan={false}
            minDistance={1.8}
            maxDistance={9}
          />
        </Canvas>
      </div>

      <div className="flex shrink-0 items-center justify-center gap-3 border-t border-border bg-card/95 px-4 py-3 backdrop-blur-xs">
        <span className="text-xs text-muted-foreground">
          {fold === "single"
            ? "Drag to rotate card"
            : "Drag to rotate · slide to fold"}
        </span>
        {fold !== "single" && (
          <label className="flex items-center gap-2.5 text-xs font-medium text-foreground">
            <span>Open</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={open}
              onChange={(e) => setOpen(Number(e.target.value))}
              className="w-32 accent-primary sm:w-44"
            />
            <span className="w-9 font-mono text-[11px] text-muted-foreground">
              {Math.round(open * 100)}%
            </span>
          </label>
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
