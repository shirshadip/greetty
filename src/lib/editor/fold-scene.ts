// Pure Three.js folding card rig shared between the interactive React Three Fiber
// 3D preview and the off-screen animated GIF exporter.

import {
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
} from "three";
import {
  FOLD_GEOMETRIES,
  mapPagesToPanelSlots,
  type PanelPageLike,
} from "@/lib/editor/folds";
import { cropDataUrlHalf, renderPageToDataUrl } from "@/lib/editor/render-page";
import type { FoldType } from "@/types/card";
import type { PageContent } from "@/types/editor";

export interface PanelRenderPage extends PanelPageLike {
  content: PageContent;
}

export interface PanelTexturePair {
  out: Texture | null;
  in: Texture | null;
}

export interface WingPivot {
  group: Group;
  dir: -1 | 1;
  zig: 1 | -1;
}

export interface FoldingCardRig {
  root: Group;
  wings: WingPivot[];
  geometries: PlaneGeometry[];
  materials: MeshBasicMaterial[];
  /** Exposed for single-card multi-page flip animations. */
  centerInMaterial: MeshBasicMaterial;
  centerOutMaterial: MeshBasicMaterial;
}

/**
 * Renders every mapped panel face once and caches cropped gatefold cover halves.
 */
export async function loadFoldPanelTextures(
  fold: FoldType,
  pages: readonly PanelRenderPage[],
  widthMm: number,
  heightMm: number,
  pixelRatio = 1.5,
  signal?: AbortSignal,
): Promise<PanelTexturePair[]> {
  const loader = new TextureLoader();
  const slots = mapPagesToPanelSlots(fold, pages);
  const renderedDataUrls = new Map<string, string>();
  const pairs: PanelTexturePair[] = [];

  const checkAborted = () => {
    if (signal?.aborted) {
      throw new DOMException("Render cancelled", "AbortError");
    }
  };

  const renderCached = async (page: PanelRenderPage): Promise<string> => {
    const existing = renderedDataUrls.get(page.id);
    if (existing) return existing;
    const url = await renderPageToDataUrl(
      page.content,
      widthMm,
      heightMm,
      pixelRatio,
    );
    renderedDataUrls.set(page.id, url);
    return url;
  };

  const toTexture = async (dataUrl: string): Promise<Texture> => {
    const texture = await loader.loadAsync(dataUrl);
    texture.colorSpace = SRGBColorSpace;
    texture.needsUpdate = true;
    return texture;
  };

  for (const slot of slots) {
    checkAborted();
    let outTex: Texture | null = null;
    if (slot.out) {
      let dataUrl = await renderCached(slot.out);
      if (slot.outCrop) {
        dataUrl = await cropDataUrlHalf(dataUrl, slot.outCrop);
      }
      outTex = await toTexture(dataUrl);
    }

    checkAborted();
    let inTex: Texture | null = null;
    if (slot.in) {
      const dataUrl = await renderCached(slot.in);
      inTex = await toTexture(dataUrl);
    }

    pairs.push({ out: outTex, in: inTex });
  }

  return pairs;
}

export function disposePanelTexturePairs(pairs: readonly PanelTexturePair[]): void {
  for (const pair of pairs) {
    pair.out?.dispose();
    pair.in?.dispose();
  }
}

export function buildFoldingCardRig(
  fold: FoldType,
  panelTextures: readonly PanelTexturePair[],
  aspectHeight: number,
): FoldingCardRig {
  const { panels, center } = FOLD_GEOMETRIES[fold];
  const root = new Group();
  const wings: WingPivot[] = [];
  const geometries: PlaneGeometry[] = [];
  const materials: MeshBasicMaterial[] = [];

  let centerInMaterial: MeshBasicMaterial | null = null;
  let centerOutMaterial: MeshBasicMaterial | null = null;

  const attachPanelFaces = (parent: Group, index: number) => {
    const w = panels[index].w;
    const pair = panelTextures[index];
    const inTex = pair?.in ?? null;
    const outTex = pair?.out ?? null;

    const geom = new PlaneGeometry(w, aspectHeight);
    geometries.push(geom);

    const inMat = new MeshBasicMaterial({
      map: inTex ?? undefined,
      color: inTex ? "#ffffff" : "#faf8f5",
      toneMapped: false,
    });
    const outMat = new MeshBasicMaterial({
      map: outTex ?? undefined,
      color: outTex ? "#ffffff" : "#f4efe8",
      toneMapped: false,
    });
    materials.push(inMat, outMat);

    if (index === center) {
      centerInMaterial = inMat;
      centerOutMaterial = outMat;
    }

    const inMesh = new Mesh(geom, inMat);
    inMesh.position.z = 0.002;
    parent.add(inMesh);

    const outMesh = new Mesh(geom, outMat);
    outMesh.position.z = -0.002;
    outMesh.rotation.y = Math.PI;
    parent.add(outMesh);
  };

  const attachWing = (parent: Group, index: number, dir: -1 | 1) => {
    if (index < 0 || index >= panels.length) return;
    const step = Math.abs(index - center);
    const parentW = panels[index - dir].w;
    const zig: 1 | -1 = fold === "accordion" && step % 2 === 0 ? -1 : 1;
    const zOffset =
      fold === "accordion"
        ? step % 2
          ? 0.014
          : -0.014
        : dir < 0
          ? 0.02
          : 0.01;

    const hinge = new Group();
    hinge.position.set(dir * (parentW / 2), 0, zOffset);
    parent.add(hinge);
    wings.push({ group: hinge, dir, zig });

    const body = new Group();
    body.position.x = dir * (panels[index].w / 2);
    hinge.add(body);

    attachPanelFaces(body, index);
    attachWing(body, index + dir, dir);
  };

  attachPanelFaces(root, center);
  attachWing(root, center - 1, -1);
  attachWing(root, center + 1, 1);

  return {
    root,
    wings,
    geometries,
    materials,
    centerInMaterial: centerInMaterial ?? materials[0],
    centerOutMaterial: centerOutMaterial ?? materials[1],
  };
}

export function applyFoldOpenToRig(
  rig: FoldingCardRig,
  fold: FoldType,
  open: number,
): void {
  const closed = (1 - open) * Math.PI;
  for (const wing of rig.wings) {
    wing.group.rotation.y = -wing.dir * wing.zig * closed;
  }
  rig.root.position.x = fold === "accordion" ? -1.5 * open : 0;
}

export function disposeFoldingCardRig(rig: FoldingCardRig): void {
  for (const g of rig.geometries) g.dispose();
  for (const m of rig.materials) m.dispose();
}
