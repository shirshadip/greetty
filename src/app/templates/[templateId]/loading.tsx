import { AppHeader } from "@/components/app-header";
import { Skeleton } from "@/components/ui/skeleton";

export default function TemplateDetailLoading() {
  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader />
      <main className="mx-auto w-full max-w-6xl space-y-8 px-4 py-10 sm:px-6">
        <Skeleton className="h-8 w-36" />
        <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
          <Skeleton className="h-[500px] rounded-3xl" />
          <Skeleton className="h-[420px] rounded-3xl" />
        </div>
      </main>
    </div>
  );
}
