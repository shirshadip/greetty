"use client";

// Touch handle sizing and snapping concepts adapted from orcanva
// (MIT License, Copyright (c) 2026 OrcDev). See THIRD_PARTY_NOTICES.md.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type Konva from "konva";
import {
  Circle,
  Group,
  Image as KonvaImage,
  Layer,
  Line,
  Rect,
  RegularPolygon,
  Stage,
  Star,
  Text,
  Transformer,
} from "react-konva";
import {
  ArrowDown,
  ArrowUp,
  ClipboardPaste,
  Copy,
  CopyPlus,
  EyeOff,
  Lock,
  Pencil,
  Scissors,
  Trash2,
  Unlock,
} from "lucide-react";
import { toast } from "sonner";
import { useCoarsePointer } from "@/hooks/use-coarse-pointer";
import {
  buildHeartPoints,
  computeSnap,
  getCardCanvasSize,
  getElementBounds,
  gradientPointsForAngle,
} from "@/lib/editor/geometry";
import {
  TOUCH_ANCHOR_SIZE,
  TOUCH_ROTATE_OFFSET,
  widenAnchorHit,
} from "@/lib/editor/touch-handles";
import { useEditorStore } from "@/store/editor-store";
import type { CanvasElement, ImageElement } from "@/types/editor";

const GUIDE_COLOR = "#6d28d9";

function useLoadedImage(
  src: string,
  onReady?: () => void,
): HTMLImageElement | null {
  const [image, setImage] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    let active = true;
    const img = new window.Image();
    if (!src.startsWith("data:") && !src.startsWith("blob:")) {
      img.crossOrigin = "anonymous";
    }
    img.onload = () => {
      if (active) {
        setImage(img);
        onReady?.();
      }
    };
    img.onerror = () => {
      if (active) setImage(null);
    };
    img.src = src;
    return () => {
      active = false;
    };
  }, [src, onReady]);

  return image;
}

function ImageNode({
  el,
  commonProps,
  onReady,
}: {
  el: ImageElement;
  commonProps: Record<string, unknown>;
  onReady?: () => void;
}) {
  const img = useLoadedImage(el.src, onReady);
  if (!img) {
    return (
      <Rect
        {...commonProps}
        width={el.width}
        height={el.height}
        fill="#EDE9FE"
        cornerRadius={el.cornerRadius ?? 8}
      />
    );
  }
  return (
    <KonvaImage
      {...commonProps}
      image={img}
      width={el.width}
      height={el.height}
      cornerRadius={el.cornerRadius ?? 0}
    />
  );
}

interface TouchSnapshot {
  distance: number;
  angle: number;
  midX: number;
  midY: number;
  startZoom: number;
  startPanX: number;
  startPanY: number;
  startRotation: number;
  targetId: string | null;
}

export function CardCanvas({
  onEditText,
}: {
  onEditText?: (elementId: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Konva.Stage>(null);
  const transformerRef = useRef<Konva.Transformer>(null);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressOriginRef = useRef<{ x: number; y: number } | null>(null);
  const gestureRef = useRef<TouchSnapshot | null>(null);

  const [viewport, setViewport] = useState({ width: 390, height: 540 });
  const [contextMenu, setContextMenu] = useState<{
    id: string;
    x: number;
    y: number;
  } | null>(null);
  const [imageLoadTick, setImageLoadTick] = useState(0);
  const handleImageReady = useCallback(() => {
    setImageLoadTick((n) => n + 1);
  }, []);

  const isCoarse = useCoarsePointer();

  const widthMm = useEditorStore((s) => s.widthMm);
  const heightMm = useEditorStore((s) => s.heightMm);
  const pages = useEditorStore((s) => s.pages);
  const activePageId = useEditorStore((s) => s.activePageId);
  const selectedId = useEditorStore((s) => s.selectedId);
  const zoom = useEditorStore((s) => s.zoom);
  const pan = useEditorStore((s) => s.pan);
  const guides = useEditorStore((s) => s.guides);

  const clipboard = useEditorStore((s) => s.clipboard);

  const selectElement = useEditorStore((s) => s.selectElement);
  const updateElement = useEditorStore((s) => s.updateElement);
  const duplicateElement = useEditorStore((s) => s.duplicateElement);
  const copyElement = useEditorStore((s) => s.copyElement);
  const cutElement = useEditorStore((s) => s.cutElement);
  const pasteElement = useEditorStore((s) => s.pasteElement);
  const deleteElement = useEditorStore((s) => s.deleteElement);
  const reorderElement = useEditorStore((s) => s.reorderElement);
  const setZoom = useEditorStore((s) => s.setZoom);
  const setPan = useEditorStore((s) => s.setPan);
  const setGuides = useEditorStore((s) => s.setGuides);
  const pushHistoryCheckpoint = useEditorStore((s) => s.pushHistoryCheckpoint);

  const cardSize = useMemo(
    () => getCardCanvasSize(widthMm, heightMm),
    [widthMm, heightMm],
  );

  const activePage = pages.find((p) => p.id === activePageId);
  const elements = useMemo(
    () => activePage?.content.elements ?? [],
    [activePage],
  );
  const selectedElement = elements.find((el) => el.id === selectedId) ?? null;

  // Measure available canvas container
  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (!rect) return;
      setViewport({
        width: Math.max(200, Math.floor(rect.width)),
        height: Math.max(200, Math.floor(rect.height)),
      });
    });
    ro.observe(node);
    return () => ro.disconnect();
  }, []);

  // Compute fitted base scale so the full card sits nicely with margin
  const fitScale = useMemo(() => {
    const padX = isCoarse ? 24 : 56;
    const padY = isCoarse ? 24 : 56;
    const sx = (viewport.width - padX * 2) / cardSize.width;
    const sy = (viewport.height - padY * 2) / cardSize.height;
    return Math.max(0.25, Math.min(sx, sy, 1.35));
  }, [viewport.width, viewport.height, cardSize.width, cardSize.height, isCoarse]);

  const effectiveScale = fitScale * zoom;
  const originX = (viewport.width - cardSize.width * effectiveScale) / 2 + pan.x;
  const originY = (viewport.height - cardSize.height * effectiveScale) / 2 + pan.y;

  // Attach Konva Transformer to selected unlocked element
  useEffect(() => {
    const tr = transformerRef.current;
    const stage = stageRef.current;
    if (!tr || !stage) return;

    if (!selectedId || selectedElement?.locked || !selectedElement?.visible) {
      tr.nodes([]);
      tr.getLayer()?.batchDraw();
      return;
    }
    const target = stage.findOne(`#${selectedId}`);
    if (target) {
      tr.nodes([target]);
    } else {
      tr.nodes([]);
    }
    tr.getLayer()?.batchDraw();
  }, [
    selectedId,
    selectedElement?.locked,
    selectedElement?.visible,
    selectedElement?.type,
    activePageId,
    elements.length,
    imageLoadTick,
  ]);

  const clearLongPress = useCallback(() => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
    longPressOriginRef.current = null;
  }, []);

  const handleDragStart = useCallback(
    (el: CanvasElement, clientX?: number, clientY?: number) => {
      selectElement(el.id);
      setContextMenu(null);
      pushHistoryCheckpoint();
      if (clientX !== undefined && clientY !== undefined) {
        longPressOriginRef.current = { x: clientX, y: clientY };
      }
    },
    [pushHistoryCheckpoint, selectElement],
  );

  const handleDragMove = useCallback(
    (el: CanvasElement, node: Konva.Node) => {
      if (longPressOriginRef.current) {
        clearLongPress();
      }
      const others = elements
        .filter((o) => o.id !== el.id && o.visible)
        .map(getElementBounds);
      const bounds = getElementBounds(el);
      const snapped = computeSnap(
        { x: node.x(), y: node.y(), width: bounds.width, height: bounds.height },
        cardSize,
        others,
      );
      node.x(snapped.x);
      node.y(snapped.y);
      setGuides(snapped.guides);
    },
    [cardSize, clearLongPress, elements, setGuides],
  );

  const handleDragEnd = useCallback(
    (el: CanvasElement, node: Konva.Node) => {
      setGuides([]);
      clearLongPress();
      updateElement(
        el.id,
        { x: Math.round(node.x()), y: Math.round(node.y()) },
        { recordHistory: false },
      );
    },
    [clearLongPress, setGuides, updateElement],
  );

  const handleTransformEnd = useCallback(
    (el: CanvasElement, node: Konva.Node) => {
      const scaleX = node.scaleX();
      const scaleY = node.scaleY();
      node.scaleX(1);
      node.scaleY(1);

      if (el.type === "text") {
        const nextWidth = Math.max(40, Math.round(el.width * scaleX));
        const nextSize = Math.max(8, Math.min(160, Math.round(el.fontSize * Math.abs(scaleY))));
        updateElement(el.id, {
          x: Math.round(node.x()),
          y: Math.round(node.y()),
          rotation: Math.round(node.rotation()),
          width: nextWidth,
          fontSize: nextSize,
        });
        return;
      }

      updateElement(el.id, {
        x: Math.round(node.x()),
        y: Math.round(node.y()),
        rotation: Math.round(node.rotation()),
        width: Math.max(16, Math.round(el.width * Math.abs(scaleX))),
        height:
          el.type === "shape" && el.shape === "line"
            ? el.height
            : Math.max(16, Math.round(el.height * Math.abs(scaleY))),
      });
    },
    [updateElement],
  );

  // Two-finger pinch-to-zoom + pan + rotate on touch devices
  const handleTouchStart = (e: Konva.KonvaEventObject<TouchEvent>) => {
    const touches = e.evt.touches;
    if (touches.length === 2) {
      clearLongPress();
      const [a, b] = [touches[0], touches[1]];
      const dx = b.clientX - a.clientX;
      const dy = b.clientY - a.clientY;
      gestureRef.current = {
        distance: Math.hypot(dx, dy) || 1,
        angle: Math.atan2(dy, dx),
        midX: (a.clientX + b.clientX) / 2,
        midY: (a.clientY + b.clientY) / 2,
        startZoom: zoom,
        startPanX: pan.x,
        startPanY: pan.y,
        startRotation: selectedElement?.rotation ?? 0,
        targetId:
          selectedElement && !selectedElement.locked ? selectedElement.id : null,
      };
      if (gestureRef.current.targetId) {
        pushHistoryCheckpoint();
      }
      return;
    }

    if (touches.length === 1 && selectedId) {
      const t = touches[0];
      longPressOriginRef.current = { x: t.clientX, y: t.clientY };
      longPressTimerRef.current = setTimeout(() => {
        const rect = containerRef.current?.getBoundingClientRect();
        if (!rect) return;
        setContextMenu({
          id: selectedId,
          x: Math.max(16, Math.min(rect.width - 210, t.clientX - rect.left)),
          y: Math.max(16, Math.min(rect.height - 230, t.clientY - rect.top)),
        });
      }, 500);
    }
  };

  const handleTouchMove = (e: Konva.KonvaEventObject<TouchEvent>) => {
    const touches = e.evt.touches;
    if (touches.length === 2 && gestureRef.current) {
      e.evt.preventDefault();
      clearLongPress();
      const [a, b] = [touches[0], touches[1]];
      const dx = b.clientX - a.clientX;
      const dy = b.clientY - a.clientY;
      const dist = Math.hypot(dx, dy) || 1;
      const angle = Math.atan2(dy, dx);
      const midX = (a.clientX + b.clientX) / 2;
      const midY = (a.clientY + b.clientY) / 2;

      const g = gestureRef.current;
      const angleDegDelta = ((angle - g.angle) * 180) / Math.PI;
      const zoomFactor = dist / g.distance;

      // Rotate selected element when fingers twist significantly, otherwise pinch-zoom canvas
      if (g.targetId && Math.abs(angleDegDelta) > 6) {
        updateElement(
          g.targetId,
          { rotation: Math.round(g.startRotation + angleDegDelta) },
          { recordHistory: false },
        );
      } else {
        setZoom(g.startZoom * zoomFactor);
        setPan({
          x: g.startPanX + (midX - g.midX),
          y: g.startPanY + (midY - g.midY),
        });
      }
      return;
    }

    if (touches.length === 1 && longPressOriginRef.current) {
      const t = touches[0];
      const moved = Math.hypot(
        t.clientX - longPressOriginRef.current.x,
        t.clientY - longPressOriginRef.current.y,
      );
      if (moved > 8) clearLongPress();
    }
  };

  const handleTouchEnd = () => {
    clearLongPress();
    gestureRef.current = null;
  };

  // Mouse wheel pinch/zoom on desktop
  const handleWheel = (e: Konva.KonvaEventObject<WheelEvent>) => {
    if (e.evt.ctrlKey || e.evt.metaKey) {
      e.evt.preventDefault();
      const factor = e.evt.deltaY > 0 ? 0.92 : 1.08;
      setZoom(zoom * factor);
    } else {
      setPan({ x: pan.x - e.evt.deltaX, y: pan.y - e.evt.deltaY });
    }
  };

  const bgGradient = activePage?.content.backgroundGradient;
  const gradPts = bgGradient
    ? gradientPointsForAngle(cardSize.width, cardSize.height, bgGradient.angle)
    : null;

  const menuTarget = contextMenu
    ? elements.find((el) => el.id === contextMenu.id)
    : null;

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden touch-none select-none craft-grid"
    >
      <Stage
        ref={stageRef}
        width={viewport.width}
        height={viewport.height}
        onMouseDown={(e) => {
          if (e.target === e.target.getStage() || e.target.name() === "card-bg") {
            selectElement(null);
            setContextMenu(null);
          }
        }}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onWheel={handleWheel}
      >
        <Layer>
          <Group x={originX} y={originY} scaleX={effectiveScale} scaleY={effectiveScale}>
            {/* Card paper surface */}
            <Rect
              name="card-bg"
              width={cardSize.width}
              height={cardSize.height}
              fill={bgGradient ? undefined : (activePage?.content.background ?? "#FFFFFF")}
              fillLinearGradientStartPoint={gradPts?.start}
              fillLinearGradientEndPoint={gradPts?.end}
              fillLinearGradientColorStops={
                bgGradient ? [0, bgGradient.from, 1, bgGradient.to] : undefined
              }
              cornerRadius={6}
              shadowColor="rgba(28, 25, 23, 0.22)"
              shadowBlur={32}
              shadowOffsetY={14}
              onClick={() => {
                selectElement(null);
                setContextMenu(null);
              }}
              onTap={() => {
                selectElement(null);
                setContextMenu(null);
              }}
            />

            {/* Clipped panel content */}
            <Group
              clipX={0}
              clipY={0}
              clipWidth={cardSize.width}
              clipHeight={cardSize.height}
            >
              {elements
                .filter((el) => el.visible)
                .map((el) => {
                  const commonProps = {
                    id: el.id,
                    x: el.x,
                    y: el.y,
                    rotation: el.rotation,
                    opacity: el.opacity,
                    draggable: !el.locked,
                    onClick: () => {
                      selectElement(el.id);
                      setContextMenu(null);
                    },
                    onTap: () => {
                      selectElement(el.id);
                      setContextMenu(null);
                    },
                    onDragStart: (ev: Konva.KonvaEventObject<DragEvent>) =>
                      handleDragStart(
                        el,
                        ev.evt instanceof TouchEvent ? ev.evt.touches[0]?.clientX : undefined,
                        ev.evt instanceof TouchEvent ? ev.evt.touches[0]?.clientY : undefined,
                      ),
                    onDragMove: (ev: Konva.KonvaEventObject<DragEvent>) =>
                      handleDragMove(el, ev.target),
                    onDragEnd: (ev: Konva.KonvaEventObject<DragEvent>) =>
                      handleDragEnd(el, ev.target),
                    onTransformEnd: (ev: Konva.KonvaEventObject<Event>) =>
                      handleTransformEnd(el, ev.target),
                    onContextMenu: (ev: Konva.KonvaEventObject<PointerEvent>) => {
                      ev.evt.preventDefault();
                      const rect = containerRef.current?.getBoundingClientRect();
                      if (!rect) return;
                      selectElement(el.id);
                      setContextMenu({
                        id: el.id,
                        x: Math.max(12, Math.min(rect.width - 210, ev.evt.clientX - rect.left)),
                        y: Math.max(12, Math.min(rect.height - 230, ev.evt.clientY - rect.top)),
                      });
                    },
                  };

                  if (el.type === "text") {
                    return (
                      <Text
                        key={el.id}
                        {...commonProps}
                        text={el.text}
                        width={el.width}
                        fontSize={el.fontSize}
                        fontFamily={el.fontFamily}
                        fontStyle={`${el.fontStyle ?? "normal"} ${el.fontWeight}`}
                        fill={el.fill}
                        align={el.align}
                        lineHeight={el.lineHeight ?? 1.25}
                        letterSpacing={el.letterSpacing ?? 0}
                        onDblClick={() => {
                          if (!el.locked) onEditText?.(el.id);
                        }}
                        onDblTap={() => {
                          if (!el.locked) {
                            selectElement(el.id);
                            onEditText?.(el.id);
                          }
                        }}
                      />
                    );
                  }

                  if (el.type === "image") {
                    return (
                      <ImageNode
                        key={el.id}
                        el={el}
                        commonProps={commonProps}
                        onReady={handleImageReady}
                      />
                    );
                  }

                  if (el.shape === "circle") {
                    return (
                      <Circle
                        key={el.id}
                        {...commonProps}
                        x={el.x + el.width / 2}
                        y={el.y + el.height / 2}
                        radius={Math.min(el.width, el.height) / 2}
                        fill={el.fill}
                        stroke={el.stroke}
                        strokeWidth={el.strokeWidth ?? 0}
                        onDragEnd={(ev) => {
                          setGuides([]);
                          clearLongPress();
                          updateElement(
                            el.id,
                            {
                              x: Math.round(ev.target.x() - el.width / 2),
                              y: Math.round(ev.target.y() - el.height / 2),
                            },
                            { recordHistory: false },
                          );
                        }}
                      />
                    );
                  }

                  if (el.shape === "star") {
                    const outer = Math.min(el.width, el.height) / 2;
                    return (
                      <Star
                        key={el.id}
                        {...commonProps}
                        x={el.x + el.width / 2}
                        y={el.y + el.height / 2}
                        numPoints={el.numPoints ?? 5}
                        innerRadius={outer * 0.48}
                        outerRadius={outer}
                        fill={el.fill}
                        stroke={el.stroke}
                        strokeWidth={el.strokeWidth ?? 0}
                        onDragEnd={(ev) => {
                          setGuides([]);
                          clearLongPress();
                          updateElement(
                            el.id,
                            {
                              x: Math.round(ev.target.x() - el.width / 2),
                              y: Math.round(ev.target.y() - el.height / 2),
                            },
                            { recordHistory: false },
                          );
                        }}
                      />
                    );
                  }

                  if (el.shape === "polygon") {
                    return (
                      <RegularPolygon
                        key={el.id}
                        {...commonProps}
                        x={el.x + el.width / 2}
                        y={el.y + el.height / 2}
                        sides={el.sides ?? 6}
                        radius={Math.min(el.width, el.height) / 2}
                        fill={el.fill}
                        stroke={el.stroke}
                        strokeWidth={el.strokeWidth ?? 0}
                        onDragEnd={(ev) => {
                          setGuides([]);
                          clearLongPress();
                          updateElement(
                            el.id,
                            {
                              x: Math.round(ev.target.x() - el.width / 2),
                              y: Math.round(ev.target.y() - el.height / 2),
                            },
                            { recordHistory: false },
                          );
                        }}
                      />
                    );
                  }

                  if (el.shape === "heart") {
                    return (
                      <Line
                        key={el.id}
                        {...commonProps}
                        points={buildHeartPoints(el.width, el.height)}
                        closed
                        fill={el.fill}
                        stroke={el.stroke}
                        strokeWidth={el.strokeWidth ?? 0}
                      />
                    );
                  }

                  if (el.shape === "line") {
                    return (
                      <Line
                        key={el.id}
                        {...commonProps}
                        points={[0, el.height / 2, el.width, el.height / 2]}
                        stroke={el.stroke ?? el.fill}
                        strokeWidth={Math.max(2, el.strokeWidth ?? 4)}
                        hitStrokeWidth={20}
                        lineCap="round"
                      />
                    );
                  }

                  return (
                    <Rect
                      key={el.id}
                      {...commonProps}
                      width={el.width}
                      height={el.height}
                      fill={el.fill}
                      stroke={el.stroke}
                      strokeWidth={el.strokeWidth ?? 0}
                      cornerRadius={el.cornerRadius ?? 0}
                    />
                  );
                })}
            </Group>
          </Group>

          {/* Screen-pixel snapping guides (adapted from orcanva) */}
          {guides.map((guide, i) => {
            const at =
              (guide.axis === "x" ? originX : originY) + guide.at * effectiveScale;
            const across = guide.axis === "x" ? originY : originX;
            const from = across + guide.from * effectiveScale;
            const to = across + guide.to * effectiveScale;
            return (
              <Line
                key={`${guide.axis}-${guide.at}-${i}`}
                points={guide.axis === "x" ? [at, from, at, to] : [from, at, to, at]}
                stroke={GUIDE_COLOR}
                strokeWidth={1}
                listening={false}
              />
            );
          })}

          <Transformer
            ref={transformerRef}
            keepRatio={selectedElement?.type === "image"}
            borderStroke={GUIDE_COLOR}
            borderStrokeWidth={1.5}
            anchorStroke={GUIDE_COLOR}
            anchorFill="#FFFFFF"
            anchorCornerRadius={isCoarse ? 9 : 2}
            anchorSize={isCoarse ? TOUCH_ANCHOR_SIZE : 9}
            rotateAnchorOffset={isCoarse ? TOUCH_ROTATE_OFFSET : 22}
            anchorStyleFunc={isCoarse ? widenAnchorHit : undefined}
            rotationSnaps={[0, 45, 90, 135, 180, 225, 270, 315]}
            boundBoxFunc={(oldBox, newBox) =>
              Math.abs(newBox.width) < 12 || Math.abs(newBox.height) < 12
                ? oldBox
                : newBox
            }
          />
        </Layer>
      </Stage>

      {/* Long-press / right-click context menu */}
      {contextMenu && menuTarget && (
        <div
          role="menu"
          className="absolute z-40 w-48 rounded-2xl border border-border bg-popover p-1.5 paper-shadow-lg"
          style={{ left: contextMenu.x, top: contextMenu.y }}
        >
          {menuTarget.type === "text" && onEditText && (
            <button
              type="button"
              className="flex min-h-10 w-full items-center gap-2.5 rounded-xl px-3 text-sm font-medium hover:bg-secondary cursor-pointer"
              onClick={() => {
                onEditText(menuTarget.id);
                setContextMenu(null);
              }}
            >
              <Pencil className="size-4" /> Edit text
            </button>
          )}
          <button
            type="button"
            className="flex min-h-10 w-full items-center gap-2.5 rounded-xl px-3 text-sm hover:bg-secondary cursor-pointer"
            onClick={() => {
              if (cutElement(menuTarget.id)) toast.success("Cut — tap Paste");
              setContextMenu(null);
            }}
          >
            <Scissors className="size-4" /> Cut
          </button>
          <button
            type="button"
            className="flex min-h-10 w-full items-center gap-2.5 rounded-xl px-3 text-sm hover:bg-secondary cursor-pointer"
            onClick={() => {
              if (copyElement(menuTarget.id)) toast.success("Copied");
              setContextMenu(null);
            }}
          >
            <Copy className="size-4" /> Copy
          </button>
          {clipboard && (
            <button
              type="button"
              className="flex min-h-10 w-full items-center gap-2.5 rounded-xl px-3 text-sm hover:bg-secondary cursor-pointer"
              onClick={() => {
                if (pasteElement()) toast.success("Pasted");
                setContextMenu(null);
              }}
            >
              <ClipboardPaste className="size-4" /> Paste
            </button>
          )}
          <button
            type="button"
            className="flex min-h-10 w-full items-center gap-2.5 rounded-xl px-3 text-sm hover:bg-secondary cursor-pointer"
            onClick={() => {
              duplicateElement(menuTarget.id);
              setContextMenu(null);
            }}
          >
            <CopyPlus className="size-4" /> Duplicate
          </button>
          <button
            type="button"
            className="flex min-h-10 w-full items-center gap-2.5 rounded-xl px-3 text-sm hover:bg-secondary cursor-pointer"
            onClick={() => {
              reorderElement(menuTarget.id, "up");
              setContextMenu(null);
            }}
          >
            <ArrowUp className="size-4" /> Bring forward
          </button>
          <button
            type="button"
            className="flex min-h-10 w-full items-center gap-2.5 rounded-xl px-3 text-sm hover:bg-secondary cursor-pointer"
            onClick={() => {
              reorderElement(menuTarget.id, "down");
              setContextMenu(null);
            }}
          >
            <ArrowDown className="size-4" /> Send backward
          </button>
          <button
            type="button"
            className="flex min-h-10 w-full items-center gap-2.5 rounded-xl px-3 text-sm hover:bg-secondary cursor-pointer"
            onClick={() => {
              updateElement(menuTarget.id, { locked: !menuTarget.locked });
              setContextMenu(null);
            }}
          >
            {menuTarget.locked ? <Unlock className="size-4" /> : <Lock className="size-4" />}
            {menuTarget.locked ? "Unlock" : "Lock"}
          </button>
          <button
            type="button"
            className="flex min-h-10 w-full items-center gap-2.5 rounded-xl px-3 text-sm hover:bg-secondary cursor-pointer"
            onClick={() => {
              updateElement(menuTarget.id, { visible: false });
              setContextMenu(null);
            }}
          >
            <EyeOff className="size-4" /> Hide
          </button>
          <button
            type="button"
            className="flex min-h-10 w-full items-center gap-2.5 rounded-xl px-3 text-sm text-destructive hover:bg-destructive/10 cursor-pointer"
            onClick={() => {
              deleteElement(menuTarget.id);
              setContextMenu(null);
            }}
          >
            <Trash2 className="size-4" /> Delete
          </button>
        </div>
      )}
    </div>
  );
}
