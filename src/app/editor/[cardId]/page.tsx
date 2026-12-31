import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EditorShell } from "@/components/editor/editor-shell";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { isDatabaseConfigured } from "@/db";
import { isClerkConfigured, requireUserId } from "@/lib/auth";
import { getOwnedCardDetail } from "@/lib/cards-data";
import { cardIdSchema } from "@/lib/validations";

export const metadata: Metadata = {
  title: "Card Editor",
};

function EditorSkeleton() {
  return (
    <div className="flex h-[100dvh] flex-col">
      <div className="flex h-14 items-center justify-between border-b border-border bg-card px-4">
        <Skeleton className="h-6 w-44" />
        <Skeleton className="h-8 w-24" />
      </div>
      <div className="flex flex-1 items-center justify-center p-8">
        <Skeleton className="h-[420px] w-[300px] rounded-2xl" />
      </div>
    </div>
  );
}

async function EditorContent({
  params,
}: {
  params: Promise<{ cardId: string }>;
}) {
  if (!isClerkConfigured() || !isDatabaseConfigured()) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
        <h1 className="font-[family-name:var(--font-fraunces)] text-2xl font-semibold">
          Environment setup incomplete
        </h1>
        <p className="max-w-md text-sm text-muted-foreground">
          Add your Clerk keys and Neon DATABASE_URL in <code className="font-mono">.env</code> to open cards in the editor.
        </p>
        <Button asChild>
          <Link href="/dashboard">Return to dashboard</Link>
        </Button>
      </div>
    );
  }

  const userId = await requireUserId();
  const { cardId } = await params;

  const parsedId = cardIdSchema.safeParse(cardId);
  if (!parsedId.success) {
    notFound();
  }

  const card = await getOwnedCardDetail(userId, parsedId.data);
  if (!card) {
    notFound();
  }

  return <EditorShell card={card} />;
}

export default function EditorPage({ params }: PageProps<"/editor/[cardId]">) {
  return (
    <Suspense fallback={<EditorSkeleton />}>
      <EditorContent params={params} />
    </Suspense>
  );
}
