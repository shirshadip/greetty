"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { renameCardAction } from "@/actions/cards";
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
import { Label } from "@/components/ui/label";
import type { CardSummary } from "@/types/card";

interface RenameCardDialogProps {
  card: CardSummary | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRenamed: (id: string, title: string, updatedAt: string) => void;
}

function RenameCardForm({
  card,
  onClose,
  onRenamed,
}: {
  card: CardSummary;
  onClose: () => void;
  onRenamed: (id: string, title: string, updatedAt: string) => void;
}) {
  const [title, setTitle] = useState(card.title);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    startTransition(async () => {
      const result = await renameCardAction(card.id, title);
      if (!result.ok) {
        setError(result.error);
        toast.error(result.error);
        return;
      }

      onRenamed(result.data.id, result.data.title, result.data.updatedAt);
      toast.success("Card renamed");
      onClose();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="rename-card-input">Title</Label>
        <Input
          id="rename-card-input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={120}
          required
          autoFocus
        />
      </div>

      {error && <p className="text-xs text-destructive">{error}</p>}

      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
          disabled={isPending}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending && <Loader2 className="size-4 animate-spin" />}
          Save name
        </Button>
      </DialogFooter>
    </form>
  );
}

export function RenameCardDialog({
  card,
  open,
  onOpenChange,
  onRenamed,
}: RenameCardDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Rename card</DialogTitle>
          <DialogDescription>
            Give this greeting card a name that&apos;s easy to find later.
          </DialogDescription>
        </DialogHeader>

        {card && (
          <RenameCardForm
            key={`${card.id}:${card.updatedAt}:${open ? "open" : "closed"}`}
            card={card}
            onClose={() => onOpenChange(false)}
            onRenamed={onRenamed}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
