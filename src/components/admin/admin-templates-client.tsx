"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Eye,
  ImagePlus,
  Loader2,
  PencilLine,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  adminCreateTemplateFromCardAction,
  adminDeleteTemplateAction,
  adminSaveTemplateAction,
  adminUpdateTemplateFlagsAction,
} from "@/actions/templates";
import { TemplateCanvasPreview } from "@/components/templates/template-canvas-preview";
import { Badge } from "@/components/ui/badge";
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
import { FOLD_OPTIONS } from "@/lib/cards";
import {
  ALL_TEMPLATE_CATEGORIES,
  getCategoryLabel,
} from "@/lib/template-categories";
import type { CardSummary, FoldType } from "@/types/card";
import type { TemplateDocument, TemplateSummary } from "@/types/template";

interface AdminTemplatesClientProps {
  initialTemplates: TemplateSummary[];
  adminCards: CardSummary[];
  fullTemplatesById: Record<string, TemplateDocument>;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

export function AdminTemplatesClient({
  initialTemplates,
  adminCards,
  fullTemplatesById,
}: AdminTemplatesClientProps) {
  const router = useRouter();
  const [items, setItems] = useState(initialTemplates);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [editing, setEditing] = useState<TemplateDocument | null>(null);
  const [createFromCardOpen, setCreateFromCardOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<TemplateSummary | null>(null);
  const [isPending, startTransition] = useTransition();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadTargetIdRef = useRef<string | null>(null);

  // Edit form state
  const [form, setForm] = useState({
    name: "",
    slug: "",
    description: "",
    category: "birthday",
    tags: "",
    fold: "bifold" as FoldType,
    widthMm: 127,
    heightMm: 178,
    authorName: "Greetty Studio",
    isPremium: false,
    isFeatured: false,
    isPublished: false,
  });

  // Create-from-card state
  const [sourceCardId, setSourceCardId] = useState(adminCards[0]?.id ?? "");
  const [newName, setNewName] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [newCategory, setNewCategory] = useState("birthday");
  const [newTags, setNewTags] = useState("custom, editorial");
  const [newPremium, setNewPremium] = useState(false);
  const [newFeatured, setNewFeatured] = useState(false);

  function openEdit(summary: TemplateSummary) {
    const doc = fullTemplatesById[summary.id];
    if (!doc) {
      toast.error("Template document unavailable.");
      return;
    }
    setEditing(doc);
    setForm({
      name: doc.name,
      slug: doc.slug,
      description: doc.description,
      category: doc.category,
      tags: doc.tags.join(", "),
      fold: doc.fold,
      widthMm: doc.dimensions.width,
      heightMm: doc.dimensions.height,
      authorName: doc.metadata.author,
      isPremium: doc.metadata.isPremium,
      isFeatured: doc.metadata.isFeatured,
      isPublished: doc.metadata.isPublished,
    });
  }

  function handleSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    startTransition(async () => {
      const tags = form.tags
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean);

      const res = await adminSaveTemplateAction({
        id: editing.id,
        slug: form.slug.trim(),
        name: form.name.trim(),
        description: form.description.trim(),
        category: form.category,
        tags,
        fold: form.fold,
        widthMm: Number(form.widthMm),
        heightMm: Number(form.heightMm),
        orientation:
          form.widthMm === form.heightMm
            ? "square"
            : form.widthMm > form.heightMm
              ? "landscape"
              : "portrait",
        authorName: form.authorName.trim() || "Greetty Studio",
        isPremium: form.isPremium,
        isFeatured: form.isFeatured,
        isPublished: form.isPublished,
        version: editing.metadata.version,
        thumbnailUrl: editing.thumbnailUrl,
        pages: editing.pages.map((p, i) => ({
          position: i,
          role: p.role,
          content: p.content,
        })),
      });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      toast.success("Template updated");
      setEditing(null);
      router.refresh();
    });
  }

  function handleCreateFromCard(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await adminCreateTemplateFromCardAction({
        cardId: sourceCardId,
        name: newName.trim(),
        slug: newSlug.trim() || slugify(newName),
        description: newDesc.trim(),
        category: newCategory,
        tags: newTags
          .split(",")
          .map((t) => t.trim().toLowerCase())
          .filter(Boolean),
        isPremium: newPremium,
        isFeatured: newFeatured,
      });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      toast.success("Draft template created from card");
      setCreateFromCardOpen(false);
      setNewName("");
      setNewSlug("");
      setNewDesc("");
      router.refresh();
    });
  }

  async function toggleFlag(
    tpl: TemplateSummary,
    patch: { isPublished?: boolean; isFeatured?: boolean; isPremium?: boolean },
  ) {
    setBusyId(tpl.id);
    const res = await adminUpdateTemplateFlagsAction(tpl.id, patch);
    setBusyId(null);
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    setItems((prev) =>
      prev.map((item) => (item.id === tpl.id ? { ...item, ...patch } : item)),
    );
    toast.success("Template updated");
  }

  async function handleThumbnailUpload(file: File | undefined) {
    const templateId = uploadTargetIdRef.current;
    if (!file || !templateId) return;
    setBusyId(templateId);
    try {
      const fd = new FormData();
      fd.set("templateId", templateId);
      fd.set("file", file);
      const res = await fetch("/api/admin/templates/thumbnail", {
        method: "POST",
        body: fd,
      });
      const json = (await res.json()) as { thumbnailUrl?: string; error?: string };
      if (!res.ok || !json.thumbnailUrl) {
        toast.error(json.error ?? "Upload failed");
        return;
      }
      setItems((prev) =>
        prev.map((item) =>
          item.id === templateId
            ? { ...item, thumbnailUrl: json.thumbnailUrl! }
            : item,
        ),
      );
      toast.success("Thumbnail uploaded to Neon Object Storage");
    } catch {
      toast.error("Failed to upload thumbnail");
    } finally {
      setBusyId(null);
      uploadTargetIdRef.current = null;
    }
  }

  function confirmDelete() {
    if (!deleteTarget) return;
    const id = deleteTarget.id;
    startTransition(async () => {
      const res = await adminDeleteTemplateAction(id);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      setItems((prev) => prev.filter((item) => item.id !== id));
      setDeleteTarget(null);
      toast.success("Template deleted");
    });
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-8 px-4 py-8 sm:px-6 sm:py-10">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="sr-only"
        onChange={(e) => {
          handleThumbnailUpload(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-semibold tracking-wider text-primary uppercase">
            Administration
          </p>
          <h1 className="font-[family-name:var(--font-fraunces)] text-3xl font-semibold tracking-tight">
            Manage templates
          </h1>
          <p className="text-sm text-muted-foreground">
            Promote Greetty editor cards to templates, validate documents, upload thumbnails to Neon Object Storage, and control publication.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="outline" asChild>
            <Link href="/templates">View gallery</Link>
          </Button>
          <Button
            disabled={adminCards.length === 0}
            onClick={() => setCreateFromCardOpen(true)}
          >
            <Plus className="size-4" />
            New from editor card
          </Button>
        </div>
      </header>

      {/* Summary strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-border bg-card p-4 paper-shadow">
          <p className="text-2xl font-semibold">{items.length}</p>
          <p className="text-xs text-muted-foreground">Total templates</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4 paper-shadow">
          <p className="text-2xl font-semibold">
            {items.filter((i) => i.isPublished).length}
          </p>
          <p className="text-xs text-muted-foreground">Published</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4 paper-shadow">
          <p className="text-2xl font-semibold">
            {items.filter((i) => i.isFeatured).length}
          </p>
          <p className="text-xs text-muted-foreground">Featured</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4 paper-shadow">
          <p className="text-2xl font-semibold">
            {items.filter((i) => i.isPremium).length}
          </p>
          <p className="text-xs text-muted-foreground">Premium</p>
        </div>
      </div>

      {/* Templates Table */}
      <div className="overflow-x-auto rounded-2xl border border-border bg-card paper-shadow">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-secondary/40 text-xs font-semibold text-muted-foreground uppercase">
            <tr>
              <th className="px-4 py-3">Template</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Format</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Uses</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {items.map((tpl) => {
              const busy = busyId === tpl.id;
              return (
                <tr key={tpl.id} className="hover:bg-secondary/20">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-12 w-10 shrink-0 overflow-hidden rounded border border-border bg-background">
                        <TemplateCanvasPreview
                          content={tpl.coverPreview}
                          widthMm={tpl.widthMm}
                          heightMm={tpl.heightMm}
                          thumbnailUrl={tpl.thumbnailUrl}
                          alt={tpl.name}
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-foreground">
                          {tpl.name}
                        </p>
                        <p className="truncate font-mono text-[11px] text-muted-foreground">
                          {tpl.slug}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {getCategoryLabel(tpl.category)}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                    {tpl.fold} · {tpl.pageCount}p
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          toggleFlag(tpl, { isPublished: !tpl.isPublished })
                        }
                        className="cursor-pointer"
                      >
                        <Badge variant={tpl.isPublished ? "success" : "outline"}>
                          {tpl.isPublished ? "Published" : "Draft"}
                        </Badge>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          toggleFlag(tpl, { isFeatured: !tpl.isFeatured })
                        }
                        className="cursor-pointer"
                      >
                        <Badge variant={tpl.isFeatured ? "default" : "secondary"}>
                          {tpl.isFeatured ? "Featured" : "Standard"}
                        </Badge>
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() =>
                          toggleFlag(tpl, { isPremium: !tpl.isPremium })
                        }
                        className="cursor-pointer"
                      >
                        <Badge variant="outline">
                          {tpl.isPremium ? "Premium" : "Free"}
                        </Badge>
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs">
                    {tpl.usageCount}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Preview ${tpl.name}`}
                        asChild
                      >
                        <Link href={`/templates/${tpl.id}`}>
                          <Eye className="size-4" />
                        </Link>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Upload thumbnail for ${tpl.name}`}
                        disabled={busy}
                        onClick={() => {
                          uploadTargetIdRef.current = tpl.id;
                          fileInputRef.current?.click();
                        }}
                      >
                        {busy ? (
                          <Loader2 className="size-4 animate-spin" />
                        ) : (
                          <ImagePlus className="size-4" />
                        )}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Edit ${tpl.name}`}
                        onClick={() => openEdit(tpl)}
                      >
                        <PencilLine className="size-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Delete ${tpl.name}`}
                        className="text-destructive hover:text-destructive"
                        onClick={() => setDeleteTarget(tpl)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Edit Metadata Dialog */}
      <Dialog
        open={Boolean(editing)}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
      >
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit template metadata</DialogTitle>
            <DialogDescription>
              Updates are validated with Zod before saving or publishing.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="adm-name">Name</Label>
                <Input
                  id="adm-name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="adm-slug">Slug</Label>
                <Input
                  id="adm-slug"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  required
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="adm-desc">Description</Label>
              <textarea
                id="adm-desc"
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full rounded-lg border border-input bg-card px-3 py-2 text-sm outline-none focus-visible:border-ring"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="adm-cat">Category</Label>
                <select
                  id="adm-cat"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="flex h-9.5 w-full rounded-lg border border-input bg-card px-2.5 text-sm"
                >
                  {ALL_TEMPLATE_CATEGORIES.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="adm-fold">Fold</Label>
                <select
                  id="adm-fold"
                  value={form.fold}
                  onChange={(e) =>
                    setForm({ ...form, fold: e.target.value as FoldType })
                  }
                  className="flex h-9.5 w-full rounded-lg border border-input bg-card px-2.5 text-sm"
                >
                  {FOLD_OPTIONS.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="adm-tags">Tags (comma-separated)</Label>
              <Input
                id="adm-tags"
                value={form.tags}
                onChange={(e) => setForm({ ...form, tags: e.target.value })}
                required
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label htmlFor="adm-w">Width (mm)</Label>
                <Input
                  id="adm-w"
                  type="number"
                  value={form.widthMm}
                  onChange={(e) =>
                    setForm({ ...form, widthMm: Number(e.target.value) })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="adm-h">Height (mm)</Label>
                <Input
                  id="adm-h"
                  type="number"
                  value={form.heightMm}
                  onChange={(e) =>
                    setForm({ ...form, heightMm: Number(e.target.value) })
                  }
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="adm-author">Author</Label>
                <Input
                  id="adm-author"
                  value={form.authorName}
                  onChange={(e) =>
                    setForm({ ...form, authorName: e.target.value })
                  }
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-4 text-xs">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isPublished}
                  onChange={(e) =>
                    setForm({ ...form, isPublished: e.target.checked })
                  }
                />
                Published
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isFeatured}
                  onChange={(e) =>
                    setForm({ ...form, isFeatured: e.target.checked })
                  }
                />
                Featured
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isPremium}
                  onChange={(e) =>
                    setForm({ ...form, isPremium: e.target.checked })
                  }
                />
                Premium
              </label>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditing(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="size-4 animate-spin" />}
                Save template
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Create From Editor Card Dialog */}
      <Dialog open={createFromCardOpen} onOpenChange={setCreateFromCardOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Create template from editor card</DialogTitle>
            <DialogDescription>
              Design cards inside Greetty&apos;s editor first, then promote them into draft templates.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateFromCard} className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="src-card">Source card</Label>
              <select
                id="src-card"
                value={sourceCardId}
                onChange={(e) => setSourceCardId(e.target.value)}
                className="flex h-9.5 w-full rounded-lg border border-input bg-card px-2.5 text-sm"
              >
                {adminCards.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} ({c.fold}, {c.pageCount}p)
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="new-tpl-name">Template name</Label>
                <Input
                  id="new-tpl-name"
                  value={newName}
                  onChange={(e) => {
                    setNewName(e.target.value);
                    if (!newSlug) setNewSlug(slugify(e.target.value));
                  }}
                  required
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="new-tpl-slug">Slug</Label>
                <Input
                  id="new-tpl-slug"
                  value={newSlug}
                  onChange={(e) => setNewSlug(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="new-tpl-desc">Description</Label>
              <textarea
                id="new-tpl-desc"
                rows={2}
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                className="w-full rounded-lg border border-input bg-card px-3 py-2 text-sm"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="new-tpl-cat">Category</Label>
                <select
                  id="new-tpl-cat"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="flex h-9.5 w-full rounded-lg border border-input bg-card px-2.5 text-sm"
                >
                  {ALL_TEMPLATE_CATEGORIES.map((c) => (
                    <option key={c.slug} value={c.slug}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="new-tpl-tags">Tags</Label>
                <Input
                  id="new-tpl-tags"
                  value={newTags}
                  onChange={(e) => setNewTags(e.target.value)}
                />
              </div>
            </div>
            <div className="flex gap-4 text-xs">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newFeatured}
                  onChange={(e) => setNewFeatured(e.target.checked)}
                />
                Featured
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newPremium}
                  onChange={(e) => setNewPremium(e.target.checked)}
                />
                Premium
              </label>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateFromCardOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="size-4 animate-spin" />}
                Create draft
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete template?</DialogTitle>
            <DialogDescription>
              &ldquo;{deleteTarget?.name}&rdquo; will be removed from the library. Cards users already created from this template will remain untouched.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={isPending}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDelete}
              disabled={isPending}
            >
              {isPending && <Loader2 className="size-4 animate-spin" />}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
