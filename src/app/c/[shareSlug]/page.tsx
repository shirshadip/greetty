import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AppFooter } from "@/components/app-footer";
import { AppHeader } from "@/components/app-header";
import { PublicCardViewer } from "@/components/cards/public-card-viewer";
import { Skeleton } from "@/components/ui/skeleton";
import { isDatabaseConfigured } from "@/db";
import { getPublicCardBySlug } from "@/lib/cards-data";
import { getCanonicalAlternates } from "@/lib/site-config";
import { shareSlugSchema } from "@/lib/validations";

function ViewerSkeleton() {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-10 sm:px-6">
      <div className="space-y-2">
        <Skeleton className="h-5 w-28" />
        <Skeleton className="h-10 w-72 max-w-full" />
        <Skeleton className="h-4 w-56" />
      </div>
      <Skeleton className="h-[520px] w-full rounded-3xl" />
    </div>
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ shareSlug: string }>;
}): Promise<Metadata> {
  const { shareSlug } = await params;
  const parsed = shareSlugSchema.safeParse(shareSlug);

  const baseMeta: Metadata = {
    title: "Card Preview",
    robots: { index: false, follow: false },
  };

  if (!parsed.success || !isDatabaseConfigured()) {
    return baseMeta;
  }

  try {
    const card = await getPublicCardBySlug(parsed.data);
    if (!card) return baseMeta;
    const creator =
      card.creator.displayName?.trim() || `@${card.creator.username}`;
    const description = `Preview "${card.title}" by ${creator} in 2D and interactive 3D folding on Greetty.`;
    return {
      title: card.title,
      description,
      alternates: getCanonicalAlternates(`/c/${card.shareSlug}`),
      robots: { index: false, follow: false },
      openGraph: {
        title: `${card.title} | Greetty`,
        description,
        type: "website",
      },
    };
  } catch {
    return baseMeta;
  }
}

async function PublicCardContent({
  params,
}: {
  params: Promise<{ shareSlug: string }>;
}) {
  if (!isDatabaseConfigured()) {
    notFound();
  }

  const { shareSlug } = await params;
  const parsed = shareSlugSchema.safeParse(shareSlug);
  if (!parsed.success) {
    notFound();
  }

  const card = await getPublicCardBySlug(parsed.data);
  if (!card) {
    notFound();
  }

  return <PublicCardViewer card={card} />;
}

export default function PublicCardPage({
  params,
}: {
  params: Promise<{ shareSlug: string }>;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader />
      <main className="flex-1">
        <Suspense fallback={<ViewerSkeleton />}>
          <PublicCardContent params={params} />
        </Suspense>
      </main>
      <AppFooter />
    </div>
  );
}
