"use client";

import { useState } from "react";
import {
  buildHeartPoints,
  getCardCanvasSize,
  gradientPointsForAngle,
} from "@/lib/editor/geometry";
import { cn } from "@/lib/utils";
import type { CanvasElement, PageContent } from "@/types/editor";

function starPathPoints(
  cx: number,
  cy: number,
  numPoints: number,
  outerRadius: number,
  innerRadius: number,
): string {
  const pts: string[] = [];
  const total = numPoints * 2;
  for (let i = 0; i < total; i++) {
    const r = i % 2 === 0 ? outerRadius : innerRadius;
    const angle = (Math.PI * i) / numPoints - Math.PI / 2;
    pts.push(`${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`);
  }
  return pts.join(" ");
}

function polygonPathPoints(cx: number, cy: number, sides: number, radius: number): string {
  const pts: string[] = [];
  for (let i = 0; i < sides; i++) {
    const angle = (Math.PI * 2 * i) / sides - Math.PI / 2;
    pts.push(`${(cx + radius * Math.cos(angle)).toFixed(1)},${(cy + radius * Math.sin(angle)).toFixed(1)}`);
  }
  return pts.join(" ");
}

function renderElementSvg(el: CanvasElement, key: string) {
  if (!el.visible) return null;

  if (el.type === "text") {
    const lines = el.text.split("\n");
    const lineHeightPx = el.fontSize * (el.lineHeight ?? 1.22);
    const anchor =
      el.align === "center" ? "middle" : el.align === "right" ? "end" : "start";
    const textX =
      el.align === "center"
        ? el.x + el.width / 2
        : el.align === "right"
          ? el.x + el.width
          : el.x;
    const transform = el.rotation
      ? `rotate(${el.rotation} ${el.x} ${el.y})`
      : undefined;

    return (
      <text
        key={key}
        x={textX}
        y={el.y + el.fontSize * 0.88}
        textAnchor={anchor}
        fill={el.fill}
        opacity={el.opacity}
        fontSize={el.fontSize}
        fontFamily={el.fontFamily}
        fontWeight={el.fontWeight}
        fontStyle={el.fontStyle ?? "normal"}
        letterSpacing={el.letterSpacing ?? 0}
        transform={transform}
      >
        {lines.map((line, i) => (
          <tspan key={i} x={textX} dy={i === 0 ? 0 : lineHeightPx}>
            {line || " "}
          </tspan>
        ))}
      </text>
    );
  }

  if (el.type === "image") {
    const transform = el.rotation
      ? `rotate(${el.rotation} ${el.x} ${el.y})`
      : undefined;
    const radius = el.cornerRadius ?? 0;
    const clipId = `clip-${key.replace(/[^a-zA-Z0-9_-]/g, "")}`;
    if (radius > 0) {
      return (
        <g key={key} transform={transform} opacity={el.opacity}>
          <defs>
            <clipPath id={clipId}>
              <rect
                x={el.x}
                y={el.y}
                width={el.width}
                height={el.height}
                rx={radius}
                ry={radius}
              />
            </clipPath>
          </defs>
          <image
            href={el.src}
            x={el.x}
            y={el.y}
            width={el.width}
            height={el.height}
            clipPath={`url(#${clipId})`}
            preserveAspectRatio="xMidYMid slice"
          />
        </g>
      );
    }
    return (
      <image
        key={key}
        href={el.src}
        x={el.x}
        y={el.y}
        width={el.width}
        height={el.height}
        opacity={el.opacity}
        preserveAspectRatio="xMidYMid slice"
        transform={transform}
      />
    );
  }

  const cx = el.x + el.width / 2;
  const cy = el.y + el.height / 2;
  const transform = el.rotation
    ? `rotate(${el.rotation} ${el.x} ${el.y})`
    : undefined;

  if (el.shape === "circle") {
    return (
      <circle
        key={key}
        cx={cx}
        cy={cy}
        r={Math.min(el.width, el.height) / 2}
        fill={el.fill}
        stroke={el.stroke}
        strokeWidth={el.strokeWidth ?? 0}
        opacity={el.opacity}
      />
    );
  }

  if (el.shape === "star") {
    const outer = Math.min(el.width, el.height) / 2;
    return (
      <polygon
        key={key}
        points={starPathPoints(cx, cy, el.numPoints ?? 5, outer, outer * 0.48)}
        fill={el.fill}
        stroke={el.stroke}
        strokeWidth={el.strokeWidth ?? 0}
        opacity={el.opacity}
        transform={el.rotation ? `rotate(${el.rotation} ${cx} ${cy})` : undefined}
      />
    );
  }

  if (el.shape === "polygon") {
    return (
      <polygon
        key={key}
        points={polygonPathPoints(cx, cy, el.sides ?? 6, Math.min(el.width, el.height) / 2)}
        fill={el.fill}
        stroke={el.stroke}
        strokeWidth={el.strokeWidth ?? 0}
        opacity={el.opacity}
        transform={el.rotation ? `rotate(${el.rotation} ${cx} ${cy})` : undefined}
      />
    );
  }

  if (el.shape === "heart") {
    const pts = buildHeartPoints(el.width, el.height);
    const pairs: string[] = [];
    for (let i = 0; i < pts.length; i += 2) {
      pairs.push(`${(el.x + pts[i]).toFixed(1)},${(el.y + pts[i + 1]).toFixed(1)}`);
    }
    return (
      <polygon
        key={key}
        points={pairs.join(" ")}
        fill={el.fill}
        stroke={el.stroke}
        strokeWidth={el.strokeWidth ?? 0}
        opacity={el.opacity}
        transform={transform}
      />
    );
  }

  if (el.shape === "line") {
    return (
      <line
        key={key}
        x1={el.x}
        y1={el.y + el.height / 2}
        x2={el.x + el.width}
        y2={el.y + el.height / 2}
        stroke={el.stroke ?? el.fill}
        strokeWidth={Math.max(2, el.strokeWidth ?? 3)}
        strokeLinecap="round"
        opacity={el.opacity}
        transform={transform}
      />
    );
  }

  return (
    <rect
      key={key}
      x={el.x}
      y={el.y}
      width={el.width}
      height={el.height}
      rx={el.cornerRadius ?? 0}
      ry={el.cornerRadius ?? 0}
      fill={el.fill}
      stroke={el.stroke}
      strokeWidth={el.strokeWidth ?? 0}
      opacity={el.opacity}
      transform={transform}
    />
  );
}

/**
 * Lightweight vector preview rendering Greetty's real PageContent document directly
 * as crisp SVG (zero WebGL/Konva overhead in large galleries; exact aspect ratio).
 */
export function TemplateCanvasPreview({
  content,
  widthMm,
  heightMm,
  thumbnailUrl,
  alt,
  className,
}: {
  content: PageContent | null;
  widthMm: number;
  heightMm: number;
  thumbnailUrl?: string | null;
  alt: string;
  className?: string;
}) {
  const [thumbFailed, setThumbFailed] = useState(false);

  if (thumbnailUrl && !thumbFailed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={thumbnailUrl}
        alt={alt}
        loading="lazy"
        onError={() => setThumbFailed(true)}
        className={cn("h-full w-full object-contain", className)}
      />
    );
  }

  const { width, height } = getCardCanvasSize(widthMm, heightMm);
  const grad = content?.backgroundGradient;
  const gradId = `tg-${width}-${height}-${(content?.background ?? "w").replace(/[^a-z0-9]/gi, "")}-${grad?.from.replace(/[^a-z0-9]/gi, "") ?? "n"}`;
  const gradPts = grad ? gradientPointsForAngle(width, height, grad.angle) : null;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={alt}
      className={cn("h-full w-full", className)}
      style={{ display: "block" }}
    >
      {grad && gradPts && (
        <defs>
          <linearGradient
            id={gradId}
            gradientUnits="userSpaceOnUse"
            x1={gradPts.start.x}
            y1={gradPts.start.y}
            x2={gradPts.end.x}
            y2={gradPts.end.y}
          >
            <stop offset="0%" stopColor={grad.from} />
            <stop offset="100%" stopColor={grad.to} />
          </linearGradient>
        </defs>
      )}
      <rect
        x={0}
        y={0}
        width={width}
        height={height}
        fill={grad ? `url(#${gradId})` : (content?.background ?? "#FFFFFF")}
      />
      {(content?.elements ?? []).map((el, index) =>
        renderElementSvg(el, `${el.id}-${index}`),
      )}
    </svg>
  );
}
