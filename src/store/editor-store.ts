"use client";

import { create } from "zustand";
import { getDefaultContent } from "@/lib/cards";
import type { CardDetail, CardPageRecord, PageRole } from "@/types/card";
import type {
  BackgroundGradient,
  CanvasElement,
  SaveStatus,
  SnapGuide,
} from "@/types/editor";

const MAX_HISTORY = 50;

interface HistorySnapshot {
  title: string;
  pages: CardPageRecord[];
  activePageId: string;
}

interface EditorState {
  cardId: string;
  title: string;
  fold: CardDetail["fold"];
  widthMm: number;
  heightMm: number;
  isPublic: boolean;
  shareSlug: string;
  pages: CardPageRecord[];
  activePageId: string;
  selectedId: string | null;
  zoom: number;
  pan: { x: number; y: number };
  guides: SnapGuide[];
  clipboard: CanvasElement | null;
  saveStatus: SaveStatus;
  isDirty: boolean;
  past: HistorySnapshot[];
  future: HistorySnapshot[];

  hydrate: (card: CardDetail) => void;
  setTitle: (title: string) => void;
  setActivePage: (pageId: string) => void;
  selectElement: (id: string | null) => void;
  setZoom: (zoom: number) => void;
  setPan: (pan: { x: number; y: number }) => void;
  setGuides: (guides: SnapGuide[]) => void;
  setSaveStatus: (status: SaveStatus) => void;
  setSharing: (patch: { isPublic: boolean; shareSlug?: string }) => void;
  markSaved: () => void;

  // Element ops
  addElement: (element: CanvasElement) => void;
  updateElement: (
    id: string,
    patch: Partial<CanvasElement>,
    options?: { recordHistory?: boolean },
  ) => void;
  deleteElement: (id: string) => void;
  duplicateElement: (id: string) => void;
  copyElement: (id: string) => CanvasElement | null;
  cutElement: (id: string) => CanvasElement | null;
  pasteElement: () => CanvasElement | null;
  reorderElement: (id: string, direction: "up" | "down" | "top" | "bottom") => void;

  // Page ops
  setPageBackground: (
    background: string,
    gradient?: BackgroundGradient | null,
  ) => void;
  addPage: (role?: PageRole) => void;
  duplicatePage: (pageId: string) => void;
  movePage: (pageId: string, direction: "left" | "right") => void;
  deletePage: (pageId: string) => void;

  // History ops
  undo: () => void;
  redo: () => void;
  pushHistoryCheckpoint: () => void;
}

function clonePages(pages: CardPageRecord[]): CardPageRecord[] {
  return structuredClone(pages);
}

function snapshotOf(state: EditorState): HistorySnapshot {
  return {
    title: state.title,
    pages: clonePages(state.pages),
    activePageId: state.activePageId,
  };
}

function pushPast(past: HistorySnapshot[], snap: HistorySnapshot): HistorySnapshot[] {
  const next = [...past, snap];
  return next.length > MAX_HISTORY ? next.slice(next.length - MAX_HISTORY) : next;
}

function normalizePositions(pages: CardPageRecord[]): CardPageRecord[] {
  return pages.map((page, index) => ({ ...page, position: index }));
}

export const useEditorStore = create<EditorState>((set, get) => ({
  cardId: "",
  title: "Untitled card",
  fold: "single",
  widthMm: 127,
  heightMm: 178,
  isPublic: false,
  shareSlug: "",
  pages: [],
  activePageId: "",
  selectedId: null,
  zoom: 1,
  pan: { x: 0, y: 0 },
  guides: [],
  clipboard: null,
  saveStatus: "idle",
  isDirty: false,
  past: [],
  future: [],

  hydrate: (card) =>
    set({
      cardId: card.id,
      title: card.title,
      fold: card.fold,
      widthMm: card.widthMm,
      heightMm: card.heightMm,
      isPublic: card.isPublic,
      shareSlug: card.shareSlug,
      pages: clonePages(card.pages),
      activePageId: card.pages[0]?.id ?? "",
      selectedId: null,
      zoom: 1,
      pan: { x: 0, y: 0 },
      guides: [],
      saveStatus: "saved",
      isDirty: false,
      past: [],
      future: [],
    }),

  setTitle: (title) =>
    set((state) => ({
      past: pushPast(state.past, snapshotOf(state)),
      future: [],
      title,
      isDirty: true,
      saveStatus: "idle",
    })),

  setActivePage: (pageId) =>
    set({ activePageId: pageId, selectedId: null, guides: [] }),

  selectElement: (id) => set({ selectedId: id }),

  setZoom: (zoom) =>
    set({ zoom: Math.min(3.5, Math.max(0.3, Number(zoom.toFixed(3)))) }),

  setPan: (pan) => set({ pan }),

  setGuides: (guides) => set({ guides }),

  setSaveStatus: (saveStatus) => set({ saveStatus }),

  setSharing: ({ isPublic, shareSlug }) =>
    set((state) => ({
      isPublic,
      shareSlug: shareSlug ?? state.shareSlug,
    })),

  markSaved: () => set({ isDirty: false, saveStatus: "saved" }),

  pushHistoryCheckpoint: () =>
    set((state) => ({
      past: pushPast(state.past, snapshotOf(state)),
      future: [],
    })),

  addElement: (element) =>
    set((state) => {
      const nextPages = state.pages.map((page) =>
        page.id === state.activePageId
          ? {
              ...page,
              content: {
                ...page.content,
                elements: [...(page.content.elements ?? []), element],
              },
            }
          : page,
      );
      return {
        past: pushPast(state.past, snapshotOf(state)),
        future: [],
        pages: nextPages,
        selectedId: element.id,
        isDirty: true,
        saveStatus: "idle",
      };
    }),

  updateElement: (id, patch, options) =>
    set((state) => {
      const recordHistory = options?.recordHistory ?? true;
      const nextPages = state.pages.map((page) =>
        page.id === state.activePageId
          ? {
              ...page,
              content: {
                ...page.content,
                elements: (page.content.elements ?? []).map((el) =>
                  el.id === id ? ({ ...el, ...patch } as CanvasElement) : el,
                ),
              },
            }
          : page,
      );
      return {
        past: recordHistory
          ? pushPast(state.past, snapshotOf(state))
          : state.past,
        future: recordHistory ? [] : state.future,
        pages: nextPages,
        isDirty: true,
        saveStatus: "idle",
      };
    }),

  deleteElement: (id) =>
    set((state) => {
      const nextPages = state.pages.map((page) =>
        page.id === state.activePageId
          ? {
              ...page,
              content: {
                ...page.content,
                elements: (page.content.elements ?? []).filter(
                  (el) => el.id !== id,
                ),
              },
            }
          : page,
      );
      return {
        past: pushPast(state.past, snapshotOf(state)),
        future: [],
        pages: nextPages,
        selectedId: state.selectedId === id ? null : state.selectedId,
        guides: [],
        isDirty: true,
        saveStatus: "idle",
      };
    }),

  duplicateElement: (id) =>
    set((state) => {
      const active = state.pages.find((p) => p.id === state.activePageId);
      const source = active?.content.elements.find((el) => el.id === id);
      if (!active || !source) return state;

      const copy: CanvasElement = {
        ...structuredClone(source),
        id: crypto.randomUUID(),
        name: `${source.name} copy`,
        x: source.x + 20,
        y: source.y + 20,
        locked: false,
      };
      const nextPages = state.pages.map((page) =>
        page.id === state.activePageId
          ? {
              ...page,
              content: {
                ...page.content,
                elements: [...page.content.elements, copy],
              },
            }
          : page,
      );
      return {
        past: pushPast(state.past, snapshotOf(state)),
        future: [],
        pages: nextPages,
        selectedId: copy.id,
        isDirty: true,
        saveStatus: "idle",
      };
    }),

  copyElement: (id) => {
    const state = get();
    const active = state.pages.find((p) => p.id === state.activePageId);
    const source = active?.content.elements.find((el) => el.id === id);
    if (!source) return null;
    const cloned = structuredClone(source);
    set({ clipboard: cloned });
    return cloned;
  },

  cutElement: (id) => {
    const state = get();
    const active = state.pages.find((p) => p.id === state.activePageId);
    const source = active?.content.elements.find((el) => el.id === id);
    if (!source) return null;
    const cloned = structuredClone(source);
    const nextPages = state.pages.map((page) =>
      page.id === state.activePageId
        ? {
            ...page,
            content: {
              ...page.content,
              elements: (page.content.elements ?? []).filter(
                (el) => el.id !== id,
              ),
            },
          }
        : page,
    );
    set({
      past: pushPast(state.past, snapshotOf(state)),
      future: [],
      pages: nextPages,
      clipboard: cloned,
      selectedId: state.selectedId === id ? null : state.selectedId,
      guides: [],
      isDirty: true,
      saveStatus: "idle",
    });
    return cloned;
  },

  pasteElement: () => {
    const state = get();
    if (!state.clipboard) return null;
    const active = state.pages.find((p) => p.id === state.activePageId);
    if (!active) return null;
    const pasted: CanvasElement = {
      ...structuredClone(state.clipboard),
      id: crypto.randomUUID(),
      x: Math.round(state.clipboard.x + 20),
      y: Math.round(state.clipboard.y + 20),
      locked: false,
    };
    const nextPages = state.pages.map((page) =>
      page.id === state.activePageId
        ? {
            ...page,
            content: {
              ...page.content,
              elements: [...(page.content.elements ?? []), pasted],
            },
          }
        : page,
    );
    set({
      past: pushPast(state.past, snapshotOf(state)),
      future: [],
      pages: nextPages,
      selectedId: pasted.id,
      // Advance clipboard offset so repeated pastes cascade nicely.
      clipboard: { ...state.clipboard, x: pasted.x, y: pasted.y },
      isDirty: true,
      saveStatus: "idle",
    });
    return pasted;
  },

  reorderElement: (id, direction) =>
    set((state) => {
      const nextPages = state.pages.map((page) => {
        if (page.id !== state.activePageId) return page;
        const list = [...(page.content.elements ?? [])];
        const idx = list.findIndex((el) => el.id === id);
        if (idx === -1) return page;

        const [item] = list.splice(idx, 1);
        if (direction === "up") list.splice(Math.min(list.length, idx + 1), 0, item);
        else if (direction === "down") list.splice(Math.max(0, idx - 1), 0, item);
        else if (direction === "top") list.push(item);
        else list.unshift(item);

        return { ...page, content: { ...page.content, elements: list } };
      });
      return {
        past: pushPast(state.past, snapshotOf(state)),
        future: [],
        pages: nextPages,
        isDirty: true,
        saveStatus: "idle",
      };
    }),

  setPageBackground: (background, gradient) =>
    set((state) => {
      const nextPages = state.pages.map((page) =>
        page.id === state.activePageId
          ? {
              ...page,
              content: {
                ...page.content,
                background,
                backgroundGradient: gradient === undefined ? page.content.backgroundGradient : gradient,
              },
            }
          : page,
      );
      return {
        past: pushPast(state.past, snapshotOf(state)),
        future: [],
        pages: nextPages,
        isDirty: true,
        saveStatus: "idle",
      };
    }),

  addPage: (role = "inside") =>
    set((state) => {
      if (state.pages.length >= 12) return state;
      const newPage: CardPageRecord = {
        id: crypto.randomUUID(),
        cardId: state.cardId,
        position: state.pages.length,
        role: state.fold === "single" ? "flat" : role,
        content: getDefaultContent(state.fold === "single" ? "flat" : role, state.pages.length),
        updatedAt: new Date().toISOString(),
      };
      return {
        past: pushPast(state.past, snapshotOf(state)),
        future: [],
        pages: [...state.pages, newPage],
        activePageId: newPage.id,
        selectedId: null,
        isDirty: true,
        saveStatus: "idle",
      };
    }),

  duplicatePage: (pageId) =>
    set((state) => {
      if (state.pages.length >= 12) return state;
      const idx = state.pages.findIndex((p) => p.id === pageId);
      if (idx === -1) return state;
      const source = state.pages[idx];
      const cloned: CardPageRecord = {
        ...structuredClone(source),
        id: crypto.randomUUID(),
        content: {
          ...structuredClone(source.content),
          elements: (source.content.elements ?? []).map((el) => ({
            ...structuredClone(el),
            id: crypto.randomUUID(),
          })),
        },
        updatedAt: new Date().toISOString(),
      };
      const next = [...state.pages];
      next.splice(idx + 1, 0, cloned);
      return {
        past: pushPast(state.past, snapshotOf(state)),
        future: [],
        pages: normalizePositions(next),
        activePageId: cloned.id,
        selectedId: null,
        isDirty: true,
        saveStatus: "idle",
      };
    }),

  movePage: (pageId, direction) =>
    set((state) => {
      const idx = state.pages.findIndex((p) => p.id === pageId);
      if (idx === -1) return state;
      const target = direction === "left" ? idx - 1 : idx + 1;
      if (target < 0 || target >= state.pages.length) return state;
      const next = [...state.pages];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return {
        past: pushPast(state.past, snapshotOf(state)),
        future: [],
        pages: normalizePositions(next),
        isDirty: true,
        saveStatus: "idle",
      };
    }),

  deletePage: (pageId) =>
    set((state) => {
      if (state.pages.length <= 1) return state;
      const idx = state.pages.findIndex((p) => p.id === pageId);
      if (idx === -1) return state;
      const next = normalizePositions(state.pages.filter((p) => p.id !== pageId));
      const nextActive =
        state.activePageId === pageId
          ? (next[Math.min(idx, next.length - 1)]?.id ?? next[0].id)
          : state.activePageId;
      return {
        past: pushPast(state.past, snapshotOf(state)),
        future: [],
        pages: next,
        activePageId: nextActive,
        selectedId: null,
        isDirty: true,
        saveStatus: "idle",
      };
    }),

  undo: () => {
    const state = get();
    if (state.past.length === 0) return;
    const previous = state.past[state.past.length - 1];
    set({
      past: state.past.slice(0, -1),
      future: [snapshotOf(state), ...state.future].slice(0, MAX_HISTORY),
      title: previous.title,
      pages: previous.pages,
      activePageId: previous.pages.some((p) => p.id === previous.activePageId)
        ? previous.activePageId
        : (previous.pages[0]?.id ?? ""),
      selectedId: null,
      guides: [],
      isDirty: true,
      saveStatus: "idle",
    });
  },

  redo: () => {
    const state = get();
    if (state.future.length === 0) return;
    const nextSnap = state.future[0];
    set({
      past: pushPast(state.past, snapshotOf(state)),
      future: state.future.slice(1),
      title: nextSnap.title,
      pages: nextSnap.pages,
      activePageId: nextSnap.pages.some((p) => p.id === nextSnap.activePageId)
        ? nextSnap.activePageId
        : (nextSnap.pages[0]?.id ?? ""),
      selectedId: null,
      guides: [],
      isDirty: true,
      saveStatus: "idle",
    });
  },
}));
