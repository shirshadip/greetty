import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import { AppFooter } from "@/components/app-footer";
import { AppHeader } from "@/components/app-header";
import { TemplatePreviewClient } from "@/components/templates/template-preview-client";
import { Skeleton } from "@/components/ui/skeleton";
import { isDatabaseConfigured } from "@/db";
import { isAdminUserId } from "@/lib/admin";
import {
  getRelatedTemplates,
  getTemplateById,
  getTemplateBySlug,
  isTemplateFavoritedByUser,
} from "@/lib/templates-data";
import { cardIdSchema } from "@/lib/validations";

export const metadata: Metadata = {
  title: "Template Preview",
};

function PreviewSkeleton() {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-10 sm:px-6">
      <Skeleton className="h-8 w-36" />
      <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
        <Skeleton className="h-[500px] rounded-3xl" />
        <Skeleton className="h-[420px] rounded-3xl" />
      </div>
    </div>
  );
}

async function TemplateDetailContent({
  params,
}: {
  params: Promise<{ templateId: string }>;
}) {
  if (!isDatabaseConfigured()) {
    notFound();
  }

  const { templateId } = await params;
  const { userId } = await auth();
  const includeUnpublished = isAdminUserId(userId);

  const isUuid = cardIdSchema.safeParse(templateId).success;
  const template = isUuid
    ? await getTemplateById(templateId, { includeUnpublished })
    : await getTemplateBySlug(templateId, { includeUnpublished });

  if (!template) {
    notFound();
  }

  const [favorited, related] = await Promise.all([
    isTemplateFavoritedByUser(template.id, userId),
    getRelatedTemplates(template.id, template.category, 4, userId),
  ]);

  return (
    <TemplatePreviewClient
      template={template}
      initialFavorited={favorited}
      related={related}
    />
  );
}

export default function TemplateDetailPage({
  params,
}: {
  params: Promise<{ templateId: string }>;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader />
      <main className="flex-1">
        <Suspense fallback={<PreviewSkeleton />}>
          <TemplateDetailContent params={params} />
        </Suspense>
      </main>
      <AppFooter />
    </div>
  );
}
