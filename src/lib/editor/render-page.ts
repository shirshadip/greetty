"use client";

// Adapted from greetty-phase3.zip (lib/render.js) to render Greetty's full
// PageContent schema (gradients, all 6 shapes, text, and async images) off-screen
// for Three.js 3D preview textures and browser-side PNG/PDF exports.

import Konva from "konva";
import {
  buildHeartPoints,
  getCardCanvasSize,
  gradientPointsForAngle,
} from "@/lib/editor/geometry";
import type { PageContent } from "@/types/editor";

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function renderPageToDataUrl(
  content: PageContent,
  widthMm: number,
  heightMm: number,
  pixelRatio = 2,
): Promise<string> {
  const { width, height } = getCardCanvasSize(widthMm, heightMm);
  const container = document.createElement("div");
  const stage = new Konva.Stage({ container, width, height });
  const layer = new Konva.Layer();
  stage.add(layer);

  const grad = content.backgroundGradient;
  if (grad) {
    const pts = gradientPointsForAngle(width, height, grad.angle);
    layer.add(
      new Konva.Rect({
        width,
        height,
        fillLinearGradientStartPoint: pts.start,
        fillLinearGradientEndPoint: pts.end,
        fillLinearGradientColorStops: [0, grad.from, 1, grad.to],
      }),
    );
  } else {
    layer.add(
      new Konva.Rect({
        width,
        height,
        fill: content.background || "#FFFFFF",
      }),
    );
  }

  for (const el of content.elements ?? []) {
    if (!el.visible) continue;

    const base = {
      x: el.x,
      y: el.y,
      rotation: el.rotation,
      opacity: el.opacity,
    };

    if (el.type === "text") {
      layer.add(
        new Konva.Text({
          ...base,
          text: el.text,
          width: el.width,
          fontSize: el.fontSize,
          fontFamily: el.fontFamily,
          fontStyle: `${el.fontStyle ?? "normal"} ${el.fontWeight}`,
          fill: el.fill,
          align: el.align,
          lineHeight: el.lineHeight ?? 1.25,
          letterSpacing: el.letterSpacing ?? 0,
        }),
      );
      continue;
    }

    if (el.type === "image") {
      const img = await loadImage(el.src);
      if (img) {
        layer.add(
          new Konva.Image({
            ...base,
            image: img,
            width: el.width,
            height: el.height,
            cornerRadius: el.cornerRadius ?? 0,
          }),
        );
      }
      continue;
    }

    if (el.shape === "circle") {
      layer.add(
        new Konva.Circle({
          ...base,
          x: el.x + el.width / 2,
          y: el.y + el.height / 2,
          radius: Math.min(el.width, el.height) / 2,
          fill: el.fill,
          stroke: el.stroke,
          strokeWidth: el.strokeWidth ?? 0,
        }),
      );
    } else if (el.shape === "star") {
      const outer = Math.min(el.width, el.height) / 2;
      layer.add(
        new Konva.Star({
          ...base,
          x: el.x + el.width / 2,
          y: el.y + el.height / 2,
          numPoints: el.numPoints ?? 5,
          innerRadius: outer * 0.48,
          outerRadius: outer,
          fill: el.fill,
          stroke: el.stroke,
          strokeWidth: el.strokeWidth ?? 0,
        }),
      );
    } else if (el.shape === "polygon") {
      layer.add(
        new Konva.RegularPolygon({
          ...base,
          x: el.x + el.width / 2,
          y: el.y + el.height / 2,
          sides: el.sides ?? 6,
          radius: Math.min(el.width, el.height) / 2,
          fill: el.fill,
          stroke: el.stroke,
          strokeWidth: el.strokeWidth ?? 0,
        }),
      );
    } else if (el.shape === "heart") {
      layer.add(
        new Konva.Line({
          ...base,
          points: buildHeartPoints(el.width, el.height),
          closed: true,
          fill: el.fill,
          stroke: el.stroke,
          strokeWidth: el.strokeWidth ?? 0,
        }),
      );
    } else if (el.shape === "line") {
      layer.add(
        new Konva.Line({
          ...base,
          points: [0, el.height / 2, el.width, el.height / 2],
          stroke: el.stroke ?? el.fill,
          strokeWidth: Math.max(2, el.strokeWidth ?? 4),
          lineCap: "round",
        }),
      );
    } else {
      layer.add(
        new Konva.Rect({
          ...base,
          width: el.width,
          height: el.height,
          fill: el.fill,
          stroke: el.stroke,
          strokeWidth: el.strokeWidth ?? 0,
          cornerRadius: el.cornerRadius ?? 0,
        }),
      );
    }
  }

  layer.draw();
  const dataUrl = stage.toDataURL({ pixelRatio });
  stage.destroy();
  return dataUrl;
}
