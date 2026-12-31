"use client";

// Browser-only PNG & PDF export (never stored on server to preserve free-plan storage).
// PDF layout adapts greetty-phase3.zip (components/Editor.js) with lazy jsPDF loading.

import { renderPageToDataUrl } from "@/lib/editor/render-page";
import type { CardPageRecord } from "@/types/card";

function safeFilename(title: string): string {
  const cleaned = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return cleaned || "greetty-card";
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return res.blob();
}

export async function buildPagePngFile(
  page: CardPageRecord,
  title: string,
  widthMm: number,
  heightMm: number,
): Promise<File> {
  const dataUrl = await renderPageToDataUrl(page.content, widthMm, heightMm, 3);
  const blob = await dataUrlToBlob(dataUrl);
  return new File(
    [blob],
    `${safeFilename(title)}-page-${page.position + 1}.png`,
    { type: "image/png" },
  );
}

export async function downloadPagePng(
  page: CardPageRecord,
  title: string,
  widthMm: number,
  heightMm: number,
): Promise<File> {
  const file = await buildPagePngFile(page, title, widthMm, heightMm);
  triggerDownload(file, file.name);
  return file;
}

export async function buildCardPdfFile(
  pages: CardPageRecord[],
  title: string,
  widthMm: number,
  heightMm: number,
): Promise<File> {
  const { jsPDF } = await import("jspdf");
  const orientation = widthMm > heightMm ? "l" : "p";
  const format: [number, number] = [widthMm, heightMm];

  let doc: InstanceType<typeof jsPDF> | null = null;
  for (const page of pages) {
    const pngUrl = await renderPageToDataUrl(page.content, widthMm, heightMm, 2.5);
    if (!doc) {
      doc = new jsPDF({ unit: "mm", format, orientation });
    } else {
      doc.addPage(format, orientation);
    }
    doc.addImage(pngUrl, "PNG", 0, 0, widthMm, heightMm);
  }

  const blob = (doc ?? new jsPDF({ unit: "mm", format, orientation })).output("blob");
  return new File([blob], `${safeFilename(title)}.pdf`, {
    type: "application/pdf",
  });
}

export async function downloadCardPdf(
  pages: CardPageRecord[],
  title: string,
  widthMm: number,
  heightMm: number,
): Promise<File> {
  const file = await buildCardPdfFile(pages, title, widthMm, heightMm);
  triggerDownload(file, file.name);
  return file;
}

/**
 * Checks navigator.canShare before sharing files; returns "shared", "cancelled",
 * or "unsupported" so the caller can fall back cleanly to download.
 */
export async function sharePreparedFile(
  file: File,
  title: string,
): Promise<"shared" | "cancelled" | "unsupported"> {
  if (
    typeof navigator === "undefined" ||
    !navigator.share ||
    !navigator.canShare ||
    !navigator.canShare({ files: [file] })
  ) {
    return "unsupported";
  }

  try {
    await navigator.share({ title, files: [file] });
    return "shared";
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      return "cancelled";
    }
    return "unsupported";
  }
}
