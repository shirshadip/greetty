import { getCardCanvasSize } from "@/lib/editor/geometry";
import type { FoldType, PageRole, TemplatePageSeed } from "@/types/card";
import type {
  BackgroundGradient,
  CanvasElement,
  ElementAnimationType,
  ShapeKind,
} from "@/types/editor";
import type { TemplateSeedInput } from "@/types/template";

const SERIF = "Fraunces, Georgia, serif";
const SANS = "Plus Jakarta Sans, sans-serif";
const MONO = "Geist Mono, monospace";

type TextOpts = {
  x: number;
  y: number;
  w: number;
  text: string;
  size: number;
  fill: string;
  font?: string;
  weight?: "400" | "500" | "600" | "700";
  italic?: boolean;
  align?: "left" | "center" | "right";
  lineHeight?: number;
  letterSpacing?: number;
  anim?: ElementAnimationType;
  delay?: number;
  duration?: number;
};

type ShapeOpts = {
  shape: ShapeKind;
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string;
  stroke?: string;
  strokeWidth?: number;
  radius?: number;
  rotation?: number;
  opacity?: number;
  sides?: number;
  numPoints?: number;
  anim?: ElementAnimationType;
  delay?: number;
  name?: string;
};

function makeText(id: string, o: TextOpts): CanvasElement {
  return {
    id,
    type: "text",
    name: o.text.slice(0, 28) || "Text",
    x: Math.round(o.x),
    y: Math.round(o.y),
    width: Math.round(o.w),
    rotation: 0,
    opacity: 1,
    visible: true,
    locked: false,
    text: o.text,
    fontSize: o.size,
    fontFamily: o.font ?? SANS,
    fontWeight: o.weight ?? "400",
    fontStyle: o.italic ? "italic" : "normal",
    fill: o.fill,
    align: o.align ?? "center",
    lineHeight: o.lineHeight ?? 1.22,
    letterSpacing: o.letterSpacing ?? 0,
    animation: {
      type: o.anim ?? "fade",
      duration: o.duration ?? 0.7,
      delay: o.delay ?? 0,
    },
  };
}

function makeShape(id: string, o: ShapeOpts): CanvasElement {
  return {
    id,
    type: "shape",
    shape: o.shape,
    name: o.name ?? o.shape.charAt(0).toUpperCase() + o.shape.slice(1),
    x: Math.round(o.x),
    y: Math.round(o.y),
    width: Math.round(o.w),
    height: Math.round(o.h),
    rotation: o.rotation ?? 0,
    opacity: o.opacity ?? 1,
    visible: true,
    locked: false,
    fill: o.fill,
    stroke: o.stroke,
    strokeWidth: o.strokeWidth ?? 0,
    cornerRadius: o.radius ?? 0,
    sides: o.sides,
    numPoints: o.numPoints,
    animation: {
      type: o.anim ?? "fade",
      duration: 0.65,
      delay: o.delay ?? 0,
    },
  };
}

function buildFrameBorder(
  prefix: string,
  w: number,
  h: number,
  inset: number,
  color: string,
  strokeWidth = 2,
  radius = 12,
): CanvasElement {
  return makeShape(`${prefix}-frame`, {
    shape: "rect",
    name: "Border frame",
    x: inset,
    y: inset,
    w: w - inset * 2,
    h: h - inset * 2,
    fill: "transparent",
    stroke: color,
    strokeWidth,
    radius,
    anim: "fade",
    delay: 0.05,
  });
}

function buildPage(
  position: number,
  role: PageRole,
  background: string,
  elements: CanvasElement[],
  gradient?: BackgroundGradient | null,
): TemplatePageSeed {
  return {
    position,
    role,
    content: {
      background,
      ...(gradient ? { backgroundGradient: gradient } : {}),
      elements,
    },
  };
}

type DesignSpec = {
  slug: string;
  name: string;
  description: string;
  category: string;
  tags: string[];
  fold: FoldType;
  widthMm: number;
  heightMm: number;
  isFeatured?: boolean;
  isPremium?: boolean;
  authorName?: string;
  coverBg: string;
  coverGrad?: BackgroundGradient;
  insideBg: string;
  ink: string;
  muted: string;
  accent: string;
  accent2: string;
  eyebrow: string;
  headline: string;
  subline: string;
  insideTitle: string;
  insideBody: string;
  signoff: string;
  backNote: string;
  motif:
    | "confetti"
    | "arch"
    | "monogram"
    | "rings"
    | "sunburst"
    | "minimal"
    | "bands"
    | "grid"
    | "botanical"
    | "starlight";
  titleFont?: string;
  anim?: ElementAnimationType;
};

function renderMotif(
  spec: DesignSpec,
  prefix: string,
  w: number,
  h: number,
): CanvasElement[] {
  const els: CanvasElement[] = [];
  switch (spec.motif) {
    case "confetti":
      els.push(
        makeShape(`${prefix}-m1`, { shape: "circle", x: w * 0.12, y: h * 0.14, w: 46, h: 46, fill: spec.accent, opacity: 0.85, anim: "bounce", delay: 0.05 }),
        makeShape(`${prefix}-m2`, { shape: "circle", x: w * 0.78, y: h * 0.12, w: 28, h: 28, fill: spec.accent2, anim: "bounce", delay: 0.12 }),
        makeShape(`${prefix}-m3`, { shape: "star", x: w * 0.8, y: h * 0.25, w: 38, h: 38, fill: spec.accent, numPoints: 5, anim: "float", delay: 0.18 }),
        makeShape(`${prefix}-m4`, { shape: "rect", x: w * 0.15, y: h * 0.74, w: 36, h: 14, fill: spec.accent2, rotation: -24, radius: 7, anim: "slide-up", delay: 0.2 }),
        makeShape(`${prefix}-m5`, { shape: "circle", x: w * 0.76, y: h * 0.78, w: 54, h: 54, fill: spec.accent2, opacity: 0.3, anim: "zoom", delay: 0.1 }),
      );
      break;
    case "arch":
      els.push(
        makeShape(`${prefix}-arch-bg`, { shape: "rect", name: "Arch panel", x: w * 0.13, y: h * 0.1, w: w * 0.74, h: h * 0.8, fill: spec.accent2, opacity: 0.26, radius: 190, anim: "zoom", delay: 0.04 }),
        buildFrameBorder(prefix, w, h, 26, spec.accent, 2, 180),
        makeShape(`${prefix}-arch-line`, { shape: "line", x: w * 0.36, y: h * 0.76, w: w * 0.28, h: 4, fill: spec.accent, stroke: spec.accent, strokeWidth: 3, delay: 0.25 }),
      );
      break;
    case "monogram":
      els.push(
        buildFrameBorder(prefix, w, h, 30, spec.accent, 2, 4),
        buildFrameBorder(`${prefix}-in`, w, h, 42, spec.accent2, 1, 2),
        makeShape(`${prefix}-diamond`, { shape: "rect", x: w / 2 - 22, y: h * 0.18, w: 44, h: 44, fill: spec.accent, rotation: 45, opacity: 0.22, anim: "zoom", delay: 0.08 }),
        makeShape(`${prefix}-rule`, { shape: "line", x: w * 0.32, y: h * 0.68, w: w * 0.36, h: 2, fill: spec.accent, stroke: spec.accent, strokeWidth: 2, delay: 0.2 }),
      );
      break;
    case "rings":
      els.push(
        makeShape(`${prefix}-r1`, { shape: "circle", x: w / 2 - 125, y: h * 0.18, w: 250, h: 250, fill: "transparent", stroke: spec.accent, strokeWidth: 3, opacity: 0.55, anim: "zoom", delay: 0.05 }),
        makeShape(`${prefix}-r2`, { shape: "circle", x: w / 2 - 102, y: h * 0.18 + 23, w: 204, h: 204, fill: "transparent", stroke: spec.accent2, strokeWidth: 2, opacity: 0.7, anim: "fade", delay: 0.15 }),
        makeShape(`${prefix}-r3`, { shape: "heart", x: w / 2 - 18, y: h * 0.76, w: 36, h: 32, fill: spec.accent, anim: "bounce", delay: 0.25 }),
      );
      break;
    case "sunburst":
      els.push(
        makeShape(`${prefix}-sun1`, { shape: "circle", x: w / 2 - 140, y: h * 0.08, w: 280, h: 280, fill: spec.accent, opacity: 0.18, anim: "zoom", delay: 0.05 }),
        makeShape(`${prefix}-sun2`, { shape: "star", x: w / 2 - 42, y: h * 0.14, w: 84, h: 84, fill: spec.accent, numPoints: 8, opacity: 0.9, anim: "float", delay: 0.12 }),
        makeShape(`${prefix}-sun3`, { shape: "polygon", x: w * 0.09, y: h * 0.8, w: 56, h: 56, fill: spec.accent2, sides: 6, opacity: 0.45, anim: "fade", delay: 0.2 }),
        makeShape(`${prefix}-sun4`, { shape: "polygon", x: w * 0.8, y: h * 0.8, w: 56, h: 56, fill: spec.accent2, sides: 6, opacity: 0.45, anim: "fade", delay: 0.2 }),
      );
      break;
    case "bands":
      els.push(
        makeShape(`${prefix}-b1`, { shape: "rect", x: 0, y: 0, w, h: h * 0.2, fill: spec.accent, anim: "slide-left", delay: 0 }),
        makeShape(`${prefix}-b2`, { shape: "rect", x: 0, y: h * 0.82, w, h: h * 0.18, fill: spec.accent2, anim: "slide-up", delay: 0.12 }),
        makeShape(`${prefix}-b3`, { shape: "rect", x: w * 0.1, y: h * 0.24, w: w * 0.8, h: 3, fill: spec.ink, opacity: 0.16, anim: "fade", delay: 0.18 }),
      );
      break;
    case "grid":
      els.push(
        makeShape(`${prefix}-g1`, { shape: "rect", x: 0, y: 0, w: w * 0.46, h: h * 0.28, fill: spec.accent, opacity: 0.9, anim: "slide-left", delay: 0 }),
        makeShape(`${prefix}-g2`, { shape: "circle", x: w * 0.64, y: h * 0.09, w: 120, h: 120, fill: spec.accent2, opacity: 0.85, anim: "zoom", delay: 0.08 }),
        makeShape(`${prefix}-g3`, { shape: "polygon", x: w * 0.08, y: h * 0.72, w: 96, h: 96, fill: spec.accent2, sides: 3, opacity: 0.65, rotation: 18, anim: "float", delay: 0.18 }),
        makeShape(`${prefix}-g4`, { shape: "rect", x: w * 0.54, y: h * 0.84, w: w * 0.46, h: h * 0.16, fill: spec.accent, opacity: 0.25, anim: "fade", delay: 0.22 }),
      );
      break;
    case "botanical":
      els.push(
        makeShape(`${prefix}-bt1`, { shape: "circle", x: -40, y: -40, w: 180, h: 180, fill: spec.accent, opacity: 0.18, anim: "fade", delay: 0.04 }),
        makeShape(`${prefix}-bt2`, { shape: "circle", x: w - 130, y: h - 130, w: 190, h: 190, fill: spec.accent2, opacity: 0.24, anim: "fade", delay: 0.08 }),
        buildFrameBorder(prefix, w, h, 34, spec.accent, 1.5, 24),
        makeShape(`${prefix}-bt3`, { shape: "circle", x: w * 0.75, y: h * 0.14, w: 34, h: 34, fill: spec.accent, opacity: 0.6, anim: "float", delay: 0.15 }),
        makeShape(`${prefix}-bt4`, { shape: "circle", x: w * 0.14, y: h * 0.78, w: 26, h: 26, fill: spec.accent2, opacity: 0.75, anim: "float", delay: 0.22 }),
      );
      break;
    case "starlight":
      els.push(
        buildFrameBorder(prefix, w, h, 28, spec.accent, 1.5, 8),
        makeShape(`${prefix}-st1`, { shape: "star", x: w * 0.16, y: h * 0.14, w: 42, h: 42, fill: spec.accent, numPoints: 4, anim: "float", delay: 0.06 }),
        makeShape(`${prefix}-st2`, { shape: "star", x: w * 0.74, y: h * 0.18, w: 58, h: 58, fill: spec.accent, numPoints: 4, anim: "zoom", delay: 0.12 }),
        makeShape(`${prefix}-st3`, { shape: "star", x: w * 0.22, y: h * 0.78, w: 28, h: 28, fill: spec.accent2, numPoints: 4, anim: "fade", delay: 0.2 }),
        makeShape(`${prefix}-st4`, { shape: "star", x: w * 0.7, y: h * 0.75, w: 36, h: 36, fill: spec.accent, numPoints: 4, anim: "bounce", delay: 0.26 }),
      );
      break;
    case "minimal":
    default:
      els.push(
        makeShape(`${prefix}-min1`, { shape: "line", x: w * 0.34, y: h * 0.32, w: w * 0.32, h: 3, fill: spec.accent, stroke: spec.accent, strokeWidth: 3, delay: 0.08 }),
        makeShape(`${prefix}-min2`, { shape: "line", x: w * 0.34, y: h * 0.7, w: w * 0.32, h: 2, fill: spec.accent2, stroke: spec.accent2, strokeWidth: 2, delay: 0.22 }),
      );
      break;
  }
  return els;
}

function makeTemplate(spec: DesignSpec): TemplateSeedInput {
  const { width: w, height: h } = getCardCanvasSize(spec.widthMm, spec.heightMm);
  const titleFont = spec.titleFont ?? SERIF;
  const orientation =
    spec.widthMm === spec.heightMm
      ? "square"
      : spec.widthMm > spec.heightMm
        ? "landscape"
        : "portrait";

  const coverElements: CanvasElement[] = [
    ...renderMotif(spec, `${spec.slug}-c`, w, h),
    makeText(`${spec.slug}-eyebrow`, {
      x: w * 0.12,
      y: h * 0.27,
      w: w * 0.76,
      text: spec.eyebrow.toUpperCase(),
      size: 13,
      font: MONO,
      weight: "500",
      letterSpacing: 3,
      fill: spec.muted,
      anim: "fade",
      delay: 0.08,
    }),
    makeText(`${spec.slug}-headline`, {
      x: w * 0.1,
      y: h * 0.38,
      w: w * 0.8,
      text: spec.headline,
      size: Math.min(54, Math.max(34, Math.round(w * 0.095))),
      font: titleFont,
      weight: "700",
      fill: spec.ink,
      lineHeight: 1.08,
      anim: spec.anim ?? "slide-up",
      delay: 0.16,
    }),
    makeText(`${spec.slug}-subline`, {
      x: w * 0.14,
      y: h * 0.61,
      w: w * 0.72,
      text: spec.subline,
      size: 17,
      font: SANS,
      weight: "400",
      fill: spec.muted,
      anim: "fade",
      delay: 0.28,
    }),
  ];

  const insideRightElements: CanvasElement[] = [
    buildFrameBorder(`${spec.slug}-ir`, w, h, 36, spec.accent, 1, 14),
    makeText(`${spec.slug}-in-title`, {
      x: w * 0.12,
      y: h * 0.28,
      w: w * 0.76,
      text: spec.insideTitle,
      size: 28,
      font: titleFont,
      weight: "600",
      fill: spec.ink,
      anim: "slide-up",
      delay: 0.1,
    }),
    makeShape(`${spec.slug}-in-rule`, {
      shape: "line",
      x: w * 0.38,
      y: h * 0.41,
      w: w * 0.24,
      h: 2,
      fill: spec.accent,
      stroke: spec.accent,
      strokeWidth: 2,
      delay: 0.18,
    }),
    makeText(`${spec.slug}-in-body`, {
      x: w * 0.13,
      y: h * 0.46,
      w: w * 0.74,
      text: spec.insideBody,
      size: 17,
      font: SANS,
      weight: "400",
      lineHeight: 1.5,
      fill: spec.muted,
      anim: "fade",
      delay: 0.24,
    }),
    makeText(`${spec.slug}-in-sign`, {
      x: w * 0.16,
      y: h * 0.7,
      w: w * 0.68,
      text: spec.signoff,
      size: 15,
      font: titleFont,
      italic: true,
      weight: "500",
      fill: spec.accent,
      anim: "fade",
      delay: 0.34,
    }),
  ];

  const insideLeftElements: CanvasElement[] = [
    makeShape(`${spec.slug}-il-accent`, {
      shape: "circle",
      x: w / 2 - 48,
      y: h * 0.36,
      w: 96,
      h: 96,
      fill: spec.accent,
      opacity: 0.14,
      anim: "zoom",
      delay: 0.08,
    }),
    makeText(`${spec.slug}-il-quote`, {
      x: w * 0.18,
      y: h * 0.44,
      w: w * 0.64,
      text: spec.eyebrow,
      size: 20,
      font: titleFont,
      italic: true,
      fill: spec.muted,
      anim: "fade",
      delay: 0.16,
    }),
  ];

  const backElements: CanvasElement[] = [
    makeShape(`${spec.slug}-bk-line`, {
      shape: "line",
      x: w * 0.38,
      y: h * 0.46,
      w: w * 0.24,
      h: 2,
      fill: spec.accent,
      stroke: spec.accent,
      strokeWidth: 2,
      delay: 0.06,
    }),
    makeText(`${spec.slug}-bk-note`, {
      x: w * 0.15,
      y: h * 0.5,
      w: w * 0.7,
      text: spec.backNote,
      size: 12,
      font: MONO,
      letterSpacing: 1.5,
      fill: spec.muted,
      anim: "fade",
      delay: 0.12,
    }),
  ];

  let pages: TemplatePageSeed[];
  if (spec.fold === "single") {
    pages = [
      buildPage(0, "flat", spec.coverBg, coverElements, spec.coverGrad),
      buildPage(1, "back_cover", spec.insideBg, insideRightElements),
    ];
  } else if (spec.fold === "bifold") {
    pages = [
      buildPage(0, "front_cover", spec.coverBg, coverElements, spec.coverGrad),
      buildPage(1, "inside", spec.insideBg, insideLeftElements),
      buildPage(2, "inside", spec.insideBg, insideRightElements),
      buildPage(3, "back_cover", spec.coverBg, backElements),
    ];
  } else if (spec.fold === "trifold") {
    pages = [
      buildPage(0, "front_cover", spec.coverBg, coverElements, spec.coverGrad),
      buildPage(1, "inside", spec.insideBg, insideLeftElements),
      buildPage(2, "inside", spec.insideBg, insideRightElements),
      buildPage(3, "inside", spec.coverBg, [
        makeText(`${spec.slug}-tf-panel`, {
          x: w * 0.14,
          y: h * 0.38,
          w: w * 0.72,
          text: spec.subline,
          size: 20,
          font: titleFont,
          fill: spec.ink,
          anim: "fade",
          delay: 0.1,
        }),
      ]),
      buildPage(4, "inside", spec.insideBg, [
        makeText(`${spec.slug}-tf-flap`, {
          x: w * 0.14,
          y: h * 0.42,
          w: w * 0.72,
          text: "Details & RSVP",
          size: 18,
          font: SANS,
          weight: "600",
          fill: spec.muted,
          anim: "fade",
          delay: 0.1,
        }),
      ]),
      buildPage(5, "back_cover", spec.coverBg, backElements),
    ];
  } else if (spec.fold === "gatefold") {
    pages = [
      buildPage(0, "front_cover", spec.coverBg, coverElements, spec.coverGrad),
      buildPage(1, "inside", spec.insideBg, insideLeftElements),
      buildPage(2, "inside", spec.insideBg, insideRightElements),
      buildPage(3, "inside", spec.insideBg, [
        makeText(`${spec.slug}-gf-right`, {
          x: w * 0.14,
          y: h * 0.44,
          w: w * 0.72,
          text: spec.signoff,
          size: 18,
          font: titleFont,
          italic: true,
          fill: spec.accent,
        }),
      ]),
      buildPage(4, "back_cover", spec.coverBg, backElements),
    ];
  } else {
    pages = [
      buildPage(0, "front_cover", spec.coverBg, coverElements, spec.coverGrad),
      buildPage(1, "inside", spec.insideBg, insideLeftElements),
      buildPage(2, "inside", spec.insideBg, insideRightElements),
      buildPage(3, "back_cover", spec.coverBg, backElements),
    ];
  }

  return {
    slug: spec.slug,
    name: spec.name,
    description: spec.description,
    category: spec.category,
    tags: spec.tags,
    fold: spec.fold,
    widthMm: spec.widthMm,
    heightMm: spec.heightMm,
    orientation,
    authorName: spec.authorName ?? "Greetty Studio",
    isFeatured: Boolean(spec.isFeatured),
    isPublished: true,
    isPremium: Boolean(spec.isPremium),
    version: 1,
    pages,
  };
}

const SPECS: DesignSpec[] = [
  // --- 6 BIRTHDAY ---
  {
    slug: "birthday-confetti-pop",
    name: "Confetti Pop",
    description: "Bright playful birthday card with bouncing geometric dots and clean modern type.",
    category: "birthday",
    tags: ["playful", "colorful", "birthday", "modern", "bifold"],
    fold: "bifold",
    widthMm: 127,
    heightMm: 178,
    isFeatured: true,
    coverBg: "#FFF5F2",
    coverGrad: { from: "#FFF4EC", to: "#FFE1E8", angle: 140 },
    insideBg: "#FFFFFF",
    ink: "#3B1822",
    muted: "#7D4755",
    accent: "#E8506A",
    accent2: "#F59E0B",
    eyebrow: "Birthday Edition",
    headline: "Happy Birthday!",
    subline: "Here is to cake, laughter, and loud cheering.",
    insideTitle: "Make a big wish",
    insideBody: "May your next trip around the sun bring unexpected adventures and peaceful mornings.",
    signoff: "Cheers, Alex",
    backNote: "Made with Greetty",
    motif: "confetti",
    anim: "bounce",
  },
  {
    slug: "birthday-terracotta-arch",
    name: "Terracotta Arch",
    description: "Warm pastel arch framing an expressive serif greeting for milestone birthdays.",
    category: "birthday",
    tags: ["pastel", "minimalist", "milestone", "warm", "arch"],
    fold: "bifold",
    widthMm: 127,
    heightMm: 178,
    coverBg: "#FBF3EB",
    insideBg: "#FFFDF9",
    ink: "#3F261A",
    muted: "#7A5847",
    accent: "#C25E3A",
    accent2: "#E7BFA7",
    eyebrow: "Celebrate Today",
    headline: "Another Golden Year",
    subline: "Wishing you warmth in every room you walk into.",
    insideTitle: "To a wonderful year ahead",
    insideBody: "Thank you for filling our days with kindness, humor, and unmistakable style.",
    signoff: "With love, Sam",
    backNote: "Greetty Stationery",
    motif: "arch",
    anim: "slide-up",
  },
  {
    slug: "birthday-cobalt-grid",
    name: "Cobalt Block Party",
    description: "Bold geometric Bauhaus-inspired single flat postcard for modern birthday wishes.",
    category: "birthday",
    tags: ["geometric", "modern", "bold", "flat", "typography"],
    fold: "single",
    widthMm: 148,
    heightMm: 105,
    coverBg: "#F8FAFC",
    insideBg: "#FFFFFF",
    ink: "#0F172A",
    muted: "#475569",
    accent: "#2563EB",
    accent2: "#F97316",
    eyebrow: "Special Delivery",
    headline: "Cheers to You",
    subline: "A fresh year deserves bold plans.",
    insideTitle: "Happy Birthday",
    insideBody: "Hope your day feels light, joyful, and surrounded by your favorite people.",
    signoff: "Your crew",
    backNote: "Printed flat · A6",
    motif: "grid",
    titleFont: SANS,
    anim: "slide-left",
  },
  {
    slug: "birthday-midnight-noir",
    name: "Midnight Champagne",
    description: "Luxury charcoal and champagne-gold tri-fold card crafted for evening celebrations.",
    category: "birthday",
    tags: ["luxury", "dark", "gold", "elegant", "trifold"],
    fold: "trifold",
    widthMm: 127,
    heightMm: 178,
    isPremium: true,
    isFeatured: true,
    coverBg: "#171412",
    coverGrad: { from: "#1C1815", to: "#2B221B", angle: 160 },
    insideBg: "#FAF6F0",
    ink: "#F6E7C8",
    muted: "#C4B190",
    accent: "#D4A853",
    accent2: "#7A5E2B",
    eyebrow: "A Toast Tonight",
    headline: "Happy Birthday",
    subline: "Elegance, laughter, and unforgettable memories.",
    insideTitle: "Raising a glass to you",
    insideBody: "Here is to celebrating every chapter you have written and the bright ones waiting ahead.",
    signoff: "Always cheering for you",
    backNote: "Reserve Edition",
    motif: "starlight",
    anim: "fade",
  },
  {
    slug: "birthday-mint-minimal",
    name: "Clean Mint Wish",
    description: "Calm minimalist square birthday note with crisp horizontal rules and soft sage.",
    category: "birthday",
    tags: ["minimalist", "pastel", "square", "calm", "modern"],
    fold: "single",
    widthMm: 150,
    heightMm: 150,
    coverBg: "#EFF8F4",
    insideBg: "#FFFFFF",
    ink: "#16382E",
    muted: "#4F776B",
    accent: "#2F8A68",
    accent2: "#9FD6C0",
    eyebrow: "Square Note",
    headline: "Happy Day",
    subline: "Simple wishes for a remarkably good year.",
    insideTitle: "Warmest wishes",
    insideBody: "Slow mornings, good coffee, and great company all year long.",
    signoff: "Warmly, Jordan",
    backNote: "Square 150 mm",
    motif: "minimal",
    anim: "zoom",
  },
  {
    slug: "birthday-lavender-sun",
    name: "Lavender Daydream",
    description: "Soft violet sunburst card with friendly geometric charm for friends and family.",
    category: "birthday",
    tags: ["pastel", "floral", "friendship", "illustrated", "bifold"],
    fold: "bifold",
    widthMm: 127,
    heightMm: 178,
    coverBg: "#F4F0FC",
    coverGrad: { from: "#F7F4FD", to: "#E9E0FA", angle: 135 },
    insideBg: "#FFFFFF",
    ink: "#2E1C54",
    muted: "#6B5799",
    accent: "#6D28D9",
    accent2: "#C4B5FD",
    eyebrow: "Birthday Note",
    headline: "Wishing You Joy",
    subline: "Bright days and easy smiles ahead.",
    insideTitle: "So glad to celebrate you",
    insideBody: "You make ordinary days feel lighter. Hope this birthday gives a little of that back to you.",
    signoff: "Love, Maya",
    backNote: "Greetty Studio",
    motif: "sunburst",
    anim: "float",
  },

  // --- 4 WEDDING ---
  {
    slug: "wedding-emerald-foil",
    name: "Emerald Estate",
    description: "Luxury deep emerald gate-fold wedding keepsake framed in fine champagne lines.",
    category: "wedding",
    tags: ["luxury", "wedding", "gatefold", "gold", "elegant"],
    fold: "gatefold",
    widthMm: 127,
    heightMm: 178,
    isFeatured: true,
    isPremium: true,
    coverBg: "#132A22",
    coverGrad: { from: "#163329", to: "#0E1F19", angle: 155 },
    insideBg: "#FBF8F2",
    ink: "#F4E7C5",
    muted: "#C0B28F",
    accent: "#CFA557",
    accent2: "#4A7864",
    eyebrow: "With Joy & Gratitude",
    headline: "Together Forever",
    subline: "Celebrating the beginning of your shared story.",
    insideTitle: "Congratulations on your marriage",
    insideBody: "May your home always hold patience, deep laughter, and the quiet comfort of choosing each other.",
    signoff: "With all our love",
    backNote: "Keepsake Gate-fold",
    motif: "monogram",
    anim: "fade",
  },
  {
    slug: "wedding-ivory-rings",
    name: "Ivory Union",
    description: "Timeless minimalist ivory wedding card with intertwined geometric rings.",
    category: "wedding",
    tags: ["minimalist", "classic", "wedding", "ivory", "bifold"],
    fold: "bifold",
    widthMm: 127,
    heightMm: 178,
    coverBg: "#FAF7F2",
    insideBg: "#FFFFFF",
    ink: "#2E2924",
    muted: "#70665C",
    accent: "#B08D57",
    accent2: "#DCD2C3",
    eyebrow: "Wedding Wishes",
    headline: "Two Hearts, One Home",
    subline: "Wishing you a lifetime of gentle mornings.",
    insideTitle: "Here is to the happy couple",
    insideBody: "May every season bring you closer and turn everyday moments into treasured memories.",
    signoff: "Warmest congratulations",
    backNote: "Classic 5 x 7",
    motif: "rings",
    anim: "zoom",
  },
  {
    slug: "wedding-blush-botanical",
    name: "Blush Conservatory",
    description: "Soft rose and sage pastel wedding card crafted for spring and garden ceremonies.",
    category: "wedding",
    tags: ["floral", "pastel", "romantic", "spring", "bifold"],
    fold: "bifold",
    widthMm: 127,
    heightMm: 178,
    coverBg: "#FCEFF1",
    coverGrad: { from: "#FFF5F6", to: "#F7E2E6", angle: 120 },
    insideBg: "#FFFDFD",
    ink: "#4A232D",
    muted: "#875965",
    accent: "#C06478",
    accent2: "#7C9A86",
    eyebrow: "Celebrating Love",
    headline: "Best Wishes",
    subline: "For a marriage full of grace and warmth.",
    insideTitle: "May your love keep growing",
    insideBody: "Wishing both of you quiet peace during busy weeks and joyful celebration on the big ones.",
    signoff: "With love & blessings",
    backNote: "Botanical Series",
    motif: "botanical",
    anim: "slide-up",
  },
  {
    slug: "wedding-linen-arch",
    name: "Sandstone Vows",
    description: "Editorial arch layout with warm sand neutrals suited for modern ceremonies.",
    category: "wedding",
    tags: ["modern", "editorial", "minimalist", "neutral", "arch"],
    fold: "single",
    widthMm: 148,
    heightMm: 210,
    coverBg: "#F3EDE4",
    insideBg: "#FFFFFF",
    ink: "#2F261F",
    muted: "#756558",
    accent: "#8C6D52",
    accent2: "#D8C7B4",
    eyebrow: "Happily Ever After",
    headline: "To the Newlyweds",
    subline: "What a joy to witness your beginning.",
    insideTitle: "Sending our warmest wishes",
    insideBody: "May your years ahead be honest, adventurous, and deeply rooted in kindness.",
    signoff: "With love always",
    backNote: "Statement A5",
    motif: "arch",
    anim: "fade",
  },

  // --- 4 ANNIVERSARY ---
  {
    slug: "anniversary-burgundy-vintage",
    name: "Vintage Burgundy",
    description: "Rich wine and antique cream keepsake celebrating enduring milestones together.",
    category: "anniversary",
    tags: ["vintage", "romantic", "luxury", "milestone", "bifold"],
    fold: "bifold",
    widthMm: 127,
    heightMm: 178,
    isFeatured: true,
    coverBg: "#4B1C28",
    coverGrad: { from: "#5C2230", to: "#38141D", angle: 160 },
    insideBg: "#FCF8F2",
    ink: "#F9ECE7",
    muted: "#D5B8B4",
    accent: "#D9A87E",
    accent2: "#8F4251",
    eyebrow: "Happy Anniversary",
    headline: "Still My Favorite",
    subline: "Every year gets richer with you.",
    insideTitle: "Thank you for every mile",
    insideBody: "For the quiet coffee mornings, the shared jokes, and choosing us every single day.",
    signoff: "Forever yours",
    backNote: "Vintage Edition",
    motif: "monogram",
    anim: "fade",
  },
  {
    slug: "anniversary-starlight-indigo",
    name: "Night Sky Promise",
    description: "Deep indigo card with delicate geometric stars for evening anniversary notes.",
    category: "anniversary",
    tags: ["romantic", "dark", "elegant", "starlight", "bifold"],
    fold: "bifold",
    widthMm: 127,
    heightMm: 178,
    isPremium: true,
    coverBg: "#161B33",
    coverGrad: { from: "#1E2546", to: "#101426", angle: 145 },
    insideBg: "#F7F8FC",
    ink: "#F2F4FF",
    muted: "#A6B0D8",
    accent: "#F2C97D",
    accent2: "#7C8CF8",
    eyebrow: "Another Year Together",
    headline: "Under the Same Stars",
    subline: "Gratitude for every memory we built.",
    insideTitle: "Happy Anniversary",
    insideBody: "Looking back makes me smile, and looking forward with you excites me even more.",
    signoff: "All my love",
    backNote: "Celestial Collection",
    motif: "starlight",
    anim: "slide-up",
  },
  {
    slug: "anniversary-terracotta-rings",
    name: "Warm Copper Rings",
    description: "Modern rose-copper rings on alabaster card stock for couples of any milestone.",
    category: "anniversary",
    tags: ["modern", "minimalist", "warm", "couples", "single"],
    fold: "single",
    widthMm: 150,
    heightMm: 150,
    coverBg: "#FCF4EE",
    insideBg: "#FFFFFF",
    ink: "#3E2319",
    muted: "#7D5444",
    accent: "#C66B47",
    accent2: "#E7B79F",
    eyebrow: "Milestone Celebration",
    headline: "Years Well Loved",
    subline: "Wishing you many more chapters side by side.",
    insideTitle: "Happy Anniversary",
    insideBody: "Your partnership inspires everyone around you. Here is to the next decade.",
    signoff: "With admiration",
    backNote: "Square Keepsake",
    motif: "rings",
    anim: "zoom",
  },
  {
    slug: "anniversary-accordion-story",
    name: "Four Chapters",
    description: "Accordion concertina card designed to tell a multi-panel anniversary story.",
    category: "anniversary",
    tags: ["accordion", "story", "pastel", "romantic", "keepsake"],
    fold: "accordion",
    widthMm: 105,
    heightMm: 148,
    coverBg: "#F7EEF4",
    insideBg: "#FFFDFB",
    ink: "#3D1F32",
    muted: "#7E536E",
    accent: "#A64D79",
    accent2: "#DFBDD0",
    eyebrow: "Our Story",
    headline: "Still Growing",
    subline: "Chapter after chapter together.",
    insideTitle: "Every season counts",
    insideBody: "From first hello to right now, thank you for turning time into home.",
    signoff: "With love",
    backNote: "Accordion · 4 Panels",
    motif: "botanical",
    anim: "slide-left",
  },

  // --- 4 THANK YOU ---
  {
    slug: "thank-you-linen-minimal",
    name: "Quiet Linen Thanks",
    description: "Refined minimalist thank-you note on warm off-white stock with understated lines.",
    category: "thank-you",
    tags: ["minimalist", "neutral", "clean", "gratitude", "single"],
    fold: "single",
    widthMm: 148,
    heightMm: 105,
    isFeatured: true,
    coverBg: "#FAF7F2",
    insideBg: "#FFFFFF",
    ink: "#1F1B18",
    muted: "#6C6258",
    accent: "#5C4B3B",
    accent2: "#CFC3B4",
    eyebrow: "A Note of Gratitude",
    headline: "Thank You",
    subline: "Your thoughtfulness meant more than you know.",
    insideTitle: "Truly appreciated",
    insideBody: "I am so grateful for your time, generosity, and care. Thank you for showing up.",
    signoff: "With sincere thanks",
    backNote: "Flat Postcard · A6",
    motif: "minimal",
    anim: "fade",
  },
  {
    slug: "thank-you-citrus-pop",
    name: "Citrus Sunburst",
    description: "Cheerful tangerine and cream thank-you card full of sunny energy.",
    category: "thank-you",
    tags: ["playful", "warm", "bright", "gratitude", "bifold"],
    fold: "bifold",
    widthMm: 105,
    heightMm: 148,
    coverBg: "#FFF8EC",
    coverGrad: { from: "#FFF9EE", to: "#FFE8C2", angle: 130 },
    insideBg: "#FFFFFF",
    ink: "#4A2B09",
    muted: "#8B5E2B",
    accent: "#D97706",
    accent2: "#FCD34D",
    eyebrow: "So Appreciated",
    headline: "Big Thanks!",
    subline: "You brightened my whole week.",
    insideTitle: "You really came through",
    insideBody: "Sending a sunny note to say how thankful I am for your help and kindness.",
    signoff: "Gratefully yours",
    backNote: "A6 Bi-fold",
    motif: "sunburst",
    anim: "bounce",
  },
  {
    slug: "thank-you-sage-botanical",
    name: "Sage Leaf Gratitude",
    description: "Peaceful botanical green palette suited for host gifts, mentors, and friends.",
    category: "thank-you",
    tags: ["floral", "pastel", "sage", "elegant", "bifold"],
    fold: "bifold",
    widthMm: 127,
    heightMm: 178,
    coverBg: "#EEF5F0",
    insideBg: "#FDFEFD",
    ink: "#1E3A2F",
    muted: "#547266",
    accent: "#3D7A5E",
    accent2: "#A9CBB8",
    eyebrow: "With Appreciation",
    headline: "Many Thanks",
    subline: "For your kindness, warmth, and support.",
    insideTitle: "Forever grateful",
    insideBody: "Thank you for making everything feel thoughtful and effortless. It was deeply appreciated.",
    signoff: "Warmly",
    backNote: "Botanical Series",
    motif: "botanical",
    anim: "slide-up",
  },
  {
    slug: "thank-you-slate-bands",
    name: "Executive Slate",
    description: "Crisp structured color bands tailored for professional and client thank-you notes.",
    category: "thank-you",
    tags: ["professional", "modern", "minimalist", "client", "business"],
    fold: "bifold",
    widthMm: 148,
    heightMm: 105,
    coverBg: "#F8FAFC",
    insideBg: "#FFFFFF",
    ink: "#0F172A",
    muted: "#475569",
    accent: "#1E3A5F",
    accent2: "#64748B",
    eyebrow: "Client Appreciation",
    headline: "Thank You",
    subline: "We value your partnership and trust.",
    insideTitle: "A pleasure working together",
    insideBody: "Thank you for your collaboration and continued confidence in our team.",
    signoff: "Best regards",
    backNote: "Landscape A5",
    motif: "bands",
    titleFont: SANS,
    anim: "slide-left",
  },

  // --- 4 FESTIVALS (Diwali, Durga Puja, Eid, Christmas) ---
  {
    slug: "diwali-marigold-glow",
    name: "Marigold & Diya",
    description: "Traditional royal plum and marigold-gold Diwali greeting with geometric sunbursts.",
    category: "diwali",
    tags: ["traditional", "diwali", "festival", "gold", "bifold"],
    fold: "bifold",
    widthMm: 127,
    heightMm: 178,
    isFeatured: true,
    coverBg: "#2E103B",
    coverGrad: { from: "#3D154E", to: "#1F0A29", angle: 150 },
    insideBg: "#FFF9F0",
    ink: "#FFE7B3",
    muted: "#E2C39A",
    accent: "#F59E0B",
    accent2: "#EC4899",
    eyebrow: "Festival of Lights",
    headline: "Happy Diwali",
    subline: "Light, warmth, and abundance for your home.",
    insideTitle: "Shubh Deepavali",
    insideBody: "May every lamp lit this season bring good health, calm joy, and lasting prosperity to your family.",
    signoff: "Warm festive wishes",
    backNote: "Festival Edition",
    motif: "sunburst",
    anim: "zoom",
  },
  {
    slug: "durga-puja-alta-ivory",
    name: "Sharadiya Crimson",
    description: "Traditional vermilion red and warm ivory Durga Puja card inspired by festive alpana geometry.",
    category: "durga-puja",
    tags: ["traditional", "durga-puja", "festival", "crimson", "bifold"],
    fold: "bifold",
    widthMm: 127,
    heightMm: 178,
    coverBg: "#FDF6EE",
    coverGrad: { from: "#FFF9F2", to: "#F9E7D7", angle: 135 },
    insideBg: "#FFFFFF",
    ink: "#7A1622",
    muted: "#9A434D",
    accent: "#B91C1C",
    accent2: "#D97706",
    eyebrow: "Shubho Sharadiya",
    headline: "Happy Durga Puja",
    subline: "Celebrating courage, grace, and togetherness.",
    insideTitle: "Festive greetings",
    insideBody: "Wishing you vibrant pandal evenings, joyful reunions, and abundant blessings throughout the year.",
    signoff: "With warmth & reverence",
    backNote: "Sharadiya Series",
    motif: "arch",
    anim: "fade",
  },
  {
    slug: "eid-crescent-emerald",
    name: "Lantern Emerald",
    description: "Serene deep teal and soft gold Eid Mubarak card framed in geometric starlight.",
    category: "eid",
    tags: ["traditional", "eid", "festival", "emerald", "gold"],
    fold: "bifold",
    widthMm: 127,
    heightMm: 178,
    isPremium: true,
    coverBg: "#0E3333",
    coverGrad: { from: "#114040", to: "#0A2424", angle: 155 },
    insideBg: "#FBF9F4",
    ink: "#F6E7C4",
    muted: "#BDD1CD",
    accent: "#D4A853",
    accent2: "#3B8F85",
    eyebrow: "Blessed Wishes",
    headline: "Eid Mubarak",
    subline: "Peace, gratitude, and joy to your table.",
    insideTitle: "Warmest Eid greetings",
    insideBody: "May this celebration fill your home with serenity, laughter with loved ones, and bright blessings.",
    signoff: "With heartfelt prayers",
    backNote: "Festival Edition",
    motif: "starlight",
    anim: "fade",
  },
  {
    slug: "christmas-pine-holly",
    name: "Nordic Pine & Berry",
    description: "Cozy forest green and berry-red minimalist Christmas tri-fold greeting card.",
    category: "christmas",
    tags: ["minimalist", "christmas", "winter", "holiday", "trifold"],
    fold: "trifold",
    widthMm: 127,
    heightMm: 178,
    coverBg: "#1A3329",
    coverGrad: { from: "#204033", to: "#13261E", angle: 150 },
    insideBg: "#FAF7F2",
    ink: "#F7F1E6",
    muted: "#B8CFC4",
    accent: "#C84B4B",
    accent2: "#D8B36A",
    eyebrow: "Season's Greetings",
    headline: "Merry Christmas",
    subline: "Peaceful nights and warm gatherings.",
    insideTitle: "Wishing you comfort & joy",
    insideBody: "May the holidays wrap your home in warmth and carry kindness into the new year.",
    signoff: "Happy Holidays",
    backNote: "Tri-fold Holiday",
    motif: "monogram",
    anim: "slide-up",
  },

  // --- 4 NEW YEAR ---
  {
    slug: "new-year-obsidian-gold",
    name: "Obsidian Countdown",
    description: "Sleek black and brushed-gold New Year card with geometric starbursts.",
    category: "new-year",
    tags: ["luxury", "new-year", "gold", "dark", "modern"],
    fold: "bifold",
    widthMm: 127,
    heightMm: 178,
    isFeatured: true,
    isPremium: true,
    coverBg: "#111111",
    coverGrad: { from: "#1A1917", to: "#0B0B0B", angle: 165 },
    insideBg: "#FAF7F0",
    ink: "#F3D998",
    muted: "#B9A77C",
    accent: "#D9A84E",
    accent2: "#57534E",
    eyebrow: "Hello Fresh Start",
    headline: "Happy New Year",
    subline: "Here is to bold chapters ahead.",
    insideTitle: "A bright year awaits",
    insideBody: "Wishing you health, clarity, and small moments worth savoring every single month.",
    signoff: "Cheers to the new year",
    backNote: "Reserve Edition",
    motif: "starlight",
    anim: "zoom",
  },
  {
    slug: "new-year-coral-violet",
    name: "Electric Horizon",
    description: "High-energy coral and violet gradient postcard built for fresh-start greetings.",
    category: "new-year",
    tags: ["modern", "colorful", "new-year", "playful", "single"],
    fold: "single",
    widthMm: 148,
    heightMm: 105,
    coverBg: "#6D28D9",
    coverGrad: { from: "#6D28D9", to: "#E8506A", angle: 130 },
    insideBg: "#FFFFFF",
    ink: "#FFFFFF",
    muted: "#FCE7F3",
    accent: "#FDE047",
    accent2: "#C4B5FD",
    eyebrow: "New Beginnings",
    headline: "Make It Yours",
    subline: "Wishing you momentum and joy all year.",
    insideTitle: "Happy New Year",
    insideBody: "May this year bring bold ideas, good friends, and moments that feel effortless.",
    signoff: "All the best",
    backNote: "Flat Postcard · A6",
    motif: "confetti",
    titleFont: SANS,
    anim: "bounce",
  },
  {
    slug: "new-year-frost-minimal",
    name: "Winter Frost Note",
    description: "Cool alabaster and ice-blue minimalist card for calm, uncluttered New Year notes.",
    category: "new-year",
    tags: ["minimalist", "pastel", "winter", "clean", "new-year"],
    fold: "bifold",
    widthMm: 105,
    heightMm: 148,
    coverBg: "#F1F5FA",
    insideBg: "#FFFFFF",
    ink: "#1E293B",
    muted: "#64748B",
    accent: "#3B82F6",
    accent2: "#BFDBFE",
    eyebrow: "Clean Slate",
    headline: "Fresh Start",
    subline: "Quiet clarity for the year ahead.",
    insideTitle: "Happy New Year",
    insideBody: "Here is to steady progress, restorative rest, and brighter days ahead.",
    signoff: "Warmly",
    backNote: "A6 Bi-fold",
    motif: "minimal",
    anim: "fade",
  },
  {
    slug: "new-year-geometric-rise",
    name: "Geometric Rise",
    description: "Crisp architectural grid layout pairing indigo blocks with warm amber circles.",
    category: "new-year",
    tags: ["geometric", "modern", "new-year", "bold", "typography"],
    fold: "bifold",
    widthMm: 127,
    heightMm: 178,
    coverBg: "#FFFFFF",
    insideBg: "#F8FAFC",
    ink: "#1E1B4B",
    muted: "#4338CA",
    accent: "#4F46E5",
    accent2: "#F59E0B",
    eyebrow: "Next Chapter",
    headline: "Onward & Upward",
    subline: "Celebrating growth, craft, and curiosity.",
    insideTitle: "Cheers to what comes next",
    insideBody: "Thank you for being part of the journey. Wishing you a fulfilling and joyful year ahead.",
    signoff: "With gratitude",
    backNote: "Greetty Studio",
    motif: "grid",
    titleFont: SANS,
    anim: "slide-left",
  },

  // --- 4 INVITATIONS ---
  {
    slug: "invite-garden-party",
    name: "Garden Soiree Invite",
    description: "Pastel peach and olive invitation tailored for brunches, birthdays, and backyard gatherings.",
    category: "party-invitations",
    tags: ["party", "invitation", "pastel", "floral", "bifold"],
    fold: "bifold",
    widthMm: 127,
    heightMm: 178,
    isFeatured: true,
    coverBg: "#FFF3EA",
    insideBg: "#FFFDF9",
    ink: "#3B281E",
    muted: "#7A5B4B",
    accent: "#D97757",
    accent2: "#7C9A86",
    eyebrow: "You Are Invited",
    headline: "Join Us Outside",
    subline: "Saturday afternoon · Music, food & easy company.",
    insideTitle: "Party Details",
    insideBody: "Date: Saturday, 4:00 PM\nVenue: The Courtyard Garden\nRSVP by the 15th — bring a friend.",
    signoff: "Cannot wait to see you",
    backNote: "RSVP Card",
    motif: "botanical",
    anim: "slide-up",
  },
  {
    slug: "invite-save-the-date",
    name: "Minimal Save the Date",
    description: "Classic monochrome and warm gold gate-fold wedding invitation announcement.",
    category: "wedding-invitations",
    tags: ["wedding", "save-the-date", "invitation", "minimalist", "gatefold"],
    fold: "gatefold",
    widthMm: 127,
    heightMm: 178,
    isPremium: true,
    coverBg: "#FAF8F5",
    insideBg: "#FFFFFF",
    ink: "#1C1917",
    muted: "#6B635C",
    accent: "#A68A56",
    accent2: "#E7DFD3",
    eyebrow: "Save the Date",
    headline: "Elena & Noah",
    subline: "October 18 · Formal invitation to follow.",
    insideTitle: "Weekend Schedule",
    insideBody: "Friday: Welcome drinks at 7 PM\nSaturday: Ceremony at 4 PM\nSunday: Farewell brunch at 10 AM",
    signoff: "With joy",
    backNote: "Gate-fold Invitation",
    motif: "monogram",
    anim: "fade",
  },
  {
    slug: "invite-corporate-summit",
    name: "Summit Key Invitation",
    description: "Crisp structured corporate event invitation built on deep navy bands.",
    category: "corporate-invitations",
    tags: ["corporate", "professional", "invitation", "modern", "trifold"],
    fold: "trifold",
    widthMm: 148,
    heightMm: 210,
    coverBg: "#F8FAFC",
    insideBg: "#FFFFFF",
    ink: "#0F172A",
    muted: "#475569",
    accent: "#0F2B46",
    accent2: "#3B82F6",
    eyebrow: "Annual Gathering",
    headline: "Design Summit",
    subline: "Talks, workshops, and evening networking.",
    insideTitle: "Event Overview",
    insideBody: "Join industry peers for a full day of practical sessions and open studio demos. Seating is limited.",
    signoff: "Events Team",
    backNote: "Tri-fold Program",
    motif: "bands",
    titleFont: SANS,
    anim: "slide-left",
  },
  {
    slug: "invite-studio-launch",
    name: "Open Studio Launch",
    description: "Bold geometric gallery invitation suited for launches, pop-ups, and exhibitions.",
    category: "event-invitations",
    tags: ["event", "invitation", "geometric", "modern", "bold"],
    fold: "single",
    widthMm: 148,
    heightMm: 105,
    coverBg: "#FFFDF7",
    insideBg: "#FFFFFF",
    ink: "#18181B",
    muted: "#52525B",
    accent: "#E8506A",
    accent2: "#0D9488",
    eyebrow: "Opening Night",
    headline: "First Look",
    subline: "Friday 6 PM · Drinks & live walkthrough.",
    insideTitle: "Reserve Your Spot",
    insideBody: "Come explore the new space, meet the makers, and enjoy an early preview before doors open.",
    signoff: "RSVP online",
    backNote: "Flat Invite · A6",
    motif: "grid",
    titleFont: SANS,
    anim: "zoom",
  },
];

export const INITIAL_TEMPLATES: TemplateSeedInput[] = SPECS.map(makeTemplate);
