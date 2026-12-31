import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AppHeader } from "@/components/app-header";
import { BrandLogo } from "@/components/brand-logo";
import { FoldPreview } from "@/components/fold-preview";
import { HeroCardDemo } from "@/components/hero-card-demo";
import { Button } from "@/components/ui/button";
import { FOLD_OPTIONS } from "@/lib/cards";

const FEATURES = [
  {
    index: "01",
    title: "Tactile 2D editor",
    description:
      "Shape layers, curved typography, gradients, stickers, align guides, snapping, and full undo/redo.",
  },
  {
    index: "02",
    title: "Realistic 3D folding",
    description:
      "Every panel wraps onto a live 3D card. Drag to orbit, click to unfold, and check crease placement.",
  },
  {
    index: "03",
    title: "Simple animations",
    description:
      "Fade, slide, bounce, float, and smooth entrance timelines—one shared clock for preview and video export.",
  },
  {
    index: "04",
    title: "Print & video export",
    description:
      "Generate PNG/JPG zips, print-ready PDFs with fold lines, or animated WebM and MP4 videos right in your browser.",
  },
  {
    index: "05",
    title: "Private by default",
    description:
      "Search friends by username, send cards in-app with notifications, and control who can open private links.",
  },
  {
    index: "06",
    title: "Ready-made templates",
    description:
      "Start quickly with curated designs for birthdays, weddings, festivals, thank you notes, and new year.",
  },
] as const;

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-border/70 bg-gradient-to-b from-[#FFF9F4] via-background to-background">
          <div className="pointer-events-none absolute inset-0 craft-grid opacity-45" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-[1.08fr_0.92fr] lg:gap-16">
            <div className="space-y-6 text-center lg:text-left">
              <div className="inline-flex items-center rounded-full border border-primary/20 bg-white/90 px-3.5 py-1 text-xs font-medium text-primary shadow-xs">
                Photo editor simplicity · 3D foldable cards
              </div>

              <h1 className="font-[family-name:var(--font-fraunces)] text-4xl leading-[1.08] font-semibold tracking-tight text-foreground sm:text-5xl lg:text-[3.5rem]">
                Design greeting cards that{" "}
                <span className="italic text-primary">unfold</span> and come alive.
              </h1>

              <p className="mx-auto max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg lg:mx-0">
                Craft flat, bi-fold, tri-fold, gate-fold, and accordion cards with expressive typography, playful animations, realistic 3D previews, and print-ready exports.
              </p>

              <div className="flex flex-col items-center justify-center gap-3 pt-2 sm:flex-row lg:justify-start">
                <Button size="lg" asChild className="w-full sm:w-auto">
                  <Link href="/sign-up">
                    Start creating free
                    <ArrowRight className="size-4" />
                  </Link>
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  asChild
                  className="w-full bg-card sm:w-auto"
                >
                  <Link href="/dashboard">Open dashboard</Link>
                </Button>
              </div>

              <p className="text-xs text-muted-foreground">
                Private by default · Sign in with Google, Facebook, GitHub, or email
              </p>
            </div>

            <div className="flex justify-center">
              <HeroCardDemo />
            </div>
          </div>
        </section>

        {/* Supported Fold Formats */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="mb-8 flex flex-col gap-2 text-center sm:text-left">
            <p className="text-xs font-semibold tracking-wider text-primary uppercase">
              Five classic &amp; modern folds
            </p>
            <h2 className="font-[family-name:var(--font-fraunces)] text-3xl font-semibold tracking-tight text-foreground">
              Every card starts with real paper geometry
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
            {FOLD_OPTIONS.map((fold) => (
              <div
                key={fold.value}
                className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card p-5 text-center paper-shadow transition-transform duration-200 hover:-translate-y-0.5 hover:border-primary/35"
              >
                <FoldPreview fold={fold.value} className="h-12 w-20" />
                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-foreground">
                    {fold.label}
                  </h3>
                  <p className="text-xs leading-snug text-muted-foreground">
                    {fold.defaultPages.length}{" "}
                    {fold.defaultPages.length === 1 ? "panel" : "panels"}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Feature Grid */}
        <section className="border-t border-border/70 bg-paper/70">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
            <div className="mb-10 max-w-2xl space-y-2">
              <p className="text-xs font-semibold tracking-wider text-primary uppercase">
                Built for joyful craft
              </p>
              <h2 className="font-[family-name:var(--font-fraunces)] text-3xl font-semibold tracking-tight text-foreground">
                Everything you need to design, animate, print, and share
              </h2>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map((feature) => (
                <div
                  key={feature.title}
                  className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-6 paper-shadow"
                >
                  <span className="font-mono text-xs font-semibold tracking-wider text-primary">
                    {feature.index}
                  </span>
                  <h3 className="text-base font-semibold text-foreground">
                    {feature.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {feature.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
          <div className="relative overflow-hidden rounded-3xl border border-primary/15 bg-gradient-to-br from-[#FFF1EE] via-[#FCE6E9] to-[#F7E8F5] px-6 py-12 text-center paper-shadow sm:px-12 md:py-16">
            <div className="relative z-10 mx-auto max-w-xl space-y-5">
              <h2 className="font-[family-name:var(--font-fraunces)] text-3xl font-semibold tracking-tight text-[#3A1A21] sm:text-4xl">
                Ready to fold your first card?
              </h2>
              <p className="text-sm leading-relaxed text-[#6E454E] sm:text-base">
                Create your account in seconds, choose a fold style, and build your personal card shelf.
              </p>
              <div className="flex flex-col justify-center gap-3 pt-2 sm:flex-row">
                <Button size="lg" asChild>
                  <Link href="/sign-up">
                    Create free account
                    <ArrowRight className="size-4" />
                  </Link>
                </Button>
                <Button variant="outline" size="lg" asChild className="bg-white/90">
                  <Link href="/templates">Explore templates</Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/80 bg-card/50">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 text-xs text-muted-foreground sm:flex-row sm:px-6">
          <BrandLogo showWordmark />
          <div className="flex flex-wrap items-center justify-center gap-5">
            <Link href="/dashboard" className="hover:text-foreground">
              Dashboard
            </Link>
            <Link href="/templates" className="hover:text-foreground">
              Templates
            </Link>
            <Link href="/shared" className="hover:text-foreground">
              Shared with me
            </Link>
            <Link href="/profile" className="hover:text-foreground">
              Profile
            </Link>
          </div>
          <span>Greetty · Phase 1 Foundation</span>
        </div>
      </footer>
    </div>
  );
}
