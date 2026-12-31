"use client";

import { useMemo, useState, useTransition } from "react";
import { AnimatePresence } from "motion/react";
import {
  AlertTriangle,
  Loader2,
  Plus,
  Search,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { deleteCardAction, duplicateCardAction } from "@/actions/cards";
import { CardTile } from "@/components/dashboard/card-tile";
import { CreateCardDialog } from "@/components/dashboard/create-card-dialog";
import { RenameCardDialog } from "@/components/dashboard/rename-card-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FOLD_OPTIONS } from "@/lib/cards";
import { cn } from "@/lib/utils";
import type { CardSummary, FoldType } from "@/types/card";

type SortMode = "updated" | "created" | "title";

interface DashboardClientProps {
  initialCards: CardSummary[];
  displayName: string;
  dbConfigured: boolean;
  dbError: string | null;
}

export function DashboardClient({
  initialCards,
  displayName,
  dbConfigured,
  dbError,
}: DashboardClientProps) {
  const [cards, setCards] = useState<CardSummary[]>(initialCards);
  const [search, setSearch] = useState("");
  const [foldFilter, setFoldFilter] = useState<FoldType | "all">("all");
  const [sortMode, setSortMode] = useState<SortMode>("updated");

  const [renameTarget, setRenameTarget] = useState<CardSummary | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CardSummary | null>(null);
  const [busyCardId, setBusyCardId] = useState<string | null>(null);
  const [isDeleting, startDeleteTransition] = useTransition();

  const stats = useMemo(() => {
    const publicCount = cards.filter((c) => c.isPublic).length;
    const foldedCount = cards.filter((c) => c.fold !== "single").length;
    return {
      total: cards.length,
      foldedCount,
      publicCount,
    };
  }, [cards]);

  const filteredCards = useMemo(() => {
    const q = search.trim().toLowerCase();
    return cards
      .filter((card) => {
        if (foldFilter !== "all" && card.fold !== foldFilter) return false;
        if (q && !card.title.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortMode === "title") return a.title.localeCompare(b.title);
        if (sortMode === "created") {
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        }
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      });
  }, [cards, foldFilter, search, sortMode]);

  function handleCreated(card: CardSummary) {
    setCards((prev) => [card, ...prev]);
  }

  function handleRenamed(id: string, title: string, updatedAt: string) {
    setCards((prev) =>
      prev.map((c) => (c.id === id ? { ...c, title, updatedAt } : c)),
    );
  }

  async function handleDuplicate(card: CardSummary) {
    setBusyCardId(card.id);
    const result = await duplicateCardAction(card.id);
    setBusyCardId(null);

    if (!result.ok) {
      toast.error(result.error);
      return;
    }

    setCards((prev) => [result.data, ...prev]);
    toast.success("Card duplicated", {
      description: `Created "${result.data.title}" (private).`,
    });
  }

  function confirmDelete() {
    if (!deleteTarget) return;
    const targetId = deleteTarget.id;
    startDeleteTransition(async () => {
      const result = await deleteCardAction(targetId);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }

      setCards((prev) => prev.filter((c) => c.id !== targetId));
      setDeleteTarget(null);
      toast.success("Card deleted");
    });
  }

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
      {/* Header Row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-medium tracking-wider text-primary uppercase">
            Creative studio
          </p>
          <h1 className="font-[family-name:var(--font-fraunces)] text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Welcome back, {displayName}
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage your foldable greeting cards, pick a format, and jump back into editing.
          </p>
        </div>

        <CreateCardDialog
          onCreated={handleCreated}
          disabled={!dbConfigured || Boolean(dbError)}
          trigger={
            <Button
              size="lg"
              disabled={!dbConfigured || Boolean(dbError)}
              className="w-full sm:w-auto"
            >
              <Plus className="size-4" />
              New card
            </Button>
          }
        />
      </div>

      {/* Config / DB Warning Banner */}
      {(!dbConfigured || dbError) && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-300/80 bg-amber-50/90 p-4 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-600 dark:text-amber-400" />
          <div className="space-y-1">
            <p className="font-semibold">
              {!dbConfigured
                ? "Connect Neon Postgres to start saving cards"
                : "Could not reach your Neon database"}
            </p>
            <p className="text-xs leading-relaxed opacity-90">
              {!dbConfigured
                ? "Run the provided SQL schema in Neon's SQL Editor, then add DATABASE_URL to greetty/.env.local and restart the dev server."
                : dbError}
            </p>
          </div>
        </div>
      )}

      {/* Subtle Stats Strip */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-border bg-card px-4 py-3.5 paper-shadow">
          <p className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            {stats.total}
          </p>
          <p className="text-xs text-muted-foreground">Total cards</p>
        </div>

        <div className="rounded-2xl border border-border bg-card px-4 py-3.5 paper-shadow">
          <p className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            {stats.foldedCount}
          </p>
          <p className="text-xs text-muted-foreground">Folded designs</p>
        </div>

        <div className="rounded-2xl border border-border bg-card px-4 py-3.5 paper-shadow">
          <p className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
            {stats.publicCount}
          </p>
          <p className="text-xs text-muted-foreground">Shared links</p>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search your cards..."
              className="pl-9 pr-8"
              aria-label="Search cards"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-0.5 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Sort by</span>
            <Select
              value={sortMode}
              onValueChange={(value) => setSortMode(value as SortMode)}
            >
              <SelectTrigger className="w-[168px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="updated">Recently updated</SelectItem>
                <SelectItem value="created">Date created</SelectItem>
                <SelectItem value="title">Title (A–Z)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Fold Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setFoldFilter("all")}
            className={cn(
              "shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
              foldFilter === "all"
                ? "border-foreground bg-foreground text-background"
                : "border-border bg-card text-muted-foreground hover:border-foreground/30 hover:text-foreground",
            )}
          >
            All formats
          </button>
          {FOLD_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setFoldFilter(option.value)}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer",
                foldFilter === option.value
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* Cards Grid or Empty States */}
      {cards.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border bg-card/60 px-6 py-16 text-center">
          <h2 className="font-[family-name:var(--font-fraunces)] text-2xl font-semibold text-foreground">
            Your card shelf is empty
          </h2>
          <p className="mt-2 max-w-sm text-sm text-muted-foreground">
            Start with a blank flat postcard, bi-fold, tri-fold, gate-fold, or accordion card and make it yours.
          </p>
          <div className="mt-6">
            <CreateCardDialog
              onCreated={handleCreated}
              disabled={!dbConfigured || Boolean(dbError)}
              trigger={
                <Button size="lg" disabled={!dbConfigured || Boolean(dbError)}>
                  <Plus className="size-4" />
                  Create your first card
                </Button>
              }
            />
          </div>
        </div>
      ) : filteredCards.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/60 px-6 py-14 text-center">
          <p className="font-medium text-foreground">
            No cards match your filters
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            Try clearing your search term or switching back to all fold formats.
          </p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => {
              setSearch("");
              setFoldFilter("all");
            }}
          >
            Clear filters
          </Button>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {filteredCards.map((card) => (
              <CardTile
                key={card.id}
                card={card}
                isBusy={busyCardId === card.id}
                onRename={setRenameTarget}
                onDuplicate={handleDuplicate}
                onDelete={setDeleteTarget}
              />
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Rename Dialog */}
      <RenameCardDialog
        card={renameTarget}
        open={Boolean(renameTarget)}
        onOpenChange={(open) => {
          if (!open) setRenameTarget(null);
        }}
        onRenamed={handleRenamed}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete this card?</DialogTitle>
            <DialogDescription>
              &ldquo;{deleteTarget?.title}&rdquo; and all of its pages, shares, likes, and comments will be permanently removed. This cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDelete}
              disabled={isDeleting}
            >
              {isDeleting && <Loader2 className="size-4 animate-spin" />}
              Delete card
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
