export type ElementAnimationType =
  | "none"
  | "fade"
  | "slide-up"
  | "slide-left"
  | "bounce"
  | "float"
  | "zoom";

export interface ElementAnimation {
  type: ElementAnimationType;
  duration: number; // seconds
  delay: number; // seconds
}

export interface BaseCanvasElement {
  id: string;
  name: string;
  x: number;
  y: number;
  rotation: number;
  opacity: number;
  visible: boolean;
  locked: boolean;
  shadowColor?: string;
  shadowBlur?: number;
  shadowOffsetX?: number;
  shadowOffsetY?: number;
  animation?: ElementAnimation;
}

export type ShapeKind = "rect" | "circle" | "star" | "heart" | "polygon" | "line";

export interface ShapeElement extends BaseCanvasElement {
  type: "shape";
  shape: ShapeKind;
  width: number;
  height: number;
  fill: string;
  stroke?: string;
  strokeWidth?: number;
  cornerRadius?: number;
  sides?: number; // polygon
  numPoints?: number; // star
}

export interface TextElement extends BaseCanvasElement {
  type: "text";
  text: string;
  width: number;
  fontSize: number;
  fontFamily: string;
  fontWeight: "400" | "500" | "600" | "700";
  fontStyle?: "normal" | "italic";
  fill: string;
  align: "left" | "center" | "right";
  lineHeight?: number;
  letterSpacing?: number;
  stroke?: string;
  strokeWidth?: number;
  curve?: number;
}

export interface ImageElement extends BaseCanvasElement {
  type: "image";
  src: string;
  assetKey?: string;
  width: number;
  height: number;
  cornerRadius?: number;
}

export type CanvasElement = ShapeElement | TextElement | ImageElement;

export interface BackgroundGradient {
  from: string;
  to: string;
  angle: number; // degrees
}

export interface PageContent {
  background: string;
  backgroundGradient?: BackgroundGradient | null;
  elements: CanvasElement[];
}

export type SaveStatus = "idle" | "saving" | "saved" | "error";

export interface SnapGuide {
  axis: "x" | "y";
  at: number;
  from: number;
  to: number;
}
